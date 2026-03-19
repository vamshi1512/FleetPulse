from __future__ import annotations

from collections import defaultdict
from datetime import UTC, datetime, timedelta
from io import StringIO

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import ApiError
from app.db.models import Alert, Device, DeviceEvent, Fleet, MaintenanceInsight, TelemetryPoint
from app.domain import AlertSeverity, AlertStatus, DeviceStatus, TimeRangeKey, RANGE_TO_DELTA
from app.schemas import (
    AlertOut,
    AnalyticsResponse,
    BreakdownItem,
    DashboardOverview,
    DeviceCard,
    DeviceDetailResponse,
    EventOut,
    MaintenanceInsightOut,
    MapPoint,
    MetricCard,
    TrendPoint,
)
from app.services.presenters import to_alert_out, to_device_card, to_event_out, to_maintenance_out, to_map_point, to_telemetry_out
from app.services.telemetry import TelemetryService


STATUS_COLORS = {
    DeviceStatus.HEALTHY: "#38bdf8",
    DeviceStatus.WARNING: "#f59e0b",
    DeviceStatus.CRITICAL: "#fb7185",
    DeviceStatus.OFFLINE: "#94a3b8",
    DeviceStatus.MAINTENANCE: "#22c55e",
}

SEVERITY_COLORS = {
    AlertSeverity.INFO: "#38bdf8",
    AlertSeverity.WARNING: "#f59e0b",
    AlertSeverity.CRITICAL: "#fb7185",
}


def parse_range_label(range_key: TimeRangeKey) -> tuple[TimeRangeKey, timedelta]:
    return range_key, RANGE_TO_DELTA[range_key]


def bucket_label(timestamp: datetime, range_key: TimeRangeKey) -> str:
    if range_key == TimeRangeKey.LAST_24_HOURS:
        return timestamp.strftime("%H:%M")
    return timestamp.strftime("%d %b")


class AnalyticsService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.telemetry_service = TelemetryService(session)

    async def _load_devices(self, fleet_id: str | None = None) -> list[Device]:
        statement = select(Device).options(selectinload(Device.fleet)).order_by(Device.health_score.asc(), Device.name)
        if fleet_id:
            statement = statement.where(Device.fleet_id == fleet_id)
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def _load_alerts(
        self,
        *,
        fleet_id: str | None = None,
        device_id: str | None = None,
        severity: AlertSeverity | None = None,
        status: AlertStatus | None = None,
        since: datetime | None = None,
    ) -> list[Alert]:
        statement = select(Alert).join(Device, Alert.device_id == Device.id).options(selectinload(Alert.device))
        if fleet_id:
            statement = statement.where(Device.fleet_id == fleet_id)
        if device_id:
            statement = statement.where(Alert.device_id == device_id)
        if severity:
            statement = statement.where(Alert.severity == severity)
        if status:
            statement = statement.where(Alert.status == status)
        if since:
            statement = statement.where(Alert.triggered_at >= since)
        statement = statement.order_by(Alert.triggered_at.desc())
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def _load_events(self, *, device_id: str | None = None, since: datetime | None = None) -> list[DeviceEvent]:
        statement = select(DeviceEvent).join(Device, DeviceEvent.device_id == Device.id).options(selectinload(DeviceEvent.device))
        if device_id:
            statement = statement.where(DeviceEvent.device_id == device_id)
        if since:
            statement = statement.where(DeviceEvent.occurred_at >= since)
        statement = statement.order_by(DeviceEvent.occurred_at.desc())
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def _latest_insights(self, fleet_id: str | None = None) -> dict[str, MaintenanceInsight]:
        statement = select(MaintenanceInsight).join(Device, MaintenanceInsight.device_id == Device.id)
        if fleet_id:
            statement = statement.where(Device.fleet_id == fleet_id)
        statement = statement.order_by(MaintenanceInsight.device_id, MaintenanceInsight.created_at.desc())
        result = await self.session.execute(statement)
        insights: dict[str, MaintenanceInsight] = {}
        for insight in result.scalars().all():
            insights.setdefault(insight.device_id, insight)
        return insights

    async def dashboard_overview(self, *, range_key: TimeRangeKey = TimeRangeKey.LAST_24_HOURS, fleet_id: str | None = None) -> DashboardOverview:
        await self.telemetry_service.sync_offline_devices()
        range_label, delta = parse_range_label(range_key)
        since = datetime.now(UTC) - delta

        devices = await self._load_devices(fleet_id)
        alerts = await self._load_alerts(fleet_id=fleet_id, status=AlertStatus.ACTIVE)
        insights = await self._latest_insights(fleet_id)

        telemetry_statement = (
            select(TelemetryPoint)
            .join(Device, TelemetryPoint.device_id == Device.id)
            .where(TelemetryPoint.recorded_at >= since)
            .order_by(TelemetryPoint.recorded_at)
        )
        if fleet_id:
            telemetry_statement = telemetry_statement.where(Device.fleet_id == fleet_id)
        telemetry_result = await self.session.execute(telemetry_statement)
        telemetry = list(telemetry_result.scalars().all())

        total_devices = len(devices)
        healthy_count = sum(1 for device in devices if device.status == DeviceStatus.HEALTHY)
        avg_health = round(sum(device.health_score for device in devices) / total_devices, 1) if devices else 0.0
        uptime = round((sum(1 for device in devices if device.status != DeviceStatus.OFFLINE) / total_devices) * 100, 1) if devices else 0.0

        usage_by_device: dict[str, tuple[float, float]] = {}
        for point in telemetry:
            start, end = usage_by_device.get(point.device_id, (point.odometer_km, point.odometer_km))
            usage_by_device[point.device_id] = (min(start, point.odometer_km), max(end, point.odometer_km))
        avg_daily_usage = round(
            (sum(end - start for start, end in usage_by_device.values()) / max(len(usage_by_device), 1)) / max(delta.days or 1, 1),
            1,
        )

        metrics = [
            MetricCard(label="Tracked assets", value=str(total_devices), change=f"{healthy_count} healthy", trend="positive"),
            MetricCard(label="Fleet uptime", value=f"{uptime:.1f}%", change=f"{sum(1 for device in devices if device.status == DeviceStatus.OFFLINE)} offline", trend="positive" if uptime >= 95 else "warning"),
            MetricCard(label="Mean health score", value=f"{avg_health:.1f}", change=f"{sum(1 for device in devices if device.status == DeviceStatus.CRITICAL)} critical", trend="positive" if avg_health >= 80 else "warning"),
            MetricCard(label="Avg daily usage", value=f"{avg_daily_usage:.1f} km", change=f"{len(alerts)} active alerts", trend="neutral"),
        ]

        status_counts = defaultdict(int)
        for device in devices:
            status_counts[device.status] += 1
        status_breakdown = [
            BreakdownItem(label=str(label).title(), value=value, color=STATUS_COLORS.get(label, "#94a3b8"))
            for label, value in sorted(status_counts.items())
        ]

        severity_counts = defaultdict(int)
        for alert in alerts:
            severity_counts[alert.severity] += 1
        severity_breakdown = [
            BreakdownItem(label=str(label).title(), value=value, color=SEVERITY_COLORS.get(label, "#94a3b8"))
            for label, value in sorted(severity_counts.items())
        ]

        health_by_fleet: dict[str, list[float]] = defaultdict(list)
        for device in devices:
            health_by_fleet[device.fleet.name].append(device.health_score)
        fleet_health = [
            TrendPoint(label=fleet_name, value=round(sum(scores) / len(scores), 1))
            for fleet_name, scores in sorted(health_by_fleet.items())
        ]

        usage_buckets: dict[str, list[float]] = defaultdict(list)
        battery_buckets: dict[str, list[float]] = defaultdict(list)
        for point in telemetry:
            label = bucket_label(point.recorded_at, range_label)
            usage_buckets[label].append(point.speed_kph)
            if point.battery_pct is not None:
                battery_buckets[label].append(point.battery_pct)
        usage_trend = [
            TrendPoint(
                label=label,
                value=round(sum(speeds) / len(speeds), 1),
                secondary_value=round(sum(battery_buckets.get(label, [0])) / max(len(battery_buckets.get(label, [0])), 1), 1),
            )
            for label, speeds in list(usage_buckets.items())[-14:]
        ]

        historical_alerts = await self._load_alerts(fleet_id=fleet_id, since=since)
        alert_buckets: dict[str, int] = defaultdict(int)
        for alert in historical_alerts:
            alert_buckets[bucket_label(alert.triggered_at, range_label)] += 1
        alert_trend = [TrendPoint(label=label, value=float(count)) for label, count in list(alert_buckets.items())[-14:]]

        live_map = [to_map_point(device, device.fleet.name) for device in devices[:8]]

        alert_counts = defaultdict(int)
        for alert in alerts:
            alert_counts[alert.device_id] += 1
        spotlight_devices = [
            to_device_card(device, device.fleet.name, active_alerts=alert_counts.get(device.id, 0))
            for device in sorted(devices, key=lambda item: (-alert_counts.get(item.id, 0), item.health_score, item.name))[:5]
        ]

        active_alerts = [to_alert_out(alert, alert.device.name) for alert in alerts[:8]]
        maintenance_queue = [
            to_maintenance_out(insight, next(device.name for device in devices if device.id == insight.device_id))
            for insight in sorted(
                insights.values(),
                key=lambda item: (item.next_service_in_days if item.next_service_in_days is not None else 10_000, item.health_score),
            )[:6]
        ]

        return DashboardOverview(
            generated_at=datetime.now(UTC),
            range_label=range_label,
            metrics=metrics,
            status_breakdown=status_breakdown,
            severity_breakdown=severity_breakdown,
            fleet_health=fleet_health,
            usage_trend=usage_trend,
            alert_trend=alert_trend,
            live_map=live_map,
            active_alerts=active_alerts,
            spotlight_devices=spotlight_devices,
            maintenance_queue=maintenance_queue,
        )

    async def device_detail(self, device_id: str, *, range_key: TimeRangeKey = TimeRangeKey.LAST_24_HOURS) -> DeviceDetailResponse:
        await self.telemetry_service.sync_offline_devices()
        range_label, delta = parse_range_label(range_key)
        since = datetime.now(UTC) - delta

        result = await self.session.execute(
            select(Device).options(selectinload(Device.fleet)).where(Device.id == device_id)
        )
        device = result.scalar_one_or_none()
        if device is None:
            raise ApiError(404, "device_not_found", f"Device {device_id} was not found")

        telemetry_result = await self.session.execute(
            select(TelemetryPoint)
            .where(TelemetryPoint.device_id == device_id, TelemetryPoint.recorded_at >= since)
            .order_by(TelemetryPoint.recorded_at)
        )
        telemetry = list(telemetry_result.scalars().all())

        alerts = await self._load_alerts(device_id=device_id)
        events = await self._load_events(device_id=device_id, since=since)
        insights = await self._latest_insights()
        route = [
            MapPoint(
                id=f"{device.id}-{index}",
                name=device.name,
                latitude=point.latitude,
                longitude=point.longitude,
                status=device.status,
                health_score=device.health_score,
                location_name=device.location_name,
                fleet_name=device.fleet.name,
                asset_type=device.asset_type,
            )
            for index, point in enumerate(telemetry[:: max(len(telemetry) // 20, 1)] or telemetry)
        ]

        card = to_device_card(device, device.fleet.name, active_alerts=sum(1 for alert in alerts if alert.status == AlertStatus.ACTIVE))
        return DeviceDetailResponse(
            device=card,
            telemetry=[to_telemetry_out(point) for point in telemetry],
            route=route,
            alerts=[to_alert_out(alert, device.name) for alert in alerts[:12]],
            timeline=[to_event_out(event, device.name) for event in events[:24]],
            maintenance=to_maintenance_out(insights[device.id], device.name) if device.id in insights else None,
        )

    async def analytics_summary(self, *, range_key: TimeRangeKey = TimeRangeKey.LAST_7_DAYS, fleet_id: str | None = None) -> AnalyticsResponse:
        overview = await self.dashboard_overview(range_key=range_key, fleet_id=fleet_id)
        fault_trend = overview.alert_trend[-10:]
        fleet_scores = overview.fleet_health
        uptime_card = next(metric for metric in overview.metrics if metric.label == "Fleet uptime")
        usage_card = next(metric for metric in overview.metrics if metric.label == "Avg daily usage")
        health_card = next(metric for metric in overview.metrics if metric.label == "Mean health score")
        return AnalyticsResponse(
            generated_at=overview.generated_at,
            uptime_pct=float(uptime_card.value.rstrip("%")),
            avg_daily_usage_km=float(usage_card.value.replace(" km", "")),
            avg_health_score=float(health_card.value),
            active_alerts=len(overview.active_alerts),
            fault_trend=fault_trend,
            fleet_scores=fleet_scores,
        )

    async def list_alerts(
        self,
        *,
        fleet_id: str | None = None,
        device_id: str | None = None,
        severity: AlertSeverity | None = None,
        status: AlertStatus | None = None,
        range_key: TimeRangeKey = TimeRangeKey.LAST_7_DAYS,
    ) -> list[AlertOut]:
        await self.telemetry_service.sync_offline_devices()
        _, delta = parse_range_label(range_key)
        since = datetime.now(UTC) - delta
        alerts = await self._load_alerts(
            fleet_id=fleet_id,
            device_id=device_id,
            severity=severity,
            status=status,
            since=since,
        )
        return [to_alert_out(alert, alert.device.name) for alert in alerts]

    async def list_events(self, *, device_id: str | None = None, range_key: TimeRangeKey = TimeRangeKey.LAST_7_DAYS) -> list[EventOut]:
        _, delta = parse_range_label(range_key)
        since = datetime.now(UTC) - delta
        events = await self._load_events(device_id=device_id, since=since)
        return [to_event_out(event, event.device.name) for event in events]

    async def export_csv(self, *, range_key: TimeRangeKey = TimeRangeKey.LAST_7_DAYS, fleet_id: str | None = None) -> str:
        await self.telemetry_service.sync_offline_devices()
        devices = await self._load_devices(fleet_id)
        insights = await self._latest_insights(fleet_id)
        alerts = await self._load_alerts(fleet_id=fleet_id, status=AlertStatus.ACTIVE)
        alert_counts = defaultdict(int)
        for alert in alerts:
            alert_counts[alert.device_id] += 1

        buffer = StringIO()
        buffer.write("device_id,name,fleet,status,health_score,last_seen_at,active_alerts,next_service_in_days,predicted_fault\n")
        for device in devices:
            insight = insights.get(device.id)
            next_service = "" if insight is None or insight.next_service_in_days is None else str(insight.next_service_in_days)
            predicted_fault = "" if insight is None or insight.predicted_fault is None else insight.predicted_fault
            last_seen = "" if device.last_seen_at is None else device.last_seen_at.isoformat()
            buffer.write(
                f"{device.id},{device.name},{device.fleet.name},{device.status},{device.health_score:.1f},{last_seen},{alert_counts.get(device.id, 0)},{next_service},{predicted_fault}\n"
            )
        return buffer.getvalue()

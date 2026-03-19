from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import ApiError
from app.db.models import Alert, Device, DeviceEvent, MaintenanceInsight, TelemetryPoint
from app.domain import AlertRuleType, AlertSeverity, AlertStatus, DeviceStatus, EventType
from app.schemas import IngestionResult, TelemetryIn


@dataclass
class RuleEvaluation:
    rule_type: AlertRuleType
    active: bool
    severity: AlertSeverity
    title: str
    description: str
    metric_name: str | None = None
    metric_value: float | None = None
    threshold_value: float | None = None


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def coerce_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def compute_health_score(record: TelemetryIn) -> float:
    score = 100.0
    peak_temp = max(record.engine_temp_c, record.motor_temp_c or 0)
    score -= max(0.0, peak_temp - 74.0) * 0.85
    if record.battery_pct is not None:
        score -= max(0.0, 28.0 - record.battery_pct) * 1.25
    if record.fuel_pct is not None:
        score -= max(0.0, 20.0 - record.fuel_pct) * 1.1
    if record.vibration_mm_s is not None:
        score -= max(0.0, record.vibration_mm_s - 4.2) * 7.5
    if record.tire_pressure_psi is not None and record.tire_pressure_psi < 32:
        score -= (32 - record.tire_pressure_psi) * 2.0
    if record.signal_strength_dbm is not None and record.signal_strength_dbm < -112:
        score -= abs(record.signal_strength_dbm + 112) * 0.7
    return round(clamp(score, 8.0, 100.0), 1)


def derive_status(health_score: float, has_critical: bool, has_warning: bool) -> DeviceStatus:
    if has_critical or health_score < 55:
        return DeviceStatus.CRITICAL
    if has_warning or health_score < 78:
        return DeviceStatus.WARNING
    return DeviceStatus.HEALTHY


def evaluate_rules(record: TelemetryIn) -> list[RuleEvaluation]:
    evaluations: list[RuleEvaluation] = []
    peak_temp = max(record.engine_temp_c, record.motor_temp_c or 0)
    overheat_active = peak_temp >= 92
    evaluations.append(
        RuleEvaluation(
            rule_type=AlertRuleType.OVERHEAT,
            active=overheat_active,
            severity=AlertSeverity.CRITICAL if peak_temp >= 98 else AlertSeverity.WARNING,
            title="Thermal ceiling breached",
            description=f"Peak system temperature reached {peak_temp:.1f}C.",
            metric_name="temperature_c",
            metric_value=peak_temp,
            threshold_value=92.0,
        )
    )

    battery_metric = None
    battery_value = None
    battery_threshold = None
    battery_severity = AlertSeverity.WARNING
    battery_active = False
    if record.battery_pct is not None and record.battery_pct <= 22:
        battery_metric = "battery_pct"
        battery_value = record.battery_pct
        battery_threshold = 22.0
        battery_severity = AlertSeverity.CRITICAL if record.battery_pct <= 10 else AlertSeverity.WARNING
        battery_active = True
    elif record.fuel_pct is not None and record.fuel_pct <= 15:
        battery_metric = "fuel_pct"
        battery_value = record.fuel_pct
        battery_threshold = 15.0
        battery_severity = AlertSeverity.CRITICAL if record.fuel_pct <= 8 else AlertSeverity.WARNING
        battery_active = True

    evaluations.append(
        RuleEvaluation(
            rule_type=AlertRuleType.LOW_ENERGY,
            active=battery_active,
            severity=battery_severity,
            title="Energy reserve is low",
            description="Battery or fuel reserve has crossed the operating threshold.",
            metric_name=battery_metric,
            metric_value=battery_value,
            threshold_value=battery_threshold,
        )
    )

    abnormal_metric = None
    abnormal_value = None
    abnormal_threshold = None
    abnormal_severity = AlertSeverity.WARNING
    abnormal_active = False
    if record.vibration_mm_s is not None and record.vibration_mm_s >= 7.5:
        abnormal_metric = "vibration_mm_s"
        abnormal_value = record.vibration_mm_s
        abnormal_threshold = 7.5
        abnormal_severity = AlertSeverity.CRITICAL if record.vibration_mm_s >= 9 else AlertSeverity.WARNING
        abnormal_active = True
    elif record.tire_pressure_psi is not None and (record.tire_pressure_psi < 30 or record.tire_pressure_psi > 42):
        abnormal_metric = "tire_pressure_psi"
        abnormal_value = record.tire_pressure_psi
        abnormal_threshold = 32 if record.tire_pressure_psi < 30 else 40
        abnormal_active = True
    elif record.signal_strength_dbm is not None and record.signal_strength_dbm <= -115:
        abnormal_metric = "signal_strength_dbm"
        abnormal_value = record.signal_strength_dbm
        abnormal_threshold = -115.0
        abnormal_active = True

    evaluations.append(
        RuleEvaluation(
            rule_type=AlertRuleType.ABNORMAL_READING,
            active=abnormal_active,
            severity=abnormal_severity,
            title="Sensor anomaly detected",
            description="One or more telemetry signals drifted outside the normal operating band.",
            metric_name=abnormal_metric,
            metric_value=abnormal_value,
            threshold_value=abnormal_threshold,
        )
    )
    return evaluations


async def _get_devices(session: AsyncSession, device_ids: list[str]) -> dict[str, Device]:
    result = await session.execute(
        select(Device).options(selectinload(Device.fleet)).where(Device.id.in_(device_ids))
    )
    devices = {device.id: device for device in result.scalars().all()}
    missing = set(device_ids) - set(devices)
    if missing:
        raise ApiError(404, "device_not_found", f"Unknown devices: {', '.join(sorted(missing))}")
    return devices


async def _get_active_alerts(
    session: AsyncSession, device_ids: list[str]
) -> dict[tuple[str, AlertRuleType], Alert]:
    result = await session.execute(
        select(Alert).where(Alert.device_id.in_(device_ids), Alert.status == AlertStatus.ACTIVE)
    )
    return {(alert.device_id, AlertRuleType(alert.rule_type)): alert for alert in result.scalars().all()}


async def _get_latest_insights(session: AsyncSession, device_ids: list[str]) -> dict[str, MaintenanceInsight]:
    result = await session.execute(
        select(MaintenanceInsight)
        .where(MaintenanceInsight.device_id.in_(device_ids))
        .order_by(MaintenanceInsight.device_id, MaintenanceInsight.created_at.desc())
    )
    insights: dict[str, MaintenanceInsight] = {}
    for insight in result.scalars().all():
        insights.setdefault(insight.device_id, insight)
    return insights


class TelemetryService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def ingest_batch(self, records: list[TelemetryIn]) -> IngestionResult:
        if not records:
            return IngestionResult(ingested=0, alerts_triggered=0, alerts_resolved=0, events_created=0)

        ordered_records = sorted(records, key=lambda item: item.recorded_at)
        devices = await _get_devices(self.session, list({record.device_id for record in ordered_records}))
        active_alerts = await _get_active_alerts(self.session, list(devices))
        insights = await _get_latest_insights(self.session, list(devices))

        alerts_triggered = 0
        alerts_resolved = 0
        events_created = 0

        for record in ordered_records:
            device = devices[record.device_id]
            point = TelemetryPoint(**record.model_dump())
            self.session.add(point)

            rule_evaluations = evaluate_rules(record)
            has_critical = any(rule.active and rule.severity == AlertSeverity.CRITICAL for rule in rule_evaluations)
            has_warning = any(rule.active for rule in rule_evaluations)
            health_score = compute_health_score(record)

            device.latitude = record.latitude
            device.longitude = record.longitude
            device.last_seen_at = record.recorded_at
            device.odometer_km = record.odometer_km
            device.runtime_hours = record.runtime_hours
            device.health_score = health_score
            device.status = derive_status(health_score, has_critical, has_warning)

            insight = insights.get(device.id)
            if insight is None:
                insight = MaintenanceInsight(
                    device_id=device.id,
                    created_at=record.recorded_at,
                    health_score=health_score,
                    recommendation="Continue monitoring baseline telemetry for trend drift.",
                )
                self.session.add(insight)
                insights[device.id] = insight

            insight.created_at = record.recorded_at
            insight.health_score = health_score
            avg_daily_usage = max(0.0, record.odometer_km / max(record.runtime_hours / 8.0, 1.0))
            due_in_km = max(device.service_interval_km - (record.odometer_km % device.service_interval_km), 0.0)
            due_in_hours = max(device.service_interval_hours - (record.runtime_hours % device.service_interval_hours), 0.0)
            insight.service_due_in_km = round(due_in_km, 1)
            insight.service_due_in_hours = round(due_in_hours, 1)
            insight.avg_daily_usage_km = round(avg_daily_usage, 1)
            insight.uptime_ratio_7d = 1.0
            if health_score < 60:
                insight.predicted_fault = "Cooling circuit drift"
                insight.recommendation = "Inspect cooling loop and fan performance within the next service window."
            elif due_in_km < 1500 or due_in_hours < 35:
                insight.predicted_fault = "Service window approaching"
                insight.recommendation = "Prepare a preventive service visit and replenish consumables."
            else:
                insight.predicted_fault = "Nominal"
                insight.recommendation = "Asset is tracking within baseline ranges."
            denominator = max(avg_daily_usage, 1.0)
            insight.next_service_in_days = int(round(due_in_km / denominator))

            for rule in rule_evaluations:
                active_alert = active_alerts.get((device.id, rule.rule_type))
                if rule.active:
                    if active_alert is None:
                        alert = Alert(
                            device_id=device.id,
                            rule_type=rule.rule_type,
                            severity=rule.severity,
                            status=AlertStatus.ACTIVE,
                            title=rule.title,
                            description=rule.description,
                            metric_name=rule.metric_name,
                            metric_value=rule.metric_value,
                            threshold_value=rule.threshold_value,
                            triggered_at=record.recorded_at,
                        )
                        self.session.add(alert)
                        active_alerts[(device.id, rule.rule_type)] = alert
                        alerts_triggered += 1
                        self.session.add(
                            DeviceEvent(
                                device_id=device.id,
                                event_type=EventType.ALERT_TRIGGERED,
                                category=rule.rule_type,
                                severity=rule.severity,
                                occurred_at=record.recorded_at,
                                summary=rule.title,
                                details=rule.description,
                                payload={"metric": rule.metric_name, "value": rule.metric_value},
                            )
                        )
                        events_created += 1
                    else:
                        active_alert.severity = rule.severity
                        active_alert.description = rule.description
                        active_alert.metric_name = rule.metric_name
                        active_alert.metric_value = rule.metric_value
                        active_alert.threshold_value = rule.threshold_value
                elif active_alert is not None:
                    active_alert.status = AlertStatus.RESOLVED
                    active_alert.resolved_at = record.recorded_at
                    active_alerts.pop((device.id, rule.rule_type), None)
                    alerts_resolved += 1
                    self.session.add(
                        DeviceEvent(
                            device_id=device.id,
                            event_type=EventType.ALERT_RESOLVED,
                            category=rule.rule_type,
                            severity=AlertSeverity.INFO,
                            occurred_at=record.recorded_at,
                            summary=f"{rule.title} resolved",
                            details="Telemetry returned to the acceptable operating range.",
                            payload={"metric": rule.metric_name},
                        )
                    )
                    events_created += 1

        await self.session.flush()
        return IngestionResult(
            ingested=len(ordered_records),
            alerts_triggered=alerts_triggered,
            alerts_resolved=alerts_resolved,
            events_created=events_created,
        )

    async def recent_telemetry(self, device_id: str, hours: int = 24) -> list[TelemetryPoint]:
        start = datetime.now(UTC) - timedelta(hours=hours)
        result = await self.session.execute(
            select(TelemetryPoint)
            .where(TelemetryPoint.device_id == device_id, TelemetryPoint.recorded_at >= start)
            .order_by(TelemetryPoint.recorded_at)
        )
        return list(result.scalars().all())

    async def sync_offline_devices(self, *, reference_time: datetime | None = None) -> None:
        settings = get_settings()
        now = reference_time or datetime.now(UTC)
        threshold = now - timedelta(minutes=settings.offline_threshold_minutes)
        result = await self.session.execute(select(Device))
        devices = list(result.scalars().all())
        active_offline_alerts = await _get_active_alerts(self.session, [device.id for device in devices])

        for device in devices:
            offline_key = (device.id, AlertRuleType.OFFLINE_DEVICE)
            active_alert = active_offline_alerts.get(offline_key)
            last_seen_at = coerce_utc(device.last_seen_at)
            is_offline = last_seen_at is None or last_seen_at < threshold
            if is_offline:
                device.status = DeviceStatus.OFFLINE
                if active_alert is None:
                    alert = Alert(
                        device_id=device.id,
                        rule_type=AlertRuleType.OFFLINE_DEVICE,
                        severity=AlertSeverity.CRITICAL,
                        status=AlertStatus.ACTIVE,
                        title="Device heartbeat lost",
                        description="No telemetry heartbeat was observed inside the offline threshold window.",
                        metric_name="minutes_since_last_seen",
                        metric_value=(now - (last_seen_at or threshold)).total_seconds() / 60,
                        threshold_value=float(settings.offline_threshold_minutes),
                        triggered_at=now,
                    )
                    self.session.add(alert)
                    self.session.add(
                        DeviceEvent(
                            device_id=device.id,
                            event_type=EventType.ALERT_TRIGGERED,
                            category=AlertRuleType.OFFLINE_DEVICE,
                            severity=AlertSeverity.CRITICAL,
                            occurred_at=now,
                            summary="Device heartbeat lost",
                            details="The platform marked the asset offline after missing telemetry updates.",
                            payload=None,
                        )
                    )
            elif active_alert is not None:
                active_alert.status = AlertStatus.RESOLVED
                active_alert.resolved_at = now
                device.status = DeviceStatus.WARNING if device.health_score < 78 else DeviceStatus.HEALTHY
                self.session.add(
                    DeviceEvent(
                        device_id=device.id,
                        event_type=EventType.ALERT_RESOLVED,
                        category=AlertRuleType.OFFLINE_DEVICE,
                        severity=AlertSeverity.INFO,
                        occurred_at=now,
                        summary="Device heartbeat restored",
                        details="Telemetry has resumed for the asset.",
                        payload=None,
                    )
                )

        await self.session.flush()

from __future__ import annotations

from decimal import Decimal

from app.db.models import Alert, Device, DeviceEvent, Fleet, MaintenanceInsight, TelemetryPoint
from app.schemas import AlertOut, DeviceCard, EventOut, FleetOut, MaintenanceInsightOut, MapPoint, TelemetryPointOut


def _to_float(value: float | Decimal | None) -> float | None:
    if value is None:
        return None
    return float(value)


def to_fleet_out(fleet: Fleet) -> FleetOut:
    return FleetOut.model_validate(fleet)


def to_device_card(device: Device, fleet_name: str, active_alerts: int = 0) -> DeviceCard:
    return DeviceCard(
        id=device.id,
        fleet_id=device.fleet_id,
        fleet_name=fleet_name,
        name=device.name,
        external_id=device.external_id,
        device_kind=device.device_kind,
        asset_type=device.asset_type,
        owner_name=device.owner_name,
        status=device.status,
        location_name=device.location_name,
        latitude=device.latitude,
        longitude=device.longitude,
        firmware_version=device.firmware_version,
        serial_number=device.serial_number,
        vin=device.vin,
        last_seen_at=device.last_seen_at,
        odometer_km=device.odometer_km,
        runtime_hours=device.runtime_hours,
        health_score=device.health_score,
        active_alerts=active_alerts,
    )


def to_telemetry_out(point: TelemetryPoint) -> TelemetryPointOut:
    return TelemetryPointOut.model_validate(point)


def to_alert_out(alert: Alert, device_name: str) -> AlertOut:
    return AlertOut(
        id=alert.id,
        device_id=alert.device_id,
        device_name=device_name,
        rule_type=alert.rule_type,
        severity=alert.severity,
        status=alert.status,
        title=alert.title,
        description=alert.description,
        metric_name=alert.metric_name,
        metric_value=_to_float(alert.metric_value),
        threshold_value=_to_float(alert.threshold_value),
        triggered_at=alert.triggered_at,
        resolved_at=alert.resolved_at,
    )


def to_event_out(event: DeviceEvent, device_name: str) -> EventOut:
    return EventOut(
        id=event.id,
        device_id=event.device_id,
        device_name=device_name,
        event_type=event.event_type,
        category=event.category,
        severity=event.severity,
        occurred_at=event.occurred_at,
        summary=event.summary,
        details=event.details,
        payload=event.payload,
    )


def to_maintenance_out(insight: MaintenanceInsight, device_name: str) -> MaintenanceInsightOut:
    return MaintenanceInsightOut(
        id=insight.id,
        device_id=insight.device_id,
        device_name=device_name,
        created_at=insight.created_at,
        health_score=insight.health_score,
        service_due_in_km=insight.service_due_in_km,
        service_due_in_hours=insight.service_due_in_hours,
        next_service_in_days=insight.next_service_in_days,
        predicted_fault=insight.predicted_fault,
        recommendation=insight.recommendation,
        uptime_ratio_7d=insight.uptime_ratio_7d,
        avg_daily_usage_km=insight.avg_daily_usage_km,
    )


def to_map_point(device: Device, fleet_name: str) -> MapPoint:
    return MapPoint(
        id=device.id,
        name=device.name,
        latitude=device.latitude,
        longitude=device.longitude,
        status=device.status,
        health_score=device.health_score,
        location_name=device.location_name,
        fleet_name=fleet_name,
        asset_type=device.asset_type,
    )

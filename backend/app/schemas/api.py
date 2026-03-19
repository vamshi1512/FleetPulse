from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from app.domain import (
    AlertRuleType,
    AlertSeverity,
    AlertStatus,
    DataSource,
    DemoTransport,
    DeviceKind,
    DeviceStatus,
    EventType,
    FleetStatus,
    TimeRangeKey,
)


NameText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=64)]
LocationText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
FirmwareText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=24)]
OptionalSerialText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=32)]


def _ensure_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


class FleetCreate(BaseModel):
    name: NameText
    owner_name: NameText
    region: NameText
    industry: NameText
    status: FleetStatus = FleetStatus.ACTIVE


class FleetOut(FleetCreate):
    model_config = ConfigDict(from_attributes=True)

    id: str
    created_at: datetime


class DeviceCreate(BaseModel):
    fleet_id: ShortText
    name: NameText
    external_id: ShortText
    device_kind: DeviceKind
    asset_type: NameText
    owner_name: NameText
    location_name: LocationText
    latitude: Annotated[float, Field(ge=-90, le=90)]
    longitude: Annotated[float, Field(ge=-180, le=180)]
    firmware_version: FirmwareText = "2026.3.0"
    serial_number: ShortText
    vin: OptionalSerialText | None = None
    service_interval_km: Annotated[float, Field(gt=0, le=100000)] = 12000.0
    service_interval_hours: Annotated[float, Field(gt=0, le=5000)] = 450.0


class DeviceUpdate(BaseModel):
    name: NameText | None = None
    status: DeviceStatus | None = None
    location_name: LocationText | None = None
    latitude: Annotated[float | None, Field(default=None, ge=-90, le=90)] = None
    longitude: Annotated[float | None, Field(default=None, ge=-180, le=180)] = None
    firmware_version: FirmwareText | None = None
    owner_name: NameText | None = None


class DeviceCard(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    fleet_id: str
    fleet_name: str
    name: str
    external_id: str
    device_kind: DeviceKind
    asset_type: str
    owner_name: str
    status: DeviceStatus
    location_name: str
    latitude: float
    longitude: float
    firmware_version: str
    serial_number: str
    vin: str | None = None
    last_seen_at: datetime | None = None
    odometer_km: float
    runtime_hours: float
    health_score: float
    active_alerts: int = 0


class TelemetryIn(BaseModel):
    device_id: ShortText
    recorded_at: datetime
    speed_kph: Annotated[float, Field(ge=0, le=240)] = 0.0
    battery_pct: float | None = Field(default=None, ge=0, le=100)
    fuel_pct: float | None = Field(default=None, ge=0, le=100)
    engine_temp_c: Annotated[float, Field(ge=-40, le=180)] = 0.0
    ambient_temp_c: Annotated[float, Field(ge=-60, le=90)] = 0.0
    motor_temp_c: Annotated[float | None, Field(default=None, ge=-40, le=180)] = None
    engine_rpm: Annotated[float | None, Field(default=None, ge=0, le=12000)] = None
    vibration_mm_s: Annotated[float | None, Field(default=None, ge=0, le=50)] = None
    tire_pressure_psi: Annotated[float | None, Field(default=None, ge=0, le=120)] = None
    voltage_v: Annotated[float | None, Field(default=None, ge=0, le=2000)] = None
    current_a: Annotated[float | None, Field(default=None, ge=-1000, le=1000)] = None
    charge_rate_kw: Annotated[float | None, Field(default=None, ge=0, le=600)] = None
    latitude: Annotated[float, Field(ge=-90, le=90)]
    longitude: Annotated[float, Field(ge=-180, le=180)]
    odometer_km: Annotated[float, Field(ge=0)] = 0.0
    runtime_hours: Annotated[float, Field(ge=0)] = 0.0
    signal_strength_dbm: Annotated[float | None, Field(default=None, ge=-160, le=0)] = None
    source: DataSource = DataSource.API
    payload: dict[str, Any] | None = None

    @field_validator("recorded_at")
    @classmethod
    def normalize_recorded_at(cls, value: datetime) -> datetime:
        return _ensure_utc(value)

    @model_validator(mode="after")
    def validate_energy_shape(self) -> "TelemetryIn":
        if self.charge_rate_kw not in (None, 0) and self.battery_pct is None:
            raise ValueError("charge_rate_kw is only valid for battery-powered assets")
        if self.motor_temp_c is not None and self.battery_pct is None:
            raise ValueError("motor_temp_c requires battery telemetry context")
        return self


class TelemetryBatchIn(BaseModel):
    records: Annotated[list[TelemetryIn], Field(min_length=1, max_length=500)]


class TelemetryPointOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    device_id: str
    recorded_at: datetime
    speed_kph: float
    battery_pct: float | None = None
    fuel_pct: float | None = None
    engine_temp_c: float
    ambient_temp_c: float
    motor_temp_c: float | None = None
    engine_rpm: float | None = None
    vibration_mm_s: float | None = None
    tire_pressure_psi: float | None = None
    voltage_v: float | None = None
    current_a: float | None = None
    charge_rate_kw: float | None = None
    latitude: float
    longitude: float
    odometer_km: float
    runtime_hours: float
    signal_strength_dbm: float | None = None
    source: DataSource


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    device_id: str
    device_name: str
    rule_type: AlertRuleType
    severity: AlertSeverity
    status: AlertStatus
    title: str
    description: str
    metric_name: str | None = None
    metric_value: float | None = None
    threshold_value: float | None = None
    triggered_at: datetime
    resolved_at: datetime | None = None


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    device_id: str
    device_name: str
    event_type: EventType
    category: AlertRuleType
    severity: AlertSeverity
    occurred_at: datetime
    summary: str
    details: str
    payload: dict[str, Any] | None = None


class MaintenanceInsightOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    device_id: str
    device_name: str
    created_at: datetime
    health_score: float
    service_due_in_km: float | None = None
    service_due_in_hours: float | None = None
    next_service_in_days: int | None = None
    predicted_fault: str | None = None
    recommendation: str
    uptime_ratio_7d: float
    avg_daily_usage_km: float


class MetricCard(BaseModel):
    label: str
    value: str
    change: str
    trend: Literal["positive", "warning", "negative", "neutral"] = "neutral"


class BreakdownItem(BaseModel):
    label: str
    value: float
    color: str


class TrendPoint(BaseModel):
    label: str
    value: float
    secondary_value: float | None = None


class MapPoint(BaseModel):
    id: str
    name: str
    latitude: float
    longitude: float
    status: DeviceStatus
    health_score: float
    location_name: str
    fleet_name: str
    asset_type: str


class DashboardOverview(BaseModel):
    generated_at: datetime
    range_label: TimeRangeKey
    metrics: list[MetricCard]
    status_breakdown: list[BreakdownItem]
    severity_breakdown: list[BreakdownItem]
    fleet_health: list[TrendPoint]
    usage_trend: list[TrendPoint]
    alert_trend: list[TrendPoint]
    live_map: list[MapPoint]
    active_alerts: list[AlertOut]
    spotlight_devices: list[DeviceCard]
    maintenance_queue: list[MaintenanceInsightOut]


class DeviceDetailResponse(BaseModel):
    device: DeviceCard
    telemetry: list[TelemetryPointOut]
    route: list[MapPoint]
    alerts: list[AlertOut]
    timeline: list[EventOut]
    maintenance: MaintenanceInsightOut | None = None


class DeviceListResponse(BaseModel):
    items: list[DeviceCard]
    fleets: list[FleetOut]
    total: int


class AnalyticsResponse(BaseModel):
    generated_at: datetime
    uptime_pct: float
    avg_daily_usage_km: float
    avg_health_score: float
    active_alerts: int
    fault_trend: list[TrendPoint]
    fleet_scores: list[TrendPoint]


class IngestionResult(BaseModel):
    ingested: int
    alerts_triggered: int
    alerts_resolved: int
    events_created: int


class DemoSimulationRequest(BaseModel):
    iterations: int = Field(default=12, ge=1, le=500)
    interval_seconds: float = Field(default=0.1, ge=0, le=60)
    via: DemoTransport = DemoTransport.DIRECT


class HealthResponse(BaseModel):
    status: Literal["ok"]
    app: str
    version: str
    generated_at: datetime
    database_mode: str
    demo_mode: bool

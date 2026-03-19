from __future__ import annotations

from datetime import datetime
from uuid import uuid4

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Index, Integer, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.domain import AlertSeverity, AlertStatus, DataSource, DeviceStatus, FleetStatus


def new_id() -> str:
    return str(uuid4())


class Fleet(Base):
    __tablename__ = "fleets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    owner_name: Mapped[str] = mapped_column(String(120))
    region: Mapped[str] = mapped_column(String(80))
    industry: Mapped[str] = mapped_column(String(80))
    status: Mapped[str] = mapped_column(String(24), default=FleetStatus.ACTIVE)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    devices: Mapped[list["Device"]] = relationship(back_populates="fleet", lazy="selectin")


class Device(Base):
    __tablename__ = "devices"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    fleet_id: Mapped[str] = mapped_column(ForeignKey("fleets.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120), index=True)
    external_id: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    device_kind: Mapped[str] = mapped_column(String(24))
    asset_type: Mapped[str] = mapped_column(String(48))
    owner_name: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(24), default=DeviceStatus.HEALTHY, index=True)
    location_name: Mapped[str] = mapped_column(String(120))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    firmware_version: Mapped[str] = mapped_column(String(24), default="2026.3.0")
    serial_number: Mapped[str] = mapped_column(String(64), unique=True)
    vin: Mapped[str | None] = mapped_column(String(32), nullable=True)
    installed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    odometer_km: Mapped[float] = mapped_column(Float, default=0.0)
    runtime_hours: Mapped[float] = mapped_column(Float, default=0.0)
    service_interval_km: Mapped[float] = mapped_column(Float, default=12000.0)
    service_interval_hours: Mapped[float] = mapped_column(Float, default=450.0)
    health_score: Mapped[float] = mapped_column(Float, default=98.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    fleet: Mapped["Fleet"] = relationship(back_populates="devices", lazy="selectin")
    telemetry_points: Mapped[list["TelemetryPoint"]] = relationship(back_populates="device", lazy="selectin")
    alerts: Mapped[list["Alert"]] = relationship(back_populates="device", lazy="selectin")
    events: Mapped[list["DeviceEvent"]] = relationship(back_populates="device", lazy="selectin")
    maintenance_insights: Mapped[list["MaintenanceInsight"]] = relationship(back_populates="device", lazy="selectin")


class TelemetryPoint(Base):
    __tablename__ = "telemetry_points"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"), index=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    speed_kph: Mapped[float] = mapped_column(Float, default=0.0)
    battery_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    fuel_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    engine_temp_c: Mapped[float] = mapped_column(Float, default=0.0)
    ambient_temp_c: Mapped[float] = mapped_column(Float, default=0.0)
    motor_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    engine_rpm: Mapped[float | None] = mapped_column(Float, nullable=True)
    vibration_mm_s: Mapped[float | None] = mapped_column(Float, nullable=True)
    tire_pressure_psi: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_v: Mapped[float | None] = mapped_column(Float, nullable=True)
    current_a: Mapped[float | None] = mapped_column(Float, nullable=True)
    charge_rate_kw: Mapped[float | None] = mapped_column(Float, nullable=True)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    odometer_km: Mapped[float] = mapped_column(Float, default=0.0)
    runtime_hours: Mapped[float] = mapped_column(Float, default=0.0)
    signal_strength_dbm: Mapped[float | None] = mapped_column(Float, nullable=True)
    source: Mapped[str] = mapped_column(String(24), default=DataSource.API)
    payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    device: Mapped["Device"] = relationship(back_populates="telemetry_points", lazy="selectin")


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    device_id: Mapped[str] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"), index=True)
    rule_type: Mapped[str] = mapped_column(String(48), index=True)
    severity: Mapped[str] = mapped_column(String(24), index=True)
    status: Mapped[str] = mapped_column(String(24), default=AlertStatus.ACTIVE, index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    metric_name: Mapped[str | None] = mapped_column(String(64), nullable=True)
    metric_value: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    threshold_value: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    triggered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    device: Mapped["Device"] = relationship(back_populates="alerts", lazy="selectin")


class DeviceEvent(Base):
    __tablename__ = "device_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    device_id: Mapped[str] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"), index=True)
    event_type: Mapped[str] = mapped_column(String(48), index=True)
    category: Mapped[str] = mapped_column(String(48), index=True)
    severity: Mapped[str] = mapped_column(String(24), default=AlertSeverity.INFO, index=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    summary: Mapped[str] = mapped_column(String(180))
    details: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    device: Mapped["Device"] = relationship(back_populates="events", lazy="selectin")


class MaintenanceInsight(Base):
    __tablename__ = "maintenance_insights"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    device_id: Mapped[str] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    health_score: Mapped[float] = mapped_column(Float)
    service_due_in_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    service_due_in_hours: Mapped[float | None] = mapped_column(Float, nullable=True)
    next_service_in_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    predicted_fault: Mapped[str | None] = mapped_column(String(120), nullable=True)
    recommendation: Mapped[str] = mapped_column(Text)
    uptime_ratio_7d: Mapped[float] = mapped_column(Float, default=1.0)
    avg_daily_usage_km: Mapped[float] = mapped_column(Float, default=0.0)

    device: Mapped["Device"] = relationship(back_populates="maintenance_insights", lazy="selectin")


Index("ix_telemetry_device_time", TelemetryPoint.device_id, TelemetryPoint.recorded_at)
Index("ix_alert_device_status_time", Alert.device_id, Alert.status, Alert.triggered_at)
Index("ix_event_device_time", DeviceEvent.device_id, DeviceEvent.occurred_at)
Index("ix_maintenance_device_time", MaintenanceInsight.device_id, MaintenanceInsight.created_at)

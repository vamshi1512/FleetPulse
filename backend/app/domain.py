from __future__ import annotations

from datetime import timedelta
from enum import StrEnum


class FleetStatus(StrEnum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class DeviceKind(StrEnum):
    VEHICLE = "vehicle"
    DEVICE = "device"


class DeviceStatus(StrEnum):
    HEALTHY = "healthy"
    WARNING = "warning"
    CRITICAL = "critical"
    OFFLINE = "offline"
    MAINTENANCE = "maintenance"


class AlertSeverity(StrEnum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertStatus(StrEnum):
    ACTIVE = "active"
    RESOLVED = "resolved"


class AlertRuleType(StrEnum):
    OVERHEAT = "overheat"
    LOW_ENERGY = "low_energy"
    ABNORMAL_READING = "abnormal_reading"
    OFFLINE_DEVICE = "offline_device"


class EventType(StrEnum):
    ALERT_TRIGGERED = "alert_triggered"
    ALERT_RESOLVED = "alert_resolved"
    SERVICE_DUE = "service_due"
    MAINTENANCE_UPDATED = "maintenance_updated"


class DataSource(StrEnum):
    API = "api"
    SEED = "seed"
    SIMULATOR = "simulator"
    MQTT = "mqtt"
    TEST = "test"


class DemoTransport(StrEnum):
    DIRECT = "direct"
    MQTT = "mqtt"


class TimeRangeKey(StrEnum):
    LAST_24_HOURS = "24h"
    LAST_7_DAYS = "7d"
    LAST_30_DAYS = "30d"


RANGE_TO_DELTA = {
    TimeRangeKey.LAST_24_HOURS: timedelta(hours=24),
    TimeRangeKey.LAST_7_DAYS: timedelta(days=7),
    TimeRangeKey.LAST_30_DAYS: timedelta(days=30),
}

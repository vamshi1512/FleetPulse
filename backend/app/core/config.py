from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="FLEETPULSE_", env_file=".env", extra="ignore")

    app_name: str = "FleetPulse"
    api_prefix: str = "/api/v1"
    database_url: str = "sqlite+aiosqlite:///./fleetpulse.db"
    redis_url: str = "redis://redis:6379/0"
    mqtt_url: str = "mqtt://mosquitto:1883"
    mqtt_topic: str = "fleetpulse/telemetry"
    cors_origins: list[str] = ["http://localhost:5173"]
    metrics_enabled: bool = True
    seed_on_start: bool = True
    demo_mode: bool = True
    log_level: str = "INFO"
    offline_threshold_minutes: int = 15
    export_dir: str = "./exports"
    simulator_tick_seconds: float = 1.0
    demo_devices_count: int = 10
    report_retention_days: int = 7
    api_host: str = "0.0.0.0"
    api_port: int = 8000


@lru_cache
def get_settings() -> Settings:
    return Settings()

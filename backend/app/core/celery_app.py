from __future__ import annotations

from celery import Celery

from app.core.config import get_settings


settings = get_settings()

celery_app = Celery(
    "fleetpulse",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.workers.tasks"],
)
celery_app.conf.update(
    task_default_queue="fleetpulse",
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    beat_schedule={
        "evaluate-offline-devices": {
            "task": "app.workers.tasks.evaluate_offline_devices_task",
            "schedule": 60.0,
        },
    },
)

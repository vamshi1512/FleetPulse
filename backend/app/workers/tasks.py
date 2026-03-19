from __future__ import annotations

import asyncio

from app.core.celery_app import celery_app
from app.db.session import get_session_factory
from app.services.telemetry import TelemetryService


@celery_app.task(name="app.workers.tasks.evaluate_offline_devices_task")
def evaluate_offline_devices_task() -> str:
    asyncio.run(_evaluate())
    return "ok"


async def _evaluate() -> None:
    async with get_session_factory()() as session:
        await TelemetryService(session).sync_offline_devices()
        await session.commit()

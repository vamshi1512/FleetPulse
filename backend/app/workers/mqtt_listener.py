from __future__ import annotations

import asyncio
import json
import logging
from urllib.parse import urlparse

import aiomqtt

from app.core.config import get_settings
from app.core.logging import configure_logging
from app.db.session import get_session_factory, init_db
from app.schemas import TelemetryBatchIn, TelemetryIn
from app.services.telemetry import TelemetryService


logger = logging.getLogger(__name__)


async def consume_forever() -> None:
    configure_logging()
    settings = get_settings()
    await init_db()
    url = urlparse(settings.mqtt_url)
    hostname = url.hostname or "localhost"
    port = url.port or 1883

    while True:
        try:
            async with aiomqtt.Client(hostname=hostname, port=port) as client:
                await client.subscribe(f"{settings.mqtt_topic}/#")
                async for message in client.messages:
                    payload = json.loads(message.payload.decode())
                    if isinstance(payload, dict) and "records" in payload:
                        batch = TelemetryBatchIn.model_validate(payload)
                        records = batch.records
                    else:
                        records = [TelemetryIn.model_validate(payload)]

                    async with get_session_factory()() as session:
                        await TelemetryService(session).ingest_batch(records)
                        await session.commit()
        except Exception:  # pragma: no cover - long-running worker recovery path
            logger.exception("mqtt_listener_failure")
            await asyncio.sleep(3)


def main() -> None:
    asyncio.run(consume_forever())


if __name__ == "__main__":
    main()

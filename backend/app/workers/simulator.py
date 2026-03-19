from __future__ import annotations

import argparse
import asyncio

from app.core.logging import configure_logging
from app.db.session import get_session_factory, init_db
from app.schemas import DemoSimulationRequest
from app.services.demo import DemoService


async def _run(args: argparse.Namespace) -> None:
    configure_logging()
    await init_db()
    async with get_session_factory()() as session:
        await DemoService(session).seed()
        await session.commit()
        await DemoService(session).simulate(
            DemoSimulationRequest(iterations=args.iterations, interval_seconds=args.interval, via=args.via)
        )


def main() -> None:
    parser = argparse.ArgumentParser(description="FleetPulse telemetry simulator")
    parser.add_argument("--iterations", type=int, default=100)
    parser.add_argument("--interval", type=float, default=1.0)
    parser.add_argument("--via", choices=["direct", "mqtt"], default="mqtt")
    args = parser.parse_args()
    asyncio.run(_run(args))


if __name__ == "__main__":
    main()

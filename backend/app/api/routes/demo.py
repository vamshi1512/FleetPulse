from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.schemas import DemoSimulationRequest
from app.services.demo import DemoService


router = APIRouter()


@router.post("/seed", status_code=status.HTTP_202_ACCEPTED)
async def seed_demo(session: AsyncSession = Depends(get_session)) -> dict[str, str]:
    await DemoService(session).seed()
    await session.commit()
    return {"status": "seeded"}


@router.post("/simulate", status_code=status.HTTP_202_ACCEPTED)
async def run_simulator(
    payload: DemoSimulationRequest,
    session: AsyncSession = Depends(get_session),
) -> dict[str, int]:
    result = await DemoService(session).simulate(payload)
    return result

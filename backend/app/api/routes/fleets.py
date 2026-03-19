from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.schemas import FleetCreate, FleetOut
from app.services.registry import RegistryService
from app.services.presenters import to_fleet_out


router = APIRouter()


@router.get("", response_model=list[FleetOut])
async def list_fleets(session: AsyncSession = Depends(get_session)) -> list[FleetOut]:
    fleets = await RegistryService(session).list_fleets()
    return [to_fleet_out(fleet) for fleet in fleets]


@router.post("", response_model=FleetOut, status_code=status.HTTP_201_CREATED)
async def create_fleet(payload: FleetCreate, session: AsyncSession = Depends(get_session)) -> FleetOut:
    fleet = await RegistryService(session).create_fleet(payload)
    await session.commit()
    return to_fleet_out(fleet)

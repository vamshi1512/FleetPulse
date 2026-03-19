from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.domain import DeviceStatus, TimeRangeKey
from app.schemas import DeviceCard, DeviceCreate, DeviceDetailResponse, DeviceListResponse, DeviceUpdate
from app.services.analytics import AnalyticsService
from app.services.presenters import to_device_card
from app.services.registry import RegistryService
from app.services.telemetry import TelemetryService


router = APIRouter()


@router.get("", response_model=DeviceListResponse)
async def list_devices(
    search: str | None = Query(default=None),
    status_filter: DeviceStatus | None = Query(default=None, alias="status"),
    fleet_id: str | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
) -> DeviceListResponse:
    await TelemetryService(session).sync_offline_devices()
    return await RegistryService(session).list_devices(search=search, status=status_filter, fleet_id=fleet_id)


@router.post("", response_model=DeviceCard, status_code=status.HTTP_201_CREATED)
async def create_device(payload: DeviceCreate, session: AsyncSession = Depends(get_session)) -> DeviceCard:
    device = await RegistryService(session).create_device(payload)
    await session.commit()
    return to_device_card(device, device.fleet.name)


@router.patch("/{device_id}", response_model=DeviceCard)
async def update_device(
    device_id: str,
    payload: DeviceUpdate,
    session: AsyncSession = Depends(get_session),
) -> DeviceCard:
    device = await RegistryService(session).update_device(device_id, payload)
    await session.commit()
    return to_device_card(device, device.fleet.name)


@router.get("/{device_id}", response_model=DeviceDetailResponse)
async def get_device_detail(
    device_id: str,
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_24_HOURS, alias="range"),
    session: AsyncSession = Depends(get_session),
) -> DeviceDetailResponse:
    return await AnalyticsService(session).device_detail(device_id, range_key=range_key)

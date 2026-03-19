from __future__ import annotations

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import ApiError
from app.db.models import Alert, Device, Fleet
from app.domain import AlertStatus, DeviceStatus
from app.schemas import DeviceCreate, DeviceListResponse, DeviceUpdate, FleetCreate
from app.services.presenters import to_device_card, to_fleet_out


class RegistryService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_fleets(self) -> list[Fleet]:
        result = await self.session.execute(select(Fleet).order_by(Fleet.name))
        return list(result.scalars().all())

    async def create_fleet(self, payload: FleetCreate) -> Fleet:
        fleet = Fleet(**payload.model_dump())
        self.session.add(fleet)
        await self.session.flush()
        return fleet

    async def get_device_or_raise(self, device_id: str) -> Device:
        result = await self.session.execute(
            select(Device).options(selectinload(Device.fleet)).where(Device.id == device_id)
        )
        device = result.scalar_one_or_none()
        if device is None:
            raise ApiError(404, "device_not_found", f"Device {device_id} was not found")
        return device

    async def list_devices(
        self,
        *,
        search: str | None = None,
        status: DeviceStatus | None = None,
        fleet_id: str | None = None,
    ) -> DeviceListResponse:
        statement = select(Device).options(selectinload(Device.fleet)).order_by(Device.health_score.asc(), Device.name)
        if search:
            term = f"%{search.lower()}%"
            statement = statement.where(
                or_(
                    func.lower(Device.name).like(term),
                    func.lower(Device.external_id).like(term),
                    func.lower(Device.asset_type).like(term),
                )
            )
        if status:
            statement = statement.where(Device.status == status)
        if fleet_id:
            statement = statement.where(Device.fleet_id == fleet_id)

        result = await self.session.execute(statement)
        devices = list(result.scalars().all())

        alert_result = await self.session.execute(
            select(Alert.device_id, func.count(Alert.id))
            .where(Alert.status == AlertStatus.ACTIVE)
            .group_by(Alert.device_id)
        )
        alert_counts = {device_id: count for device_id, count in alert_result.all()}

        fleets = await self.list_fleets()
        items = [to_device_card(device, device.fleet.name, active_alerts=alert_counts.get(device.id, 0)) for device in devices]
        return DeviceListResponse(items=items, fleets=[to_fleet_out(fleet) for fleet in fleets], total=len(items))

    async def create_device(self, payload: DeviceCreate) -> Device:
        fleet = await self.session.get(Fleet, payload.fleet_id)
        if fleet is None:
            raise ApiError(404, "fleet_not_found", f"Fleet {payload.fleet_id} was not found")

        device = Device(**payload.model_dump())
        self.session.add(device)
        await self.session.flush()
        await self.session.refresh(device, ["fleet"])
        return device

    async def update_device(self, device_id: str, payload: DeviceUpdate) -> Device:
        device = await self.get_device_or_raise(device_id)
        for key, value in payload.model_dump(exclude_none=True).items():
            setattr(device, key, value)
        await self.session.flush()
        return device

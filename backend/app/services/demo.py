from __future__ import annotations

import asyncio
import json
import math
import random
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

import aiomqtt
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.db.models import Device, Fleet
from app.domain import DataSource, DemoTransport, DeviceKind, DeviceStatus
from app.schemas import DemoSimulationRequest, DeviceCreate, FleetCreate, TelemetryIn
from app.services.registry import RegistryService
from app.services.telemetry import TelemetryService


SAMPLE_FLEETS = [
    {"name": "Arctic Linehaul", "owner_name": "Arcturus Mobility", "region": "Nordics", "industry": "Logistics"},
    {"name": "GridForge Field Ops", "owner_name": "GridForge Energy", "region": "DACH", "industry": "Industrial"},
    {"name": "Polar Cold Chain", "owner_name": "Northstar Foods", "region": "Benelux", "industry": "Refrigerated transport"},
]


SAMPLE_DEVICES = [
    {"fleet": "Arctic Linehaul", "name": "ALH-204", "external_id": "veh-alh-204", "device_kind": "vehicle", "asset_type": "EV tractor", "owner_name": "Arcturus Mobility", "location_name": "Stockholm", "latitude": 59.3293, "longitude": 18.0686, "serial_number": "FP-ALH-204", "vin": "YS2R4X20005399411", "service_interval_km": 14000, "service_interval_hours": 420},
    {"fleet": "Arctic Linehaul", "name": "ALH-311", "external_id": "veh-alh-311", "device_kind": "vehicle", "asset_type": "Diesel truck", "owner_name": "Arcturus Mobility", "location_name": "Gothenburg", "latitude": 57.7089, "longitude": 11.9746, "serial_number": "FP-ALH-311", "vin": "YS2R6X20005399427", "service_interval_km": 16000, "service_interval_hours": 390},
    {"fleet": "Arctic Linehaul", "name": "ALH-118", "external_id": "veh-alh-118", "device_kind": "vehicle", "asset_type": "Urban van", "owner_name": "Arcturus Mobility", "location_name": "Malmo", "latitude": 55.605, "longitude": 13.0038, "serial_number": "FP-ALH-118", "vin": "YS2R4X20005399431", "service_interval_km": 12000, "service_interval_hours": 360},
    {"fleet": "GridForge Field Ops", "name": "GF-Plant-7", "external_id": "ind-gf-7", "device_kind": "device", "asset_type": "Generator", "owner_name": "GridForge Energy", "location_name": "Hamburg", "latitude": 53.5511, "longitude": 9.9937, "serial_number": "FP-GFO-007", "service_interval_km": 1000, "service_interval_hours": 520},
    {"fleet": "GridForge Field Ops", "name": "GF-Plant-9", "external_id": "ind-gf-9", "device_kind": "device", "asset_type": "Compressor", "owner_name": "GridForge Energy", "location_name": "Berlin", "latitude": 52.52, "longitude": 13.405, "serial_number": "FP-GFO-009", "service_interval_km": 1000, "service_interval_hours": 480},
    {"fleet": "GridForge Field Ops", "name": "GF-Yard-2", "external_id": "ind-gf-yard-2", "device_kind": "device", "asset_type": "Forklift", "owner_name": "GridForge Energy", "location_name": "Leipzig", "latitude": 51.3397, "longitude": 12.3731, "serial_number": "FP-GFO-102", "service_interval_km": 4000, "service_interval_hours": 340},
    {"fleet": "Polar Cold Chain", "name": "PCC-88", "external_id": "veh-pcc-88", "device_kind": "vehicle", "asset_type": "Reefer truck", "owner_name": "Northstar Foods", "location_name": "Amsterdam", "latitude": 52.3676, "longitude": 4.9041, "serial_number": "FP-PCC-088", "vin": "VF64A20005399101", "service_interval_km": 13000, "service_interval_hours": 410},
    {"fleet": "Polar Cold Chain", "name": "PCC-34", "external_id": "veh-pcc-34", "device_kind": "vehicle", "asset_type": "Reefer van", "owner_name": "Northstar Foods", "location_name": "Rotterdam", "latitude": 51.9244, "longitude": 4.4777, "serial_number": "FP-PCC-034", "vin": "VF64A20005399117", "service_interval_km": 11500, "service_interval_hours": 350},
    {"fleet": "Polar Cold Chain", "name": "PCC-41", "external_id": "veh-pcc-41", "device_kind": "vehicle", "asset_type": "Electric van", "owner_name": "Northstar Foods", "location_name": "Utrecht", "latitude": 52.0907, "longitude": 5.1214, "serial_number": "FP-PCC-041", "vin": "VF64A20005399122", "service_interval_km": 12000, "service_interval_hours": 330},
    {"fleet": "Polar Cold Chain", "name": "PCC-Hub-1", "external_id": "ind-pcc-hub-1", "device_kind": "device", "asset_type": "Cold store sensor", "owner_name": "Northstar Foods", "location_name": "Antwerp", "latitude": 51.2194, "longitude": 4.4025, "serial_number": "FP-PCC-HUB1", "service_interval_km": 1000, "service_interval_hours": 540},
]


class DemoService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.registry = RegistryService(session)
        self.telemetry = TelemetryService(session)

    async def seed(self) -> None:
        existing = await self.session.execute(select(Fleet.id))
        if existing.first():
            return

        fleets: dict[str, Fleet] = {}
        for fleet_payload in SAMPLE_FLEETS:
            fleet = await self.registry.create_fleet(FleetCreate(**fleet_payload))
            fleets[fleet.name] = fleet

        for device_payload in SAMPLE_DEVICES:
            payload = dict(device_payload)
            payload["fleet_id"] = fleets[payload.pop("fleet")].id
            await self.registry.create_device(DeviceCreate(**payload))

        await self.session.flush()
        await self._seed_history()
        await self.session.flush()

    async def _seed_history(self) -> None:
        result = await self.session.execute(select(Device).options(selectinload(Device.fleet)).order_by(Device.name))
        devices = list(result.scalars().all())
        now = datetime.now(UTC).replace(second=0, microsecond=0)
        start = now - timedelta(hours=36)
        steps = 72
        records: list[TelemetryIn] = []
        rng = random.Random(42)

        for device_index, device in enumerate(devices):
            speed_seed = 58 if device.device_kind == DeviceKind.VEHICLE else 14
            battery_seed = 84 - device_index * 4
            fuel_seed = 78 - device_index * 3 if "Diesel" in device.asset_type or "truck" in device.asset_type.lower() else None
            odometer = 18200 + device_index * 3200
            runtime = 240 + device_index * 12

            for step in range(steps):
                ts = start + timedelta(minutes=30 * step)
                phase = (step / 6.0) + device_index
                movement_factor = abs(math.sin(phase))
                ambient = 8 + 7 * math.sin(step / 9)
                speed = speed_seed * movement_factor if device.device_kind == DeviceKind.VEHICLE else 6 + 18 * movement_factor
                lat_offset = math.sin(phase / 2) * (0.11 if device.device_kind == DeviceKind.VEHICLE else 0.02)
                lon_offset = math.cos(phase / 2) * (0.16 if device.device_kind == DeviceKind.VEHICLE else 0.03)
                battery = max(6.0, battery_seed - step * 0.55 + 6 * math.sin(phase / 4)) if "Electric" in device.asset_type or "EV" in device.asset_type else None
                fuel = max(5.0, fuel_seed - step * 0.45 + 4 * math.sin(phase / 5)) if fuel_seed is not None else None
                engine_temp = 66 + 22 * movement_factor + rng.uniform(-2, 2)
                motor_temp = engine_temp - 3 if battery is not None else None
                vibration = 2.6 + movement_factor * 2.4 + rng.uniform(-0.3, 0.4)
                tire_pressure = 35 + rng.uniform(-1.0, 0.8) if device.device_kind == DeviceKind.VEHICLE else None
                signal = -84 - (device_index % 3) * 5 - rng.uniform(0, 10)
                charge_rate = 0.0 if battery is None or speed > 0 else 34.0 + rng.uniform(-4, 4)

                if device.name == "ALH-311" and step > steps - 10:
                    engine_temp += 12
                    vibration += 2.1
                if device.name == "PCC-41" and step > steps - 12 and battery is not None:
                    battery = max(8.0, battery - 18)
                if device.name == "GF-Plant-9" and step > steps - 8:
                    signal = -121 + rng.uniform(-2, 1)

                odometer += speed * 0.5
                runtime += 0.5

                records.append(
                    TelemetryIn(
                        device_id=device.id,
                        recorded_at=ts,
                        speed_kph=round(speed, 1),
                        battery_pct=None if battery is None else round(battery, 1),
                        fuel_pct=None if fuel is None else round(fuel, 1),
                        engine_temp_c=round(engine_temp, 1),
                        ambient_temp_c=round(ambient, 1),
                        motor_temp_c=None if motor_temp is None else round(motor_temp, 1),
                        engine_rpm=round(820 + speed * 42, 1),
                        vibration_mm_s=round(vibration, 1),
                        tire_pressure_psi=None if tire_pressure is None else round(tire_pressure, 1),
                        voltage_v=round(398 + rng.uniform(-8, 8), 1) if battery is not None else round(24 + rng.uniform(-1.5, 1.5), 1),
                        current_a=round(28 + speed * 0.9, 1),
                        charge_rate_kw=round(charge_rate, 1) if battery is not None else None,
                        latitude=round(device.latitude + lat_offset, 5),
                        longitude=round(device.longitude + lon_offset, 5),
                        odometer_km=round(odometer, 1),
                        runtime_hours=round(runtime, 1),
                        signal_strength_dbm=round(signal, 1),
                        source=DataSource.SEED,
                    )
                )

        await self.telemetry.ingest_batch(records)

        offline_result = await self.session.execute(select(Device).where(Device.name == "PCC-Hub-1"))
        offline_device = offline_result.scalar_one()
        offline_device.last_seen_at = now - timedelta(minutes=48)
        await self.telemetry.sync_offline_devices(reference_time=now)

    async def simulate(self, payload: DemoSimulationRequest) -> dict[str, int]:
        result = await self.session.execute(select(Device).order_by(Device.name))
        devices = list(result.scalars().all())
        rng = random.Random(84)
        total_records = 0
        alert_count = 0
        for iteration in range(payload.iterations):
            records: list[TelemetryIn] = []
            current_time = datetime.now(UTC) + timedelta(seconds=iteration * payload.interval_seconds)
            for index, device in enumerate(devices):
                delta = 1 + abs(math.sin((iteration + index) / 2))
                speed = 10 + delta * (42 if device.device_kind == DeviceKind.VEHICLE else 12)
                if device.status == DeviceStatus.OFFLINE:
                    speed = 0
                battery = max(6.0, 72 - iteration * 0.8 - index * 1.5) if "Electric" in device.asset_type or "EV" in device.asset_type else None
                fuel = max(7.0, 64 - iteration * 0.6 - index * 1.2) if battery is None and device.device_kind == DeviceKind.VEHICLE else None
                engine_temp = 68 + delta * 12 + rng.uniform(-1, 2)
                vibration = 2.8 + delta + rng.uniform(-0.2, 0.5)
                records.append(
                    TelemetryIn(
                        device_id=device.id,
                        recorded_at=current_time,
                        speed_kph=round(speed, 1),
                        battery_pct=None if battery is None else round(battery, 1),
                        fuel_pct=None if fuel is None else round(fuel, 1),
                        engine_temp_c=round(engine_temp, 1),
                        ambient_temp_c=round(11 + math.sin(iteration / 4) * 4, 1),
                        motor_temp_c=None if battery is None else round(engine_temp - 4, 1),
                        engine_rpm=round(850 + speed * 36, 1),
                        vibration_mm_s=round(vibration, 1),
                        tire_pressure_psi=round(35 + rng.uniform(-0.7, 0.7), 1) if device.device_kind == DeviceKind.VEHICLE else None,
                        voltage_v=round(402 + rng.uniform(-6, 6), 1) if battery is not None else round(24 + rng.uniform(-1, 1), 1),
                        current_a=round(20 + speed * 0.8, 1),
                        charge_rate_kw=0.0 if battery is None else 18.0,
                        latitude=round(device.latitude + math.sin(iteration / 5 + index) * 0.01, 5),
                        longitude=round(device.longitude + math.cos(iteration / 5 + index) * 0.012, 5),
                        odometer_km=round(device.odometer_km + speed * 0.02, 1),
                        runtime_hours=round(device.runtime_hours + 0.03, 2),
                        signal_strength_dbm=round(-88 - rng.uniform(0, 14), 1),
                        source=DataSource.SIMULATOR,
                    )
                )

            if payload.via == DemoTransport.MQTT:
                await publish_to_mqtt(records)
                total_records += len(records)
            else:
                result = await self.telemetry.ingest_batch(records)
                total_records += result.ingested
                alert_count += result.alerts_triggered
                await self.session.commit()
            if payload.interval_seconds:
                await asyncio.sleep(payload.interval_seconds)
        return {"records": total_records, "alerts": alert_count}


async def publish_to_mqtt(records: list[TelemetryIn]) -> None:
    settings = get_settings()
    url = urlparse(settings.mqtt_url)
    hostname = url.hostname or "localhost"
    port = url.port or 1883
    async with aiomqtt.Client(hostname=hostname, port=port) as client:
        for record in records:
            await client.publish(settings.mqtt_topic, json.dumps(record.model_dump(mode="json")))


async def publish_to_api(records: list[TelemetryIn], api_base_url: str) -> None:
    async with AsyncClient(base_url=api_base_url, timeout=20.0) as client:
        await client.post("/api/v1/telemetry", json={"records": [record.model_dump(mode="json") for record in records]})

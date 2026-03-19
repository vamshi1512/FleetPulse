from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.schemas import IngestionResult, TelemetryBatchIn, TelemetryPointOut
from app.services.telemetry import TelemetryService
from app.services.presenters import to_telemetry_out


router = APIRouter()


@router.post("", response_model=IngestionResult, status_code=status.HTTP_202_ACCEPTED)
async def ingest_telemetry(payload: TelemetryBatchIn, session: AsyncSession = Depends(get_session)) -> IngestionResult:
    result = await TelemetryService(session).ingest_batch(payload.records)
    await session.commit()
    return result


@router.get("/{device_id}", response_model=list[TelemetryPointOut])
async def get_device_telemetry(
    device_id: str,
    hours: int = Query(default=24, ge=1, le=168),
    session: AsyncSession = Depends(get_session),
) -> list[TelemetryPointOut]:
    telemetry = await TelemetryService(session).recent_telemetry(device_id, hours=hours)
    return [to_telemetry_out(point) for point in telemetry]

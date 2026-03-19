from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.domain import AlertSeverity, AlertStatus, TimeRangeKey
from app.schemas import AlertOut, AnalyticsResponse, DashboardOverview, EventOut
from app.services.analytics import AnalyticsService


router = APIRouter()


@router.get("/overview", response_model=DashboardOverview)
async def overview(
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_24_HOURS, alias="range"),
    fleet_id: str | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
) -> DashboardOverview:
    return await AnalyticsService(session).dashboard_overview(range_key=range_key, fleet_id=fleet_id)


@router.get("/analytics", response_model=AnalyticsResponse)
async def analytics(
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_7_DAYS, alias="range"),
    fleet_id: str | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
) -> AnalyticsResponse:
    return await AnalyticsService(session).analytics_summary(range_key=range_key, fleet_id=fleet_id)


@router.get("/alerts", response_model=list[AlertOut])
async def alerts(
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_7_DAYS, alias="range"),
    fleet_id: str | None = Query(default=None),
    device_id: str | None = Query(default=None),
    severity: AlertSeverity | None = Query(default=None),
    status_filter: AlertStatus | None = Query(default=None, alias="status"),
    session: AsyncSession = Depends(get_session),
) -> list[AlertOut]:
    return await AnalyticsService(session).list_alerts(
        fleet_id=fleet_id,
        device_id=device_id,
        severity=severity,
        status=status_filter,
        range_key=range_key,
    )


@router.get("/events", response_model=list[EventOut])
async def events(
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_7_DAYS, alias="range"),
    device_id: str | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
) -> list[EventOut]:
    return await AnalyticsService(session).list_events(device_id=device_id, range_key=range_key)


@router.get("/reports/export", response_class=PlainTextResponse)
async def export_report(
    range_key: TimeRangeKey = Query(default=TimeRangeKey.LAST_7_DAYS, alias="range"),
    fleet_id: str | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
) -> PlainTextResponse:
    csv = await AnalyticsService(session).export_csv(range_key=range_key, fleet_id=fleet_id)
    filename = f"fleetpulse-report-{datetime.now(UTC).date().isoformat()}.csv"
    return PlainTextResponse(
        content=csv,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        media_type="text/csv",
    )

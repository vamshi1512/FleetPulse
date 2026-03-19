from datetime import UTC, datetime

from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas import HealthResponse


router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        app=settings.app_name,
        version="0.1.0",
        generated_at=datetime.now(UTC),
        database_mode="sqlite" if settings.database_url.startswith("sqlite") else "postgresql",
        demo_mode=settings.demo_mode,
    )

from fastapi import APIRouter

from app.api.routes import dashboard, demo, devices, fleets, system, telemetry


api_router = APIRouter()
api_router.include_router(system.router, tags=["system"])
api_router.include_router(fleets.router, prefix="/fleets", tags=["fleets"])
api_router.include_router(devices.router, prefix="/devices", tags=["devices"])
api_router.include_router(telemetry.router, prefix="/telemetry", tags=["telemetry"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(demo.router, prefix="/demo", tags=["demo"])

"""
routers/health.py — Liveness probe for the evaluation service.
"""

from datetime import datetime, timezone

from fastapi import APIRouter
from pydantic import BaseModel


router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    service: str
    environment: str


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """
    GET /api/v1/health

    Returns the current service status and timestamp.
    No authentication required.
    """
    import os

    return HealthResponse(
        status="ok",
        timestamp=datetime.now(timezone.utc).isoformat(),
        service="playwright-ai-evaluation",
        environment=os.getenv("ENVIRONMENT", "development"),
    )

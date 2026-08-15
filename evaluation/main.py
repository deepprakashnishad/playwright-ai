"""
main.py — FastAPI application entry point for the Evaluation Service.

Responsibilities:
- RAGAS-based LLM/RAG evaluation
- Future: DeepEval, custom evaluators

Sails communicates with this service over HTTP.
This service does NOT contain test orchestration logic — that belongs in Sails.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import health


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Application lifespan — startup and shutdown hooks."""
    print("[evaluation] Service starting up...")
    yield
    print("[evaluation] Service shutting down...")


app = FastAPI(
    title="Playwright AI — Evaluation Service",
    description=(
        "Provides LLM and RAG evaluation capabilities using RAGAS "
        "and future evaluation providers."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────
# Allow requests from the Sails backend only.
# In production, restrict to the Sails service origin.
import os

allowed_origins = os.getenv(
    "CORS_ALLOWED_ORIGINS", "http://localhost:1337"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(health.router, prefix="/api/v1", tags=["health"])

# Future routers will be added here as evaluation features are implemented:
# app.include_router(evaluate.router, prefix="/api/v1", tags=["evaluate"])

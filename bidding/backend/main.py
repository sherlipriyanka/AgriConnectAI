"""Standalone ASGI entrypoint combining FastAPI and Socket.IO."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_db
from .router import router as bidding_router
from .sockets import sio


def create_fastapi_app(*, initialize_db: bool = True) -> FastAPI:
    """Build the FastAPI application with the bidding router mounted."""

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if initialize_db:
            init_db()
        yield

    fastapi = FastAPI(
        title="AgriConnectAI Live Bidding API",
        version="0.1.0",
        lifespan=lifespan,
    )

    allow_origins = ["*"] if settings.cors_origins == "*" else settings.cors_origins
    fastapi.add_middleware(
        CORSMiddleware,
        allow_origins=allow_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @fastapi.get("/health")
    def root_health() -> dict[str, str]:
        return {"status": "ok", "service": "agriconnect-bidding"}

    fastapi.include_router(bidding_router)
    return fastapi


fastapi_app = create_fastapi_app()
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)

"""Configuration settings for the Live Bidding backend."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BIDDING_ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SQLITE_PATH = BIDDING_ROOT_DIR / "bidding_demo.db"


def _parse_cors_origins(raw_value: str | None) -> list[str] | str:
    if not raw_value:
        return [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
    stripped = raw_value.strip()
    if stripped == "*":
        return "*"
    return [origin.strip() for origin in stripped.split(",") if origin.strip()]


@dataclass(frozen=True)
class BiddingSettings:
    """Environment-driven settings for standalone demo and shared integration."""

    database_url: str = field(
        default_factory=lambda: (
            os.getenv("BIDDING_DATABASE_URL")
            or os.getenv("DATABASE_URL")
            or f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"
        )
    )
    cors_origins: list[str] | str = field(
        default_factory=lambda: _parse_cors_origins(os.getenv("BIDDING_CORS_ORIGINS"))
    )
    api_prefix: str = "/api/bidding"


settings = BiddingSettings()

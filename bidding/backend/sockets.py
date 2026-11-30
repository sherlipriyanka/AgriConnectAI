"""Socket.IO AsyncServer and post-commit real-time event emitters."""

from __future__ import annotations

from typing import Any

import socketio

from .config import settings
from .schemas import AcceptBidResponse, BidPlacedResponse, ListingSummaryResponse

LOBBY_ROOM = "bidding_lobby"


def listing_room(listing_id: int) -> str:
    """Return the Socket.IO room name for a specific crop listing."""
    return f"listing_{listing_id}"


sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.cors_origins,
)


def _extract_listing_id(data: Any) -> int | None:
    raw_id = data.get("listing_id") if isinstance(data, dict) else data
    if isinstance(raw_id, bool):
        return None
    try:
        parsed = int(raw_id)
    except (TypeError, ValueError):
        return None
    return parsed if parsed > 0 else None


@sio.event
async def connect(sid: str, _environ: dict[str, Any], _auth: Any = None) -> None:
    """Join connected clients to the live bidding lobby room."""
    await sio.enter_room(sid, LOBBY_ROOM)


@sio.event
async def disconnect(_sid: str) -> None:
    """Handle Socket.IO client disconnect."""


@sio.event
async def join_listing(sid: str, data: Any) -> dict[str, Any]:
    """Subscribe a client to a specific listing room."""
    listing_id = _extract_listing_id(data)
    if listing_id is None:
        return {"ok": False, "error": "Invalid listing_id."}
    room = listing_room(listing_id)
    await sio.enter_room(sid, room)
    return {"ok": True, "listing_id": listing_id, "room": room}


@sio.event
async def leave_listing(sid: str, data: Any) -> dict[str, Any]:
    """Unsubscribe a client from a specific listing room."""
    listing_id = _extract_listing_id(data)
    if listing_id is None:
        return {"ok": False, "error": "Invalid listing_id."}
    room = listing_room(listing_id)
    await sio.leave_room(sid, room)
    return {"ok": True, "listing_id": listing_id, "room": room}


async def emit_listing_created(listing: ListingSummaryResponse) -> None:
    """Broadcast newly created crop listing after DB commit."""
    await sio.emit(
        "listing_created",
        {"listing": listing.model_dump(mode="json")},
        room=LOBBY_ROOM,
    )


async def emit_bid_placed(bid_placed: BidPlacedResponse) -> None:
    """Broadcast committed bid and updated highest bid metadata."""
    await sio.emit(
        "bid_placed",
        bid_placed.model_dump(mode="json"),
        room=LOBBY_ROOM,
    )


async def emit_listing_closed(accepted: AcceptBidResponse) -> None:
    """Broadcast listing closure and winning bid details after DB commit."""
    await sio.emit(
        "listing_closed",
        accepted.model_dump(mode="json"),
        room=LOBBY_ROOM,
    )

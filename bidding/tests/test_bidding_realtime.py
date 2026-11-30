"""Socket.IO real-time event and post-commit emission tests for Live Bidding."""

from __future__ import annotations

import asyncio
import socket
from typing import Any

import httpx
import pytest
import socketio
import uvicorn
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from bidding.backend import repository, sockets
from bidding.backend.models import CropListing


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def test_events_emitted_only_after_successful_commit(
    client: TestClient,
    test_db: tuple[Engine, sessionmaker[Session]],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify Socket.IO emits see committed DB rows and never fire on failed writes."""
    _engine, testing_session_local = test_db
    captured_events: list[tuple[str, dict[str, Any], str | None]] = []

    async def spy_emit(
        event: str,
        data: dict[str, Any],
        room: str | None = None,
        **_kwargs: Any,
    ) -> None:
        # Confirm row is already committed and visible from an independent DB session.
        with testing_session_local() as verify_session:
            if event == "listing_created":
                listing_id = data["listing"]["id"]
                assert verify_session.get(CropListing, listing_id) is not None
            elif event == "bid_placed":
                listing_id = data["listing"]["id"]
                row = verify_session.get(CropListing, listing_id)
                assert row is not None
                assert len(row.bids) >= 1
            elif event == "listing_closed":
                listing_id = data["listing"]["id"]
                row = verify_session.get(CropListing, listing_id)
                assert row is not None
                assert row.status == "closed"

        captured_events.append((event, data, room))

    monkeypatch.setattr(sockets.sio, "emit", spy_emit)

    # 1. Invalid listing must not emit.
    bad_listing = client.post(
        "/api/bidding/listings",
        json={"crop_name": "Wheat", "quantity": -1, "unit": "kg", "starting_price": 100},
    )
    assert bad_listing.status_code == 422
    assert captured_events == []

    # 2. Valid listing emits listing_created after commit.
    created_res = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Soybeans",
            "quantity": 300,
            "unit": "kg",
            "starting_price": 400.0,
            "farmer_name": "Farmer Dev",
        },
    )
    assert created_res.status_code == 201
    listing_id = created_res.json()["id"]
    assert [e[0] for e in captured_events] == ["listing_created"]

    # 3. Rejected bid below starting price must not emit.
    bad_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer A", "amount": 350.0},
    )
    assert bad_bid.status_code == 400
    assert len(captured_events) == 1

    # 4. Valid bid emits bid_placed after commit.
    good_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer A", "amount": 420.0},
    )
    assert good_bid.status_code == 201
    assert [e[0] for e in captured_events] == ["listing_created", "bid_placed"]

    # 5. Simulated DB error during commit must not emit.
    def fail_place_bid(*_args: Any, **_kwargs: Any) -> Any:
        raise RuntimeError("Simulated DB commit failure")

    monkeypatch.setattr(repository, "place_bid", fail_place_bid)
    with pytest.raises(RuntimeError, match="Simulated DB commit failure"):
        client.post(
            f"/api/bidding/listings/{listing_id}/bids",
            json={"buyer_name": "Buyer B", "amount": 450.0},
        )
    assert len(captured_events) == 2

    # 6. Accept bid emits listing_closed after commit.
    accept_res = client.post(
        f"/api/bidding/listings/{listing_id}/accept",
        json={"farmer_name": "Farmer Dev"},
    )
    assert accept_res.status_code == 200
    assert [e[0] for e in captured_events] == [
        "listing_created",
        "bid_placed",
        "listing_closed",
    ]


@pytest.mark.asyncio
async def test_socketio_realtime_end_to_end(fastapi_test_app: FastAPI) -> None:
    """Connect a real Socket.IO client and verify live listing, bid, and close broadcasts."""
    port = _find_free_port()
    combined_app = socketio.ASGIApp(sockets.sio, other_asgi_app=fastapi_test_app)
    config = uvicorn.Config(
        combined_app,
        host="127.0.0.1",
        port=port,
        log_level="warning",
    )
    server = uvicorn.Server(config)
    server_task = asyncio.create_task(server.serve())

    base_url = f"http://127.0.0.1:{port}"
    received: dict[str, list[dict[str, Any]]] = {
        "listing_created": [],
        "bid_placed": [],
        "listing_closed": [],
    }
    created_evt = asyncio.Event()
    bid_evt = asyncio.Event()
    closed_evt = asyncio.Event()

    sio_client = socketio.AsyncClient()

    @sio_client.on("listing_created")
    async def on_listing_created(payload: dict[str, Any]) -> None:
        received["listing_created"].append(payload)
        created_evt.set()

    @sio_client.on("bid_placed")
    async def on_bid_placed(payload: dict[str, Any]) -> None:
        received["bid_placed"].append(payload)
        bid_evt.set()

    @sio_client.on("listing_closed")
    async def on_listing_closed(payload: dict[str, Any]) -> None:
        received["listing_closed"].append(payload)
        closed_evt.set()

    try:
        startup_deadline = asyncio.get_running_loop().time() + 5.0
        while not server.started:
            if server_task.done():
                raise RuntimeError("Uvicorn test server exited before starting.")
            if asyncio.get_running_loop().time() >= startup_deadline:
                raise TimeoutError("Uvicorn test server did not start within 5s.")
            await asyncio.sleep(0.05)

        await asyncio.wait_for(
            sio_client.connect(base_url, transports=["websocket", "polling"]),
            timeout=5.0,
        )

        async with httpx.AsyncClient(base_url=base_url, timeout=5.0) as http_client:
            create_res = await http_client.post(
                "/api/bidding/listings",
                json={
                    "crop_name": "Fresh Maize",
                    "quantity": 1000,
                    "unit": "kg",
                    "starting_price": 500.0,
                    "farmer_name": "Farmer Kiran",
                },
            )
            assert create_res.status_code == 201
            listing_id = create_res.json()["id"]

            await asyncio.wait_for(created_evt.wait(), timeout=3.0)
            assert received["listing_created"][0]["listing"]["id"] == listing_id

            join_ack = await sio_client.call(
                "join_listing",
                {"listing_id": listing_id},
                timeout=3,
            )
            assert join_ack == {
                "ok": True,
                "listing_id": listing_id,
                "room": f"listing_{listing_id}",
            }

            bid_res = await http_client.post(
                f"/api/bidding/listings/{listing_id}/bids",
                json={"buyer_name": "Buyer Neha", "amount": 550.0},
            )
            assert bid_res.status_code == 201

            await asyncio.wait_for(bid_evt.wait(), timeout=3.0)
            assert len(received["bid_placed"]) == 1
            assert received["bid_placed"][0]["bid"]["amount"] == 550.0
            assert received["bid_placed"][0]["listing"]["highest_bid"] == 550.0

            accept_res = await http_client.post(
                f"/api/bidding/listings/{listing_id}/accept",
                json={"farmer_name": "Farmer Kiran"},
            )
            assert accept_res.status_code == 200

            await asyncio.wait_for(closed_evt.wait(), timeout=3.0)
            assert received["listing_closed"][0]["listing"]["status"] == "closed"
            assert received["listing_closed"][0]["accepted_bid"]["amount"] == 550.0

            leave_ack = await sio_client.call(
                "leave_listing",
                {"listing_id": listing_id},
                timeout=3,
            )
            assert leave_ack["ok"] is True
    finally:
        if sio_client.connected:
            await asyncio.wait_for(sio_client.disconnect(), timeout=5.0)
        server.should_exit = True
        await asyncio.wait_for(server_task, timeout=5.0)

        # Engine.IO schedules detached _send_ping tasks that sleep for ping_interval (25s);
        # cancel and await them before pytest-asyncio tears down the event loop.
        current_task = asyncio.current_task()
        ping_tasks = [
            task
            for task in asyncio.all_tasks()
            if task is not current_task
            and not task.done()
            and "_send_ping" in getattr(task.get_coro(), "__qualname__", "")
        ]
        for task in ping_tasks:
            task.cancel()
        if ping_tasks:
            await asyncio.gather(*ping_tasks, return_exceptions=True)

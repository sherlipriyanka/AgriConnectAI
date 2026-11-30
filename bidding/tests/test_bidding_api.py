"""REST API and business rule validation tests for Live Bidding."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_endpoints(client: TestClient) -> None:
    root_res = client.get("/health")
    assert root_res.status_code == 200
    assert root_res.json()["status"] == "ok"

    bidding_res = client.get("/api/bidding/health")
    assert bidding_res.status_code == 200
    assert bidding_res.json() == {"status": "ok", "module": "bidding"}


def test_create_listing_and_list_filters(client: TestClient) -> None:
    create_res = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Basmati Rice",
            "quantity": 500,
            "unit": "kg",
            "starting_price": 1200.5,
            "farmer_name": "Farmer Asha",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["crop_name"] == "Basmati Rice"
    assert created["quantity"] == 500
    assert created["unit"] == "kg"
    assert created["starting_price"] == 1200.5
    assert created["farmer_name"] == "Farmer Asha"
    assert created["status"] == "open"
    assert created["highest_bid"] is None
    assert created["bid_count"] == 0

    all_res = client.get("/api/bidding/listings")
    assert all_res.status_code == 200
    assert len(all_res.json()) == 1

    open_res = client.get("/api/bidding/listings", params={"status": "open"})
    assert open_res.status_code == 200
    assert len(open_res.json()) == 1

    closed_res = client.get("/api/bidding/listings", params={"status": "closed"})
    assert closed_res.status_code == 200
    assert closed_res.json() == []


def test_create_listing_validation_errors(client: TestClient) -> None:
    bad_payloads = [
        {"crop_name": "   ", "quantity": 10, "unit": "kg", "starting_price": 100},
        {"crop_name": "Wheat", "quantity": 0, "unit": "kg", "starting_price": 100},
        {"crop_name": "Wheat", "quantity": 10, "unit": " ", "starting_price": 100},
        {"crop_name": "Wheat", "quantity": 10, "unit": "kg", "starting_price": -5},
    ]
    for payload in bad_payloads:
        res = client.post("/api/bidding/listings", json=payload)
        assert res.status_code == 422


def test_bid_validation_and_history_ordering(client: TestClient) -> None:
    listing_id = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Organic Tomatoes",
            "quantity": 100,
            "unit": "kg",
            "starting_price": 250.0,
            "farmer_name": "Farmer Ravi",
        },
    ).json()["id"]

    # Opening bid below starting price is rejected.
    low_first = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer One", "amount": 249.99},
    )
    assert low_first.status_code == 400
    assert "starting price" in low_first.json()["detail"].lower()

    # Opening bid equal to starting price succeeds.
    first_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer One", "amount": 250.0},
    )
    assert first_bid.status_code == 201
    assert first_bid.json()["listing"]["highest_bid"] == 250.0
    assert first_bid.json()["listing"]["highest_bidder"] == "Buyer One"
    assert first_bid.json()["listing"]["bid_count"] == 1

    # Equal or lower subsequent bid is rejected.
    equal_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer Two", "amount": 250.0},
    )
    assert equal_bid.status_code == 400
    assert "greater than the current highest bid" in equal_bid.json()["detail"].lower()

    # Higher bid succeeds.
    second_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer Two", "amount": 275.5},
    )
    assert second_bid.status_code == 201
    assert second_bid.json()["listing"]["highest_bid"] == 275.5
    assert second_bid.json()["listing"]["highest_bidder"] == "Buyer Two"
    assert second_bid.json()["listing"]["bid_count"] == 2

    # Bid history is persisted and ordered highest first.
    detail_res = client.get(f"/api/bidding/listings/{listing_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert [b["amount"] for b in detail["bids"]] == [275.5, 250.0]
    assert [b["buyer_name"] for b in detail["bids"]] == ["Buyer Two", "Buyer One"]


def test_farmer_accepts_highest_bid_closes_listing_and_blocks_future_bids(
    client: TestClient,
) -> None:
    listing_id = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Alphonso Mangoes",
            "quantity": 50,
            "unit": "dozen",
            "starting_price": 800.0,
            "farmer_name": "Farmer Meera",
        },
    ).json()["id"]

    # Cannot accept when no bids exist.
    no_bids_res = client.post(
        f"/api/bidding/listings/{listing_id}/accept",
        json={"farmer_name": "Farmer Meera"},
    )
    assert no_bids_res.status_code == 400

    client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer Alpha", "amount": 850.0},
    )
    winning_bid_id = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer Beta", "amount": 920.0},
    ).json()["bid"]["id"]

    # Non-owner farmer cannot accept.
    wrong_farmer = client.post(
        f"/api/bidding/listings/{listing_id}/accept",
        json={"farmer_name": "Other Farmer"},
    )
    assert wrong_farmer.status_code == 403

    # Owner farmer accepts highest bid (bid_id omitted).
    accept_res = client.post(
        f"/api/bidding/listings/{listing_id}/accept",
        json={"farmer_name": "Farmer Meera"},
    )
    assert accept_res.status_code == 200
    accepted_payload = accept_res.json()
    assert accepted_payload["accepted_bid"]["id"] == winning_bid_id
    assert accepted_payload["accepted_bid"]["amount"] == 920.0
    assert accepted_payload["listing"]["status"] == "closed"
    assert accepted_payload["listing"]["winning_bid_id"] == winning_bid_id
    assert accepted_payload["listing"]["accepted_price"] == 920.0
    assert accepted_payload["listing"]["closed_at"] is not None

    # Further bids on closed listing are rejected with 409.
    post_close_bid = client.post(
        f"/api/bidding/listings/{listing_id}/bids",
        json={"buyer_name": "Buyer Gamma", "amount": 1000.0},
    )
    assert post_close_bid.status_code == 409
    assert "closed" in post_close_bid.json()["detail"].lower()

    # Re-accepting an already closed listing is rejected with 409.
    re_accept = client.post(
        f"/api/bidding/listings/{listing_id}/accept",
        json={"farmer_name": "Farmer Meera"},
    )
    assert re_accept.status_code == 409


def test_farmer_can_accept_specific_bid_id_and_rejects_foreign_bid(
    client: TestClient,
) -> None:
    listing_a = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Red Onions",
            "quantity": 200,
            "unit": "kg",
            "starting_price": 300.0,
            "farmer_name": "Farmer Kabir",
        },
    ).json()["id"]
    listing_b = client.post(
        "/api/bidding/listings",
        json={
            "crop_name": "Potatoes",
            "quantity": 100,
            "unit": "kg",
            "starting_price": 150.0,
            "farmer_name": "Farmer Kabir",
        },
    ).json()["id"]

    bid_a1 = client.post(
        f"/api/bidding/listings/{listing_a}/bids",
        json={"buyer_name": "Buyer 1", "amount": 320.0},
    ).json()["bid"]["id"]
    client.post(
        f"/api/bidding/listings/{listing_a}/bids",
        json={"buyer_name": "Buyer 2", "amount": 360.0},
    )
    bid_b1 = client.post(
        f"/api/bidding/listings/{listing_b}/bids",
        json={"buyer_name": "Buyer 3", "amount": 160.0},
    ).json()["bid"]["id"]

    # Reject bid belonging to another listing.
    cross_accept = client.post(
        f"/api/bidding/listings/{listing_a}/accept",
        json={"farmer_name": "Farmer Kabir", "bid_id": bid_b1},
    )
    assert cross_accept.status_code == 404

    # Farmer can explicitly accept bid_a1.
    accept_specific = client.post(
        f"/api/bidding/listings/{listing_a}/accept",
        json={"farmer_name": "Farmer Kabir", "bid_id": bid_a1},
    )
    assert accept_specific.status_code == 200
    assert accept_specific.json()["accepted_bid"]["id"] == bid_a1
    assert accept_specific.json()["listing"]["accepted_price"] == 320.0


def test_missing_listing_returns_404(client: TestClient) -> None:
    assert client.get("/api/bidding/listings/9999").status_code == 404
    assert (
        client.post(
            "/api/bidding/listings/9999/bids",
            json={"buyer_name": "Buyer", "amount": 100},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/bidding/listings/9999/accept",
            json={"farmer_name": "Farmer"},
        ).status_code
        == 404
    )

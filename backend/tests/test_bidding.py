"""Tests for competitive bidding: bid placement, competition ranking, revisions, cancellations, and audit logging."""


def setup_farmer_and_crop(client, email="farmer_bid@test.com", phone="9911000001"):
    """Helper to register a farmer and create a crop listing."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Arjun",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "farmer",
            "state": "Karnataka",
            "district": "Belagavi",
        },
    )
    farmer_token = res.get_json()["access_token"]
    farmer_id = res.get_json()["user"]["id"]

    crop_res = client.post(
        "/api/crops/",
        json={
            "crop_name": "Wheat Sharbati",
            "category": "Cereals",
            "quantity": 100.0,
            "unit": "quintal",
            "quality_grade": "Grade A",
            "expected_price_per_unit": 2800.0,
        },
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    crop_id = crop_res.get_json()["crop"]["id"]
    return farmer_token, farmer_id, crop_id


def setup_buyer(client, email="buyer_bid@test.com", phone="9911000002", name="Buyer Balaji"):
    """Helper to register a buyer and return token and user id."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "buyer",
            "state": "Maharashtra",
            "district": "Pune",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]["id"]


def test_buyer_place_bid_success(client):
    """Test verified buyer can place a bid and crop status transitions to under_bidding."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_bid1@test.com", "9911000011")
    buyer_token, _ = setup_buyer(client, "b_bid1@test.com", "9911000012")

    bid_payload = {
        "crop_id": crop_id,
        "bid_price_per_unit": 2950.0,
        "quantity": 50.0,
        "delivery_requirements": "Pickup from farm gate; jute bags required.",
        "delivery_date": "2026-12-05",
    }

    res = client.post(
        "/api/bids/",
        json=bid_payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 201
    data = res.get_json()
    assert "bid" in data
    bid = data["bid"]
    assert bid["bid_price_per_unit"] == 2950.0
    assert bid["quantity"] == 50.0
    assert bid["total_bid_amount"] == 147500.0
    assert bid["status"] == "pending"
    assert len(bid["history"]) == 1
    assert bid["history"][0]["action"] == "created"

    # Verify crop listing status changed to under_bidding
    crop_res = client.get(f"/api/crops/{crop_id}")
    assert crop_res.get_json()["crop"]["status"] == "under_bidding"


def test_farmer_cannot_bid_on_own_crop(client):
    """Test farmer cannot place a bid on their own listed produce."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_bid2@test.com", "9911000021")

    # Farmer has role="farmer", so route should reject with 403 (buyer only)
    res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3000, "quantity": 10},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res.status_code == 403


def test_bid_quantity_exceeds_crop_inventory(client):
    """Test bid is rejected when requested quantity exceeds available harvest."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_bid3@test.com", "9911000031")
    buyer_token, _ = setup_buyer(client, "b_bid3@test.com", "9911000032")

    # Crop quantity is 100 quintals; buyer requests 150
    res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2900, "quantity": 150.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 400
    assert "cannot exceed available crop inventory" in res.get_json()["message"]


def test_competing_bids_order_book_ranking(client):
    """Test multiple buyers place bids and order book ranks by highest price first."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_bid4@test.com", "9911000041")
    b1_token, _ = setup_buyer(client, "b1_comp@test.com", "9911000042", "Trader Sunil")
    b2_token, _ = setup_buyer(client, "b2_comp@test.com", "9911000043", "Wholesaler Anil")

    # Buyer 1 bids Rs. 2850
    client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2850.0, "quantity": 40.0},
        headers={"Authorization": f"Bearer {b1_token}"},
    )

    # Buyer 2 bids higher at Rs. 3050
    client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3050.0, "quantity": 60.0},
        headers={"Authorization": f"Bearer {b2_token}"},
    )

    # Farmer checks crop bids
    res = client.get(
        f"/api/bids/crop/{crop_id}",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["count"] == 2
    assert data["highest_bid_price"] == 3050.0
    # First bid in list must be highest bid (Buyer 2)
    assert data["bids"][0]["bid_price_per_unit"] == 3050.0
    assert data["bids"][1]["bid_price_per_unit"] == 2850.0


def test_another_farmer_cannot_view_competing_crop_bids(client):
    """Test rival farmer cannot snoop on bids placed on another farmer's crop."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_own@test.com", "9911000051")
    f_rival_token, _, _ = setup_farmer_and_crop(client, "f_rival@test.com", "9911000052")

    res = client.get(
        f"/api/bids/crop/{crop_id}",
        headers={"Authorization": f"Bearer {f_rival_token}"},
    )
    assert res.status_code == 403


def test_buyer_update_bid(client):
    """Test buyer can raise bid price in competitive auction and history logs the event."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_upd@test.com", "9911000061")
    buyer_token, _ = setup_buyer(client, "b_upd@test.com", "9911000062")

    # Initial bid: 2800
    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2800.0, "quantity": 50.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # Raise bid to 3100
    update_res = client.put(
        f"/api/bids/{bid_id}",
        json={"bid_price_per_unit": 3100.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert update_res.status_code == 200
    updated_bid = update_res.get_json()["bid"]
    assert updated_bid["bid_price_per_unit"] == 3100.0
    assert updated_bid["total_bid_amount"] == 155000.0
    # History must have 2 entries (created, updated)
    assert len(updated_bid["history"]) == 2
    actions = [h["action"] for h in updated_bid["history"]]
    assert "created" in actions
    assert "updated" in actions


def test_buyer_cancel_bid(client):
    """Test buyer can cancel a pending bid."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_can@test.com", "9911000071")
    buyer_token, _ = setup_buyer(client, "b_can@test.com", "9911000072")

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2850.0, "quantity": 30.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    del_res = client.delete(
        f"/api/bids/{bid_id}",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert del_res.status_code == 200
    assert del_res.get_json()["bid"]["status"] == "cancelled"


def test_farmer_incoming_bids_endpoint(client):
    """Test farmer can view all incoming bids across all their crop listings."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_inc@test.com", "9911000081")
    b1_token, _ = setup_buyer(client, "b1_inc@test.com", "9911000082")
    b2_token, _ = setup_buyer(client, "b2_inc@test.com", "9911000083")

    # Place 2 bids
    client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2900.0, "quantity": 25.0},
        headers={"Authorization": f"Bearer {b1_token}"},
    )
    client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3000.0, "quantity": 40.0},
        headers={"Authorization": f"Bearer {b2_token}"},
    )

    # Farmer checks all incoming bids
    res = client.get(
        "/api/bids/incoming",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["count"] == 2

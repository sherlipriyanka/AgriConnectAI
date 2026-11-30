"""Tests for Phase 7: Order Confirmation & Trading (Bid Acceptance, Transactions, Receipts, Delivery Tracking)."""


def setup_farmer_and_crop(client, email="farmer_trade@test.com", phone="9922000001", quantity=100.0):
    """Helper to register a farmer and create a crop listing."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Ramesh",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "farmer",
            "state": "Punjab",
            "district": "Ludhiana",
        },
    )
    farmer_token = res.get_json()["access_token"]
    farmer_id = res.get_json()["user"]["id"]

    crop_res = client.post(
        "/api/crops/",
        json={
            "crop_name": "Basmati Paddy 1121",
            "category": "Cereals",
            "quantity": quantity,
            "unit": "quintal",
            "quality_grade": "Grade A",
            "expected_price_per_unit": 3200.0,
        },
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    crop_id = crop_res.get_json()["crop"]["id"]
    return farmer_token, farmer_id, crop_id


def setup_buyer(client, email="buyer_trade@test.com", phone="9922000002", name="Buyer Suresh"):
    """Helper to register a buyer and return token and user id."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "buyer",
            "state": "Delhi",
            "district": "Central Delhi",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]["id"]


def test_farmer_accept_bid_partial_inventory(client):
    """Test farmer accepting a bid creates a transaction, decrements inventory, and updates bid status."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade1@test.com", "9922000011", quantity=100.0)
    buyer_token, buyer_id = setup_buyer(client, "b_trade1@test.com", "9922000012")

    # Place bid for 40 quintals @ 3100
    bid_res = client.post(
        "/api/bids/",
        json={
            "crop_id": crop_id,
            "bid_price_per_unit": 3100.0,
            "quantity": 40.0,
            "delivery_requirements": "Pickup at farm gate within 48h",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert bid_res.status_code == 201
    bid_id = bid_res.get_json()["bid"]["id"]

    # Farmer accepts bid
    accept_res = client.post(
        f"/api/bids/{bid_id}/accept",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert accept_res.status_code == 200
    data = accept_res.get_json()
    assert "transaction" in data
    txn = data["transaction"]
    assert txn["transaction_reference"].startswith("TXN-")
    assert txn["quantity"] == 40.0
    assert txn["unit_price"] == 3100.0
    assert txn["total_amount"] == 124000.0
    assert txn["payment_status"] == "completed"
    assert txn["delivery_status"] == "pending"
    assert txn["status"] == "active"

    # Crop inventory decremented from 100 to 60
    assert data["crop"]["remaining_quantity"] == 60.0
    assert data["crop"]["status"] == "under_bidding"


def test_farmer_accept_full_inventory_closes_listing_and_auto_rejects_competing(client):
    """Test accepting entire crop quantity sets crop to 'sold' and rejects competing bids."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade2@test.com", "9922000021", quantity=50.0)
    buyer1_token, _ = setup_buyer(client, "b_trade2a@test.com", "9922000022", name="Buyer One")
    buyer2_token, _ = setup_buyer(client, "b_trade2b@test.com", "9922000023", name="Buyer Two")

    # Buyer 1 bids full 50 quintals @ 3300
    bid1_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3300.0, "quantity": 50.0},
        headers={"Authorization": f"Bearer {buyer1_token}"},
    )
    bid1_id = bid1_res.get_json()["bid"]["id"]

    # Buyer 2 bids 20 quintals @ 3250
    bid2_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3250.0, "quantity": 20.0},
        headers={"Authorization": f"Bearer {buyer2_token}"},
    )
    bid2_id = bid2_res.get_json()["bid"]["id"]

    # Farmer accepts Buyer 1's bid (full inventory)
    accept_res = client.post(
        f"/api/bids/{bid1_id}/accept",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert accept_res.status_code == 200
    assert accept_res.get_json()["crop"]["remaining_quantity"] == 0.0
    assert accept_res.get_json()["crop"]["status"] == "sold"

    # Check that Buyer 2's bid was automatically rejected
    b2_check = client.get(
        "/api/bids/my-bids",
        headers={"Authorization": f"Bearer {buyer2_token}"},
    )
    assert b2_check.status_code == 200
    b2_bids = b2_check.get_json()["bids"]
    assert len(b2_bids) == 1
    assert b2_bids[0]["id"] == bid2_id
    assert b2_bids[0]["status"] == "rejected"


def test_non_owner_cannot_accept_bid(client):
    """Test that only the farmer who listed the crop can accept a bid."""
    _, _, crop_id = setup_farmer_and_crop(client, "f_trade3a@test.com", "9922000031")
    other_farmer_token, _, _ = setup_farmer_and_crop(client, "f_trade3b@test.com", "9922000032")
    buyer_token, _ = setup_buyer(client, "b_trade3@test.com", "9922000033")

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3000.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # Other farmer attempts to accept
    res = client.post(
        f"/api/bids/{bid_id}/accept",
        headers={"Authorization": f"Bearer {other_farmer_token}"},
    )
    assert res.status_code == 403
    assert "own crop listings" in res.get_json()["message"]


def test_cannot_accept_already_accepted_bid(client):
    """Test that an accepted bid cannot be accepted again."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade4@test.com", "9922000041", quantity=100.0)
    buyer_token, _ = setup_buyer(client, "b_trade4@test.com", "9922000042")

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3000.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # First accept succeeds
    res1 = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    assert res1.status_code == 200

    # Second accept fails
    res2 = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    assert res2.status_code == 400
    assert "already 'accepted'" in res2.get_json()["message"]


def test_farmer_reject_bid_success(client):
    """Test farmer rejecting a bid and restoring crop status if no pending bids remain."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade5@test.com", "9922000051")
    buyer_token, _ = setup_buyer(client, "b_trade5@test.com", "9922000052")

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2500.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # Reject with custom reason
    reject_res = client.post(
        f"/api/bids/{bid_id}/reject",
        json={"reason": "Offer too low, expected minimum 3000"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert reject_res.status_code == 200
    assert reject_res.get_json()["bid"]["status"] == "rejected"

    # Crop should revert from 'under_bidding' to 'available'
    crop_check = client.get(f"/api/crops/{crop_id}")
    assert crop_check.get_json()["crop"]["status"] == "available"


def test_transactions_list_and_receipt_detail(client):
    """Test GET /api/transactions/ and GET /api/transactions/<id> with role-based access."""
    farmer_token, farmer_id, crop_id = setup_farmer_and_crop(client, "f_trade6@test.com", "9922000061")
    buyer_token, buyer_id = setup_buyer(client, "b_trade6@test.com", "9922000062")
    unrelated_buyer_token, _ = setup_buyer(client, "b_trade6_other@test.com", "9922000063")

    # Place and accept bid
    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3200.0, "quantity": 25.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]
    accept_res = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    txn_id = accept_res.get_json()["transaction"]["id"]

    # Farmer lists transactions (sales)
    f_txns = client.get("/api/transactions/", headers={"Authorization": f"Bearer {farmer_token}"})
    assert f_txns.status_code == 200
    assert f_txns.get_json()["count"] == 1
    assert f_txns.get_json()["transactions"][0]["id"] == txn_id

    # Buyer lists transactions (purchases)
    b_txns = client.get("/api/transactions/", headers={"Authorization": f"Bearer {buyer_token}"})
    assert b_txns.status_code == 200
    assert b_txns.get_json()["count"] == 1
    assert b_txns.get_json()["transactions"][0]["id"] == txn_id

    # Buyer gets digital receipt details
    detail_res = client.get(f"/api/transactions/{txn_id}", headers={"Authorization": f"Bearer {buyer_token}"})
    assert detail_res.status_code == 200
    detail = detail_res.get_json()["transaction"]
    assert "farmer" in detail
    assert "buyer" in detail
    assert detail["farmer"]["id"] == farmer_id
    assert detail["buyer"]["id"] == buyer_id

    # Unrelated user cannot view receipt (403 Forbidden)
    forbidden_res = client.get(
        f"/api/transactions/{txn_id}",
        headers={"Authorization": f"Bearer {unrelated_buyer_token}"},
    )
    assert forbidden_res.status_code == 403


def test_update_delivery_status(client):
    """Test PATCH /api/transactions/<id>/delivery updates shipment lifecycle."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade7@test.com", "9922000071")
    buyer_token, _ = setup_buyer(client, "b_trade7@test.com", "9922000072")

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3200.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]
    accept_res = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    txn_id = accept_res.get_json()["transaction"]["id"]

    # Update to 'in_transit'
    res1 = client.patch(
        f"/api/transactions/{txn_id}/delivery",
        json={"delivery_status": "in_transit"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res1.status_code == 200
    assert res1.get_json()["transaction"]["delivery_status"] == "in_transit"
    assert res1.get_json()["transaction"]["status"] == "active"

    # Update to 'delivered' -> marks overall status as 'completed'
    res2 = client.patch(
        f"/api/transactions/{txn_id}/delivery",
        json={"delivery_status": "delivered"},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res2.status_code == 200
    assert res2.get_json()["transaction"]["delivery_status"] == "delivered"
    assert res2.get_json()["transaction"]["status"] == "completed"

    # Invalid status returns 400
    res3 = client.patch(
        f"/api/transactions/{txn_id}/delivery",
        json={"delivery_status": "lost_in_space"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res3.status_code == 400
    assert "Invalid delivery status" in res3.get_json()["message"]


def test_cannot_accept_bid_exceeding_remaining_inventory(client):
    """Test accepting a bid whose quantity exceeds remaining inventory fails with 400."""
    farmer_token, _, crop_id = setup_farmer_and_crop(client, "f_trade8@test.com", "9922000081", quantity=30.0)
    buyer1_token, _ = setup_buyer(client, "b_trade8a@test.com", "9922000082")
    buyer2_token, _ = setup_buyer(client, "b_trade8b@test.com", "9922000083")

    # Buyer 1 places bid for 20 quintals
    bid1_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3100.0, "quantity": 20.0},
        headers={"Authorization": f"Bearer {buyer1_token}"},
    )
    bid1_id = bid1_res.get_json()["bid"]["id"]

    # Buyer 2 places bid for 25 quintals (total was 30)
    bid2_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 3150.0, "quantity": 25.0},
        headers={"Authorization": f"Bearer {buyer2_token}"},
    )
    bid2_id = bid2_res.get_json()["bid"]["id"]

    # Accept bid 1 -> remaining quantity becomes 10
    accept1 = client.post(f"/api/bids/{bid1_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    assert accept1.status_code == 200
    assert accept1.get_json()["crop"]["remaining_quantity"] == 10.0

    # Attempting to accept bid 2 (which needs 25) should fail with 400
    accept2 = client.post(f"/api/bids/{bid2_id}/accept", headers={"Authorization": f"Bearer {farmer_token}"})
    assert accept2.status_code == 400
    assert "exceeds remaining available crop inventory" in accept2.get_json()["message"]


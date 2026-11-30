"""Tests for Phase 8: Farmer Rewards & Loyalty Gamification + Buyer Prepaid Digital Wallet."""


def register_farmer(client, email="farmer_rw@test.com", phone="9933000001"):
    """Helper to register a farmer and return auth token and user dict."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Balwinder",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "farmer",
            "state": "Punjab",
            "district": "Sangrur",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]


def register_buyer(client, email="buyer_rw@test.com", phone="9933000002"):
    """Helper to register a buyer and return auth token and user dict."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Buyer Anand",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "buyer",
            "state": "Haryana",
            "district": "Gurugram",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]


# ============================================================================
# FARMER REWARDS & GAMIFICATION TESTS
# ============================================================================


def test_farmer_registration_earns_50_points(client):
    """Test farmer automatically receives 50 reward points upon registration."""
    token, user = register_farmer(client, "f_points1@test.com", "9933000011")

    res = client.get("/api/rewards/", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    account = res.get_json()["reward_account"]

    assert account["total_points"] == 50
    assert account["current_points"] == 50
    assert account["redeemed_points"] == 0
    assert account["tier"] == "Bronze"
    assert account["tier_progress"]["next_tier"] == "Silver"
    assert account["tier_progress"]["points_remaining"] == 150

    history = account["history"]
    assert len(history) == 1
    assert history[0]["event_type"] == "registration"
    assert history[0]["points"] == 50


def test_farmer_listing_crop_earns_20_points(client):
    """Test farmer earns 20 points when listing produce in marketplace."""
    token, user = register_farmer(client, "f_points2@test.com", "9933000012")

    # List crop
    crop_res = client.post(
        "/api/crops/",
        json={
            "crop_name": "Fresh Sweet Corn",
            "category": "Cereals",
            "quantity": 80.0,
            "unit": "quintal",
            "expected_price_per_unit": 1800.0,
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert crop_res.status_code == 201

    # Check rewards (50 initial + 20 listing = 70)
    res = client.get("/api/rewards/my-rewards", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    account = res.get_json()["reward_account"]
    assert account["total_points"] == 70
    assert account["current_points"] == 70
    assert len(account["history"]) == 2
    assert account["history"][0]["event_type"] == "crop_listing"


def test_farmer_completing_trade_earns_100_points(client):
    """Test farmer earns 100 points when accepting a winning bid."""
    f_token, f_user = register_farmer(client, "f_points3@test.com", "9933000013")
    b_token, _ = register_buyer(client, "b_points3@test.com", "9933000014")

    # List crop (50 + 20 = 70 points)
    crop_res = client.post(
        "/api/crops/",
        json={"crop_name": "Mustard Seeds", "category": "Oilseeds", "quantity": 40.0, "expected_price_per_unit": 5200.0},
        headers={"Authorization": f"Bearer {f_token}"},
    )
    crop_id = crop_res.get_json()["crop"]["id"]

    # Buyer bids
    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 5300.0, "quantity": 20.0},
        headers={"Authorization": f"Bearer {b_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # Farmer accepts bid (+100 points -> total 170)
    accept_res = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {f_token}"})
    assert accept_res.status_code == 200

    # Verify rewards
    res = client.get("/api/rewards/", headers={"Authorization": f"Bearer {f_token}"})
    account = res.get_json()["reward_account"]
    assert account["total_points"] == 170
    assert account["current_points"] == 170
    assert len(account["history"]) == 3
    assert account["history"][0]["event_type"] == "trade_completed"
    assert account["history"][0]["points"] == 100


def test_farmer_tier_elevation_silver_and_gold(client):
    """Test farmer progresses from Bronze -> Silver (200+) -> Gold (500+)."""
    token, user = register_farmer(client, "f_points4@test.com", "9933000015")
    farmer_id = user["id"]

    from app.services.reward_service import award_farmer_points

    # Award points to cross 200 (Silver threshold)
    award_farmer_points(farmer_id, 160, "bonus", "Special regional bonus")
    res1 = client.get("/api/rewards/", headers={"Authorization": f"Bearer {token}"})
    assert res1.get_json()["reward_account"]["tier"] == "Silver"
    assert res1.get_json()["reward_account"]["tier_progress"]["next_tier"] == "Gold"

    # Award points to cross 500 (Gold threshold)
    award_farmer_points(farmer_id, 320, "bonus", "Top seller festival award")
    res2 = client.get("/api/rewards/", headers={"Authorization": f"Bearer {token}"})
    assert res2.get_json()["reward_account"]["tier"] == "Gold"
    assert res2.get_json()["reward_account"]["tier_progress"]["next_tier"] == "Max Tier Reached"


def test_farmer_redeem_points_success(client):
    """Test farmer redeeming points for discount vouchers and balance deduction."""
    token, user = register_farmer(client, "f_points5@test.com", "9933000016")
    farmer_id = user["id"]

    from app.services.reward_service import award_farmer_points

    # Boost points to 250
    award_farmer_points(farmer_id, 200, "bonus", "High yield reward")

    # Redeem 100 points
    redeem_res = client.post(
        "/api/rewards/redeem",
        json={"points": 100, "category": "fertilizer_discount"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert redeem_res.status_code == 200
    data = redeem_res.get_json()
    assert data["voucher"]["voucher_code"].startswith("AGRI-")
    assert data["voucher"]["estimated_value_inr"] == 200.0  # 100 pts * 2
    assert data["remaining_points"] == 150
    assert data["total_redeemed"] == 100

    # Account verify
    account = client.get("/api/rewards/", headers={"Authorization": f"Bearer {token}"}).get_json()["reward_account"]
    assert account["current_points"] == 150
    assert account["total_points"] == 250  # Lifetime earned unchanged
    assert account["redeemed_points"] == 100


def test_farmer_redeem_points_validation_and_insufficient_points(client):
    """Test redemption errors for invalid inputs and insufficient points."""
    token, _ = register_farmer(client, "f_points6@test.com", "9933000017")

    # Minimum redemption is 50 points (farmer starts with 50)
    res1 = client.post(
        "/api/rewards/redeem",
        json={"points": 20},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 400
    assert "Minimum redemption threshold is 50 points" in res1.get_json()["message"]

    # Trying to redeem more points than available
    res2 = client.post(
        "/api/rewards/redeem",
        json={"points": 200},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 400
    assert "Insufficient points" in res2.get_json()["message"]


def test_buyer_cannot_access_farmer_rewards(client):
    """Test buyer role cannot access farmer rewards endpoints (403 Forbidden)."""
    b_token, _ = register_buyer(client, "b_points_denied@test.com", "9933000018")

    res = client.get("/api/rewards/", headers={"Authorization": f"Bearer {b_token}"})
    assert res.status_code == 403


# ============================================================================
# BUYER PREPAID DIGITAL WALLET TESTS
# ============================================================================


def test_buyer_wallet_initial_balance_zero(client):
    """Test buyer has 0.0 initial balance and active wallet status."""
    token, _ = register_buyer(client, "b_wal1@test.com", "9933000021")

    res = client.get("/api/wallet/", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    wallet = res.get_json()["wallet"]
    assert wallet["balance"] == 0.0
    assert wallet["currency"] == "INR"
    assert wallet["status"] == "active"


def test_buyer_wallet_deposit_funds_and_ledger(client):
    """Test buyer depositing advance funds and checking ledger statement."""
    token, _ = register_buyer(client, "b_wal2@test.com", "9933000022")

    # Deposit 1: Rs. 25,000 via UPI
    dep1 = client.post(
        "/api/wallet/deposit",
        json={"amount": 25000.0, "payment_method": "UPI"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert dep1.status_code == 200
    assert dep1.get_json()["wallet"]["balance"] == 25000.0
    assert dep1.get_json()["transaction"]["transaction_type"] == "credit"

    # Deposit 2: Rs. 15,000 via NetBanking
    dep2 = client.post(
        "/api/wallet/deposit",
        json={"amount": 15000.0, "payment_method": "NetBanking"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert dep2.status_code == 200
    assert dep2.get_json()["wallet"]["balance"] == 40000.0

    # Query wallet transactions statement
    txns_res = client.get("/api/wallet/transactions", headers={"Authorization": f"Bearer {token}"})
    assert txns_res.status_code == 200
    statement = txns_res.get_json()
    assert statement["current_balance"] == 40000.0
    assert statement["count"] == 2
    assert statement["transactions"][0]["amount"] == 15000.0
    assert statement["transactions"][1]["amount"] == 25000.0


def test_buyer_wallet_deposit_validation(client):
    """Test deposit validation on invalid or negative amounts."""
    token, _ = register_buyer(client, "b_wal3@test.com", "9933000023")

    # Negative amount
    res1 = client.post(
        "/api/wallet/deposit",
        json={"amount": -500.0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 400

    # String amount
    res2 = client.post(
        "/api/wallet/deposit",
        json={"amount": "invalid_number"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 400


def test_buyer_wallet_pay_for_trade_success(client):
    """Test buyer paying for a trade transaction using wallet funds."""
    f_token, _ = register_farmer(client, "f_wal_trade@test.com", "9933000031")
    b_token, b_user = register_buyer(client, "b_wal_trade@test.com", "9933000032")

    # Farmer lists crop: 20 quintals @ 2000
    crop_res = client.post(
        "/api/crops/",
        json={"crop_name": "Soybean", "category": "Oilseeds", "quantity": 20.0, "expected_price_per_unit": 2000.0},
        headers={"Authorization": f"Bearer {f_token}"},
    )
    crop_id = crop_res.get_json()["crop"]["id"]

    # Buyer places bid: 10 quintals @ 2000 = Rs. 20,000
    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 2000.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {b_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]

    # Farmer accepts bid
    accept_res = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {f_token}"})
    txn_id = accept_res.get_json()["transaction"]["id"]

    # Buyer deposits Rs. 35,000 into wallet
    client.post(
        "/api/wallet/deposit",
        json={"amount": 35000.0},
        headers={"Authorization": f"Bearer {b_token}"},
    )

    # Set transaction payment status to pending for settlement test
    from app.extensions import db
    from app.models.transaction import Transaction
    txn_obj = db.session.get(Transaction, txn_id)
    txn_obj.payment_status = "pending"
    db.session.commit()

    # Buyer pays using wallet
    pay_res = client.post(
        "/api/wallet/pay",
        json={"transaction_id": txn_id},
        headers={"Authorization": f"Bearer {b_token}"},
    )
    assert pay_res.status_code == 200
    assert pay_res.get_json()["payment_status"] == "completed"
    assert pay_res.get_json()["remaining_wallet_balance"] == 15000.0  # 35,000 - 20,000


def test_buyer_wallet_pay_insufficient_balance(client):
    """Test paying with insufficient wallet funds returns 400 Bad Request."""
    f_token, _ = register_farmer(client, "f_wal_fail@test.com", "9933000041")
    b_token, _ = register_buyer(client, "b_wal_fail@test.com", "9933000042")

    crop_res = client.post(
        "/api/crops/",
        json={"crop_name": "Gram Dal", "category": "Pulses", "quantity": 10.0, "expected_price_per_unit": 5000.0},
        headers={"Authorization": f"Bearer {f_token}"},
    )
    crop_id = crop_res.get_json()["crop"]["id"]

    bid_res = client.post(
        "/api/bids/",
        json={"crop_id": crop_id, "bid_price_per_unit": 5000.0, "quantity": 10.0},
        headers={"Authorization": f"Bearer {b_token}"},
    )
    bid_id = bid_res.get_json()["bid"]["id"]
    accept_res = client.post(f"/api/bids/{bid_id}/accept", headers={"Authorization": f"Bearer {f_token}"})
    txn_id = accept_res.get_json()["transaction"]["id"]

    # Set payment status to pending
    from app.extensions import db
    from app.models.transaction import Transaction
    txn_obj = db.session.get(Transaction, txn_id)
    txn_obj.payment_status = "pending"
    db.session.commit()

    # Buyer only deposits Rs. 2,000 (Trade needs Rs. 50,000)
    client.post("/api/wallet/deposit", json={"amount": 2000.0}, headers={"Authorization": f"Bearer {b_token}"})

    pay_res = client.post(
        "/api/wallet/pay",
        json={"transaction_id": txn_id},
        headers={"Authorization": f"Bearer {b_token}"},
    )
    assert pay_res.status_code == 400
    assert "Insufficient wallet balance" in pay_res.get_json()["message"]


def test_farmer_cannot_access_buyer_wallet(client):
    """Test farmer role cannot access buyer wallet endpoints (403 Forbidden)."""
    f_token, _ = register_farmer(client, "f_wal_denied@test.com", "9933000051")

    res = client.get("/api/wallet/", headers={"Authorization": f"Bearer {f_token}"})
    assert res.status_code == 403

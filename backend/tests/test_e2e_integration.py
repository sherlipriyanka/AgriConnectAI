"""Comprehensive End-to-End Integration Test for AgriConnect AI.

Simulates the entire multi-user lifecycle across all modules:
1. User registration & JWT auth (Farmer & Buyer)
2. Profile setup & public trading cards
3. Gamification: Farmer welcome reward points (+50 pts)
4. Buyer digital wallet initialization & advance deposit
5. Crop harvest listing (+20 reward points)
6. AI pricing advice & APMC mandi rate comparison
7. Competitive bidding & order book ranking
8. Bid acceptance, inventory deduction & deal closure (+100 reward points)
9. Trade settlement via prepaid wallet debit
10. Farmer points redemption for partner voucher
11. Delivery fulfillment lifecycle tracking
12. Multilingual voice synthesis translation
"""


def test_complete_platform_end_to_end_journey(client):
    """Execute complete end-to-end user workflow across all 10 platform modules."""

    # -------------------------------------------------------------------------
    # 1. Farmer Registration & Profile
    # -------------------------------------------------------------------------
    farmer_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Sardar Jaspal Singh",
            "email": "jaspal_e2e@test.com",
            "phone": "9955112233",
            "password": "Password@123",
            "role": "farmer",
            "state": "Punjab",
            "district": "Ludhiana",
            "farm_size_acres": 25.0,
            "primary_crops": "Wheat, Basmati Rice",
            "farming_experience_years": 18,
            "upi_id": "jaspal@upi",
        },
    )
    assert farmer_reg.status_code == 201
    farmer_token = farmer_reg.get_json()["access_token"]
    farmer_id = farmer_reg.get_json()["user"]["id"]
    assert farmer_reg.get_json()["user"]["profile"]["farm_size_acres"] == 25.0

    # Verify Farmer automatically received 50 reward points (Bronze Tier)
    f_rewards_init = client.get("/api/rewards/", headers={"Authorization": f"Bearer {farmer_token}"})
    assert f_rewards_init.status_code == 200
    assert f_rewards_init.get_json()["reward_account"]["current_points"] == 50
    assert f_rewards_init.get_json()["reward_account"]["tier"] == "Bronze"

    # -------------------------------------------------------------------------
    # 2. Buyer Registration & Wallet
    # -------------------------------------------------------------------------
    buyer_reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Shri Ram Agro Traders",
            "email": "ram_buyer_e2e@test.com",
            "phone": "9955445566",
            "password": "Password@123",
            "role": "buyer",
            "state": "Delhi",
            "district": "North Delhi",
            "business_name": "Shri Ram Agro Foods Pvt Ltd",
            "business_type": "processor",
            "gst_number": "07AAAAA0000A1Z5",
        },
    )
    assert buyer_reg.status_code == 201
    buyer_token = buyer_reg.get_json()["access_token"]
    buyer_id = buyer_reg.get_json()["user"]["id"]

    # Verify Buyer Wallet initialized with 0.0 balance
    b_wallet_init = client.get("/api/wallet/", headers={"Authorization": f"Bearer {buyer_token}"})
    assert b_wallet_init.status_code == 200
    assert b_wallet_init.get_json()["wallet"]["balance"] == 0.0

    # Buyer deposits Rs. 2,00,000 into prepaid wallet via NetBanking
    deposit_res = client.post(
        "/api/wallet/deposit",
        json={"amount": 200000.0, "payment_method": "NetBanking"},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert deposit_res.status_code == 200
    assert deposit_res.get_json()["wallet"]["balance"] == 200000.0

    # -------------------------------------------------------------------------
    # 3. Farmer Lists Crop Harvest
    # -------------------------------------------------------------------------
    crop_res = client.post(
        "/api/crops/",
        json={
            "crop_name": "Sharbati Golden Wheat",
            "category": "Cereals",
            "quantity": 80.0,
            "unit": "quintal",
            "quality_grade": "Grade A",
            "expected_price_per_unit": 3200.0,
            "description": "Organic harvested golden wheat, sun-dried, moisture under 10%.",
        },
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert crop_res.status_code == 201
    crop_id = crop_res.get_json()["crop"]["id"]

    # Verify Farmer earned +20 reward points (Total: 70 points)
    f_rewards_after_crop = client.get("/api/rewards/", headers={"Authorization": f"Bearer {farmer_token}"})
    assert f_rewards_after_crop.get_json()["reward_account"]["current_points"] == 70

    # -------------------------------------------------------------------------
    # 4. Market Intelligence & AI Pricing Consultation
    # -------------------------------------------------------------------------
    # Compare listing price against APMC Mandi rates
    mandi_comp = client.post(
        "/api/market/compare",
        json={"crop_name": "Wheat", "listing_price": 3200.0, "state": "Punjab"},
    )
    assert mandi_comp.status_code == 200
    assert mandi_comp.get_json()["price_spread"]["status"] == "premium"

    # Consult AI Pricing Advisor
    ai_pricing = client.post(
        "/api/ai/pricing-advice",
        json={"crop_name": "Sharbati Wheat", "quantity": 80.0, "quality_grade": "Grade A", "state": "Punjab"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert ai_pricing.status_code == 200
    assert ai_pricing.get_json()["pricing_guidance"]["fair_market_target_price"] > 0

    # -------------------------------------------------------------------------
    # 5. Buyer Bidding & Order Book Depth
    # -------------------------------------------------------------------------
    # Buyer places bid for 50 quintals @ Rs. 3,300 (Total: Rs. 1,65,000)
    bid_res = client.post(
        "/api/bids/",
        json={
            "crop_id": crop_id,
            "bid_price_per_unit": 3300.0,
            "quantity": 50.0,
            "delivery_requirements": "Direct farm pickup via transport truck within 72h",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert bid_res.status_code == 201
    bid_id = bid_res.get_json()["bid"]["id"]
    assert bid_res.get_json()["bid"]["total_bid_amount"] == 165000.0

    # Crop status transitioned to under_bidding
    crop_check = client.get(f"/api/crops/{crop_id}")
    assert crop_check.get_json()["crop"]["status"] == "under_bidding"

    # -------------------------------------------------------------------------
    # 6. Deal Closure (Bid Acceptance & Inventory Deduction)
    # -------------------------------------------------------------------------
    # Farmer accepts the bid with payment_status="pending" for wallet checkout
    accept_res = client.post(
        f"/api/bids/{bid_id}/accept",
        json={"payment_status": "pending"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert accept_res.status_code == 200
    txn_data = accept_res.get_json()["transaction"]
    txn_id = txn_data["id"]
    assert txn_data["transaction_reference"].startswith("TXN-")
    assert txn_data["total_amount"] == 165000.0

    # Crop inventory decremented from 80.0 to 30.0 quintals
    assert accept_res.get_json()["crop"]["remaining_quantity"] == 30.0

    # Farmer earned +100 reward points for deal closure (Total: 170 points)
    f_rewards_after_trade = client.get("/api/rewards/", headers={"Authorization": f"Bearer {farmer_token}"})
    assert f_rewards_after_trade.get_json()["reward_account"]["current_points"] == 170

    # -------------------------------------------------------------------------
    # 7. Trade Settlement via Buyer Prepaid Digital Wallet
    # -------------------------------------------------------------------------
    # Buyer pays Rs. 1,65,000 from prepaid wallet
    pay_res = client.post(
        "/api/wallet/pay",
        json={"transaction_id": txn_id},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert pay_res.status_code == 200
    assert pay_res.get_json()["payment_status"] == "completed"
    # 2,00,000 - 1,65,000 = 35,000 remaining balance
    assert pay_res.get_json()["remaining_wallet_balance"] == 35000.0

    # -------------------------------------------------------------------------
    # 8. Farmer Redeems Reward Points
    # -------------------------------------------------------------------------
    redeem_res = client.post(
        "/api/rewards/redeem",
        json={"points": 100, "category": "fertilizer_discount"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert redeem_res.status_code == 200
    assert redeem_res.get_json()["voucher"]["voucher_code"].startswith("AGRI-")
    assert redeem_res.get_json()["remaining_points"] == 70

    # -------------------------------------------------------------------------
    # 9. Shipment & Delivery Fulfillment
    # -------------------------------------------------------------------------
    # Farmer ships order -> in_transit
    ship_res = client.patch(
        f"/api/transactions/{txn_id}/delivery",
        json={"delivery_status": "in_transit"},
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert ship_res.status_code == 200
    assert ship_res.get_json()["transaction"]["delivery_status"] == "in_transit"

    # Buyer confirms receipt -> delivered
    deliver_res = client.patch(
        f"/api/transactions/{txn_id}/delivery",
        json={"delivery_status": "delivered"},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert deliver_res.status_code == 200
    assert deliver_res.get_json()["transaction"]["delivery_status"] == "delivered"
    assert deliver_res.get_json()["transaction"]["status"] == "completed"

    # -------------------------------------------------------------------------
    # 10. Multilingual Voice Advisory
    # -------------------------------------------------------------------------
    voice_res = client.post(
        "/api/market/voice-translate",
        json={"text": "Your crop trade has been confirmed successfully.", "target_language": "pa"},
    )
    assert voice_res.status_code == 200
    assert voice_res.get_json()["target_language"]["code"] == "pa"
    assert voice_res.get_json()["voice_tts_config"]["language_code"] == "pa-IN"

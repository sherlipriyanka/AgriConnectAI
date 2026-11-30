"""Tests for Phase 9: AI Agricultural Assistant (Chat, Smart Pricing, and Crop Health Diagnostics)."""


def get_authenticated_farmer(client, email="farmer_ai@test.com", phone="9944000001"):
    """Helper to register a farmer and return auth token."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Kuldeep",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "farmer",
            "state": "Madhya Pradesh",
            "district": "Sehore",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]["id"]


def get_authenticated_buyer(client, email="buyer_ai@test.com", phone="9944000002"):
    """Helper to register a buyer and return auth token."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Buyer Dinesh",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": "buyer",
            "state": "Maharashtra",
            "district": "Nagpur",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]["id"]


def test_ai_chat_general_advisory_creates_session(client):
    """Test farmer asks a general agricultural question, initializing a persistent chat session."""
    token, _ = get_authenticated_farmer(client, "f_ai1@test.com", "9944000011")

    res = client.post(
        "/api/ai/chat",
        json={"message": "What is the recommended fertilizer schedule for wheat crop?"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert "session_id" in data
    assert "message" in data
    assert "DAP" in data["message"] or "Urea" in data["message"] or "Nutrient" in data["message"]
    assert data["source"] in ("Gemini-3.8-Flash", "Agronomic-Heuristic-Engine")


def test_ai_chat_multi_turn_conversation_and_transcript(client):
    """Test multi-turn dialogue within the same session and retrieval of full transcript."""
    token, _ = get_authenticated_farmer(client, "f_ai2@test.com", "9944000012")

    # Turn 1
    res1 = client.post(
        "/api/ai/chat",
        json={"message": "When is the best time to sell my stored grain?"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 200
    session_id = res1.get_json()["session_id"]

    # Turn 2 (continue session)
    res2 = client.post(
        "/api/ai/chat",
        json={
            "session_id": session_id,
            "message": "What irrigation precautions should I take during dry season?",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 200
    assert res2.get_json()["session_id"] == session_id

    # Retrieve full transcript
    transcript_res = client.get(
        f"/api/ai/sessions/{session_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert transcript_res.status_code == 200
    session_data = transcript_res.get_json()["session"]
    assert session_data["id"] == session_id
    assert session_data["message_count"] == 4  # 2 user messages + 2 assistant messages
    assert len(session_data["messages"]) == 4
    assert session_data["messages"][0]["sender"] == "user"
    assert session_data["messages"][1]["sender"] == "assistant"


def test_ai_chat_validation_empty_message(client):
    """Test submitting empty message returns 400 Bad Request."""
    token, _ = get_authenticated_farmer(client, "f_ai3@test.com", "9944000013")

    res = client.post(
        "/api/ai/chat",
        json={"message": "   "},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 400
    assert "cannot be empty" in res.get_json()["message"]


def test_ai_crop_pricing_advice(client):
    """Test smart pricing guidance and revenue projection for crop produce."""
    token, _ = get_authenticated_farmer(client, "f_ai4@test.com", "9944000014")

    res = client.post(
        "/api/ai/pricing-advice",
        json={
            "crop_name": "Sharbati Wheat",
            "quantity": 100.0,
            "quality_grade": "Grade A",
            "state": "Madhya Pradesh",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["crop_name"] == "Sharbati Wheat"
    assert data["quantity"] == 100.0

    pricing = data["pricing_guidance"]
    assert pricing["recommended_min_price_per_unit"] > 0
    assert pricing["fair_market_target_price"] >= pricing["recommended_min_price_per_unit"]
    assert pricing["peak_potential_price"] > pricing["fair_market_target_price"]

    rev = data["revenue_projections"]
    assert rev["target_revenue_inr"] == round(pricing["fair_market_target_price"] * 100.0, 2)
    assert data["market_intelligence"]["recommendation"] in ("HOLD & STORE", "SELL ON PEAK BID")


def test_ai_crop_pricing_advice_validation(client):
    """Test pricing validation for missing crop name or invalid quantity."""
    token, _ = get_authenticated_farmer(client, "f_ai5@test.com", "9944000015")

    # Missing crop_name
    res1 = client.post(
        "/api/ai/pricing-advice",
        json={"quantity": 50.0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 400

    # Negative quantity
    res2 = client.post(
        "/api/ai/pricing-advice",
        json={"crop_name": "Paddy", "quantity": -10.0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 400


def test_ai_crop_health_diagnostics_onion_purple_blotch(client):
    """Test plant pathology diagnostics identifies Purple Blotch in Red Onion."""
    token, _ = get_authenticated_farmer(client, "f_ai6@test.com", "9944000016")

    res = client.post(
        "/api/ai/crop-health",
        json={
            "crop_name": "Red Onion",
            "symptoms": "Leaves have small sunken purple spots with yellow halo and drying tips.",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert "Purple Blotch" in data["diagnosis"]["disease_or_pest"]
    assert "Mancozeb" in data["treatment_protocol"]["chemical_control"] or "Tebuconazole" in data["treatment_protocol"]["chemical_control"]
    assert "Neem" in data["treatment_protocol"]["biological_and_organic"] or "Trichoderma" in data["treatment_protocol"]["biological_and_organic"]


def test_ai_crop_health_diagnostics_paddy_blast(client):
    """Test plant pathology diagnostics identifies Blast in Basmati Paddy."""
    token, _ = get_authenticated_farmer(client, "f_ai7@test.com", "9944000017")

    res = client.post(
        "/api/ai/crop-health",
        json={
            "crop_name": "Basmati Paddy",
            "symptoms": "Spindle-shaped brown lesions on leaves and neck rot rot.",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert "Blast" in data["diagnosis"]["disease_or_pest"]
    assert "Tricyclazole" in data["treatment_protocol"]["chemical_control"]


def test_ai_crop_health_validation(client):
    """Test crop health validation on empty symptoms or crop."""
    token, _ = get_authenticated_farmer(client, "f_ai8@test.com", "9944000018")

    res = client.post(
        "/api/ai/crop-health",
        json={"crop_name": "Wheat"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 400
    assert "Both 'crop_name' and 'symptoms'" in res.get_json()["message"]


def test_list_and_delete_chat_sessions(client):
    """Test listing user chat sessions and deleting a session."""
    token, _ = get_authenticated_farmer(client, "f_ai9@test.com", "9944000019")

    # Create session
    chat_res = client.post(
        "/api/ai/chat",
        json={"message": "What are government subsidy schemes for solar water pumps?"},
        headers={"Authorization": f"Bearer {token}"},
    )
    session_id = chat_res.get_json()["session_id"]

    # List sessions
    list_res = client.get("/api/ai/sessions", headers={"Authorization": f"Bearer {token}"})
    assert list_res.status_code == 200
    assert list_res.get_json()["count"] >= 1
    assert any(s["id"] == session_id for s in list_res.get_json()["sessions"])

    # Delete session
    del_res = client.delete(f"/api/ai/sessions/{session_id}", headers={"Authorization": f"Bearer {token}"})
    assert del_res.status_code == 200

    # Query deleted session -> 404
    get_res = client.get(f"/api/ai/sessions/{session_id}", headers={"Authorization": f"Bearer {token}"})
    assert get_res.status_code == 404


def test_cross_user_session_access_forbidden(client):
    """Test user cannot access or spy on another user's AI advisory sessions."""
    user1_token, _ = get_authenticated_farmer(client, "f_ai10a@test.com", "9944000021")
    user2_token, _ = get_authenticated_buyer(client, "b_ai10b@test.com", "9944000022")

    # User 1 creates session
    chat_res = client.post(
        "/api/ai/chat",
        json={"message": "Organic pest control for tomato leaf curl virus"},
        headers={"Authorization": f"Bearer {user1_token}"},
    )
    session_id = chat_res.get_json()["session_id"]

    # User 2 tries to access User 1's session -> 403 Forbidden
    res = client.get(f"/api/ai/sessions/{session_id}", headers={"Authorization": f"Bearer {user2_token}"})
    assert res.status_code == 403
    assert "cannot access this chat session" in res.get_json()["message"]

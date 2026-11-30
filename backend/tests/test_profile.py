"""Tests for farmer and buyer profile management, validation, and public visibility."""


def test_farmer_profile_auto_created_and_retrieved(client):
    """Test farmer profile is automatically initialized and retrievable via GET /api/profile/farmer."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Siddaramaiah",
            "email": "siddu@farmer.com",
            "phone": "9845000001",
            "password": "Password@123",
            "role": "farmer",
            "state": "Karnataka",
            "district": "Mysuru",
        },
    )
    token = reg.get_json()["access_token"]

    res = client.get(
        "/api/profile/farmer",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["user"]["role"] == "farmer"
    assert data["user"]["email"] == "siddu@farmer.com"
    assert "profile" in data["user"]
    assert data["user"]["profile"]["is_verified"] is False


def test_buyer_profile_auto_created_and_retrieved(client):
    """Test buyer profile is automatically initialized and retrievable via GET /api/profile/buyer."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Pooja Traders",
            "email": "pooja@buyer.com",
            "phone": "9845000002",
            "password": "Password@123",
            "role": "buyer",
            "business_name": "Pooja Agro Traders",
            "business_type": "wholesaler",
        },
    )
    token = reg.get_json()["access_token"]

    res = client.get(
        "/api/profile/buyer",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["user"]["role"] == "buyer"
    assert data["user"]["profile"]["business_name"] == "Pooja Agro Traders"
    assert data["user"]["profile"]["business_type"] == "wholesaler"


def test_cross_role_profile_access_forbidden(client):
    """Test that a buyer cannot access farmer profile and vice versa (403 Forbidden)."""
    # Register farmer
    f_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Basava",
            "email": "basava@farmer.com",
            "phone": "9845000003",
            "password": "Password@123",
            "role": "farmer",
        },
    )
    farmer_token = f_res.get_json()["access_token"]

    # Register buyer
    b_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Buyer Anand",
            "email": "anand@buyer.com",
            "phone": "9845000004",
            "password": "Password@123",
            "role": "buyer",
        },
    )
    buyer_token = b_res.get_json()["access_token"]

    # Buyer attempting to view/modify farmer profile
    res1 = client.get(
        "/api/profile/farmer",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res1.status_code == 403

    # Farmer attempting to view/modify buyer profile
    res2 = client.get(
        "/api/profile/buyer",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res2.status_code == 403


def test_update_farmer_profile_success(client):
    """Test updating farm details, primary crops, and location."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Naveen Gowda",
            "email": "naveen@farmer.com",
            "phone": "9845000005",
            "password": "Password@123",
            "role": "farmer",
        },
    )
    token = reg.get_json()["access_token"]

    update_payload = {
        "full_name": "Naveen Kumar Gowda",
        "state": "Karnataka",
        "district": "Hassan",
        "preferred_language": "kn",
        "farm_size_acres": 7.5,
        "primary_crops": "Coffee, Pepper, Cardamom",
        "farming_experience_years": 12,
        "farming_type": "organic",
        "village": "Belur",
        "upi_id": "naveen@upi",
    }
    update_res = client.put(
        "/api/profile/farmer",
        json=update_payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert update_res.status_code == 200
    user_data = update_res.get_json()["user"]
    assert user_data["full_name"] == "Naveen Kumar Gowda"
    assert user_data["district"] == "Hassan"
    profile = user_data["profile"]
    assert profile["farm_size_acres"] == 7.5
    assert profile["primary_crops"] == "Coffee, Pepper, Cardamom"
    assert profile["farming_type"] == "organic"
    assert profile["upi_id"] == "naveen@upi"


def test_update_farmer_profile_validation_errors(client):
    """Test updating with invalid numerical data triggers 400 Bad Request."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Test",
            "email": "invalidval@farmer.com",
            "phone": "9845000006",
            "password": "Password@123",
            "role": "farmer",
        },
    )
    token = reg.get_json()["access_token"]

    # Negative farm size
    res = client.put(
        "/api/profile/farmer",
        json={"farm_size_acres": -2.0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 400
    assert "cannot be negative" in res.get_json()["message"]


def test_update_buyer_profile_success(client):
    """Test updating buyer business details, GSTIN, and delivery address."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Vikram Seth",
            "email": "vikram@buyer.com",
            "phone": "9845000007",
            "password": "Password@123",
            "role": "buyer",
        },
    )
    token = reg.get_json()["access_token"]

    update_payload = {
        "business_name": "Seth Agro Commodities LLP",
        "business_type": "exporter",
        "gst_number": "27AAACS1234F1Z9",
        "delivery_address": "Plot 42, Vashi APMC Market, Navi Mumbai",
    }
    res = client.put(
        "/api/profile/buyer",
        json=update_payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    profile = res.get_json()["user"]["profile"]
    assert profile["business_name"] == "Seth Agro Commodities LLP"
    assert profile["business_type"] == "exporter"
    assert profile["gst_number"] == "27AAACS1234F1Z9"


def test_get_public_profile(client):
    """Test public trading card returns public details without leaking sensitive fields like upi_id."""
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Manjunath",
            "email": "manju@farmer.com",
            "phone": "9845000008",
            "password": "Password@123",
            "role": "farmer",
            "farm_size_acres": 5.0,
            "primary_crops": "Sugarcane",
            "upi_id": "secret_upi@bank",
        },
    )
    farmer_id = reg.get_json()["user"]["id"]
    token = reg.get_json()["access_token"]

    public_res = client.get(
        f"/api/profile/user/{farmer_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert public_res.status_code == 200
    profile_data = public_res.get_json()["profile"]
    assert profile_data["full_name"] == "Manjunath"
    assert profile_data["farmer_details"]["primary_crops"] == "Sugarcane"
    # Verify sensitive data is NOT leaked in public profile
    assert "upi_id" not in profile_data
    assert "password_hash" not in profile_data

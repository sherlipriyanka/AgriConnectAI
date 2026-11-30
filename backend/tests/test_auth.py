"""Tests for user registration, authentication, JWT tokens, and role-based access control."""

from flask import jsonify
from app.utils.decorators import role_required


def test_register_farmer_success(client):
    """Test successful registration of a farmer."""
    payload = {
        "full_name": "Ramesh Kumar",
        "email": "ramesh@farmer.com",
        "phone": "9876543210",
        "password": "Password@123",
        "role": "farmer",
        "state": "Karnataka",
        "district": "Shivamogga",
        "preferred_language": "kn",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    data = response.get_json()
    assert "access_token" in data
    assert data["user"]["email"] == "ramesh@farmer.com"
    assert data["user"]["role"] == "farmer"
    assert data["user"]["preferred_language"] == "kn"
    assert "password_hash" not in data["user"]


def test_register_buyer_success(client):
    """Test successful registration of a buyer."""
    payload = {
        "full_name": "Anita Sharma",
        "email": "anita@buyer.com",
        "phone": "9876543211",
        "password": "Password@123",
        "role": "buyer",
        "state": "Maharashtra",
        "district": "Pune",
        "preferred_language": "mr",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    data = response.get_json()
    assert "access_token" in data
    assert data["user"]["role"] == "buyer"


def test_register_missing_required_fields(client):
    """Test registration fails with 400 when required fields are missing."""
    # Missing full_name
    response = client.post(
        "/api/auth/register",
        json={"email": "incomplete@test.com", "password": "pass", "phone": "1234567890"},
    )
    assert response.status_code == 400

    # Short password
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test",
            "email": "incomplete@test.com",
            "password": "123",
            "phone": "1234567890",
        },
    )
    assert response.status_code == 400


def test_register_invalid_role(client):
    """Test registration rejects unauthorized role names."""
    payload = {
        "full_name": "Invalid Role User",
        "email": "badrole@test.com",
        "phone": "9876543219",
        "password": "Password@123",
        "role": "superman",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 400
    data = response.get_json()
    assert "Invalid role" in data["message"]


def test_register_duplicate_email(client):
    """Test registration fails with 409 Conflict if email is already taken."""
    payload = {
        "full_name": "Farmer One",
        "email": "duplicate@test.com",
        "phone": "9876543220",
        "password": "Password@123",
        "role": "farmer",
    }
    first_res = client.post("/api/auth/register", json=payload)
    assert first_res.status_code == 201

    # Attempt to register second user with same email
    payload["phone"] = "9876543221"
    second_res = client.post("/api/auth/register", json=payload)
    assert second_res.status_code == 409
    assert "email address already exists" in second_res.get_json()["message"]


def test_register_duplicate_phone(client):
    """Test registration fails with 409 Conflict if phone is already taken."""
    payload = {
        "full_name": "Farmer Alpha",
        "email": "alpha@test.com",
        "phone": "9876543230",
        "password": "Password@123",
        "role": "farmer",
    }
    first_res = client.post("/api/auth/register", json=payload)
    assert first_res.status_code == 201

    # Attempt to register second user with same phone
    payload["email"] = "beta@test.com"
    second_res = client.post("/api/auth/register", json=payload)
    assert second_res.status_code == 409
    assert "phone number already exists" in second_res.get_json()["message"]


def test_login_success_with_email_and_phone(client):
    """Test user can log in using either email or phone number."""
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Suresh Patel",
            "email": "suresh@farmer.com",
            "phone": "9876543240",
            "password": "Password@123",
            "role": "farmer",
        },
    )

    # 1. Login with email
    res1 = client.post(
        "/api/auth/login",
        json={"email": "suresh@farmer.com", "password": "Password@123"},
    )
    assert res1.status_code == 200
    assert "access_token" in res1.get_json()

    # 2. Login with phone
    res2 = client.post(
        "/api/auth/login",
        json={"phone": "9876543240", "password": "Password@123"},
    )
    assert res2.status_code == 200
    assert "access_token" in res2.get_json()


def test_login_invalid_credentials(client):
    """Test login rejects invalid password and non-existent users."""
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Kavita Rao",
            "email": "kavita@farmer.com",
            "phone": "9876543250",
            "password": "Password@123",
            "role": "farmer",
        },
    )

    # Wrong password
    res = client.post(
        "/api/auth/login",
        json={"email": "kavita@farmer.com", "password": "WrongPassword!"},
    )
    assert res.status_code == 401
    assert "Invalid email/phone or password" in res.get_json()["message"]

    # Non-existent email
    res = client.post(
        "/api/auth/login",
        json={"email": "unknown@farmer.com", "password": "Password@123"},
    )
    assert res.status_code == 401


def test_get_current_user_profile(client):
    """Test protected GET /api/auth/me requires valid JWT and returns profile."""
    # 1. Access without token should be 401
    unauth_res = client.get("/api/auth/me")
    assert unauth_res.status_code == 401

    # 2. Register and get token
    reg_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Deepak Gowda",
            "email": "deepak@farmer.com",
            "phone": "9876543260",
            "password": "Password@123",
            "role": "farmer",
            "state": "Karnataka",
            "district": "Mandya",
        },
    )
    token = reg_res.get_json()["access_token"]

    # 3. Access with valid token
    auth_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert auth_res.status_code == 200
    data = auth_res.get_json()
    assert data["user"]["email"] == "deepak@farmer.com"
    assert data["user"]["state"] == "Karnataka"
    assert data["user"]["district"] == "Mandya"


def test_role_required_decorator(app, client):
    """Test @role_required enforces role boundaries."""
    # Add a temporary endpoint protected for 'farmer' only
    @app.get("/test-farmer-only")
    @role_required("farmer")
    def farmer_only():
        return jsonify({"message": "Welcome farmer!"}), 200

    # Register farmer and buyer
    f_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Farmer Joe",
            "email": "joe@farmer.com",
            "phone": "9876543270",
            "password": "Password@123",
            "role": "farmer",
        },
    )
    farmer_token = f_res.get_json()["access_token"]

    b_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Buyer Bob",
            "email": "bob@buyer.com",
            "phone": "9876543271",
            "password": "Password@123",
            "role": "buyer",
        },
    )
    buyer_token = b_res.get_json()["access_token"]

    # Farmer should access successfully (200)
    res_f = client.get(
        "/test-farmer-only",
        headers={"Authorization": f"Bearer {farmer_token}"},
    )
    assert res_f.status_code == 200

    # Buyer should be forbidden (403)
    res_b = client.get(
        "/test-farmer-only",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res_b.status_code == 403
    assert "Access denied" in res_b.get_json()["message"]

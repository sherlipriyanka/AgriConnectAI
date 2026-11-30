"""Tests for crop marketplace: listing creation, search, multi-filter querying, image uploads, and ownership enforcement."""

import io


def get_auth_token(client, role="farmer", email="farmer@test.com", phone="9900112233"):
    """Helper to register and return token for a test user."""
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": f"Test {role.capitalize()}",
            "email": email,
            "phone": phone,
            "password": "Password@123",
            "role": role,
            "state": "Karnataka",
            "district": "Shivamogga",
        },
    )
    return res.get_json()["access_token"], res.get_json()["user"]["id"]


def test_create_crop_listing_success(client):
    """Test farmer can create a valid crop listing."""
    token, _ = get_auth_token(client, "farmer", "farmer_create@test.com", "9900112201")

    payload = {
        "crop_name": "Basmati Rice",
        "category": "Cereals",
        "quantity": 100.0,
        "unit": "quintal",
        "quality_grade": "Grade A",
        "harvest_date": "2026-11-20",
        "expected_price_per_unit": 3800.0,
        "description": "Premium aged long-grain Basmati rice, freshly harvested.",
    }

    res = client.post(
        "/api/crops/",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 201
    data = res.get_json()
    assert "crop" in data
    crop = data["crop"]
    assert crop["crop_name"] == "Basmati Rice"
    assert crop["quantity"] == 100.0
    assert crop["expected_price_per_unit"] == 3800.0
    assert crop["status"] == "available"
    assert crop["district"] == "Shivamogga"


def test_buyer_cannot_create_crop(client):
    """Test buyer is blocked with 403 when attempting to list a crop."""
    buyer_token, _ = get_auth_token(client, "buyer", "buyer_create@test.com", "9900112202")

    payload = {
        "crop_name": "Wheat",
        "quantity": 50,
        "expected_price_per_unit": 2200,
    }
    res = client.post(
        "/api/crops/",
        json=payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 403


def test_create_crop_validation_errors(client):
    """Test validation errors for missing name, non-positive quantity, or non-positive price."""
    token, _ = get_auth_token(client, "farmer", "val_err@test.com", "9900112203")

    # Missing name
    res1 = client.post(
        "/api/crops/",
        json={"quantity": 10, "expected_price_per_unit": 1000},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 400

    # Negative quantity
    res2 = client.post(
        "/api/crops/",
        json={"crop_name": "Potato", "quantity": -5, "expected_price_per_unit": 1000},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 400

    # Zero price
    res3 = client.post(
        "/api/crops/",
        json={"crop_name": "Potato", "quantity": 10, "expected_price_per_unit": 0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res3.status_code == 400


def test_search_and_filter_crops(client):
    """Test browsing crops with search by name, location, quality, and price."""
    token, _ = get_auth_token(client, "farmer", "farmer_filter@test.com", "9900112204")

    # Create 3 distinct crops
    client.post(
        "/api/crops/",
        json={
            "crop_name": "Basmati Rice",
            "category": "Cereals",
            "quantity": 100,
            "expected_price_per_unit": 4000,
            "quality_grade": "Grade A",
            "state": "Punjab",
            "district": "Amritsar",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    client.post(
        "/api/crops/",
        json={
            "crop_name": "Sona Masoori Rice",
            "category": "Cereals",
            "quantity": 50,
            "expected_price_per_unit": 2800,
            "quality_grade": "Grade B",
            "state": "Karnataka",
            "district": "Shivamogga",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    client.post(
        "/api/crops/",
        json={
            "crop_name": "Organic Tomato",
            "category": "Vegetables",
            "quantity": 30,
            "expected_price_per_unit": 1500,
            "quality_grade": "Organic",
            "state": "Maharashtra",
            "district": "Nashik",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    # 1. Search by crop_name "Rice"
    r1 = client.get("/api/crops/?crop_name=Rice")
    assert r1.status_code == 200
    data1 = r1.get_json()
    assert len(data1["crops"]) == 2

    # 2. Filter by state "Karnataka"
    r2 = client.get("/api/crops/?state=Karnataka")
    assert r2.status_code == 200
    data2 = r2.get_json()
    assert len(data2["crops"]) == 1
    assert data2["crops"][0]["crop_name"] == "Sona Masoori Rice"

    # 3. Filter by quality_grade "Organic"
    r3 = client.get("/api/crops/?quality_grade=Organic")
    assert r3.status_code == 200
    data3 = r3.get_json()
    assert len(data3["crops"]) == 1
    assert data3["crops"][0]["crop_name"] == "Organic Tomato"

    # 4. Filter by min_price 3500
    r4 = client.get("/api/crops/?min_price=3500")
    assert r4.status_code == 200
    data4 = r4.get_json()
    assert len(data4["crops"]) == 1
    assert data4["crops"][0]["crop_name"] == "Basmati Rice"


def test_my_listings_endpoint(client):
    """Test farmer can retrieve only their own listings."""
    t1, _ = get_auth_token(client, "farmer", "f1_mine@test.com", "9900112205")
    t2, _ = get_auth_token(client, "farmer", "f2_mine@test.com", "9900112206")

    # Farmer 1 creates 2 crops
    client.post(
        "/api/crops/",
        json={"crop_name": "Cotton", "quantity": 10, "expected_price_per_unit": 6000},
        headers={"Authorization": f"Bearer {t1}"},
    )
    client.post(
        "/api/crops/",
        json={"crop_name": "Sugarcane", "quantity": 100, "expected_price_per_unit": 320},
        headers={"Authorization": f"Bearer {t1}"},
    )

    # Farmer 2 creates 1 crop
    client.post(
        "/api/crops/",
        json={"crop_name": "Onion", "quantity": 25, "expected_price_per_unit": 1800},
        headers={"Authorization": f"Bearer {t2}"},
    )

    # Farmer 1 queries their own listings
    res1 = client.get(
        "/api/crops/my-listings",
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert res1.status_code == 200
    assert len(res1.get_json()["crops"]) == 2

    # Farmer 2 queries their own listings
    res2 = client.get(
        "/api/crops/my-listings",
        headers={"Authorization": f"Bearer {t2}"},
    )
    assert res2.status_code == 200
    assert len(res2.get_json()["crops"]) == 1


def test_update_crop_listing_and_ownership(client):
    """Test farmer can update their own crop and is prevented from updating others."""
    t1, _ = get_auth_token(client, "farmer", "f1_upd@test.com", "9900112207")
    t2, _ = get_auth_token(client, "farmer", "f2_upd@test.com", "9900112208")

    # Farmer 1 creates a crop
    c_res = client.post(
        "/api/crops/",
        json={"crop_name": "Green Gram", "quantity": 15, "expected_price_per_unit": 7000},
        headers={"Authorization": f"Bearer {t1}"},
    )
    crop_id = c_res.get_json()["crop"]["id"]

    # Farmer 2 attempts to edit Farmer 1's crop (should be 403 Forbidden)
    bad_edit = client.put(
        f"/api/crops/{crop_id}",
        json={"quantity": 20},
        headers={"Authorization": f"Bearer {t2}"},
    )
    assert bad_edit.status_code == 403

    # Farmer 1 updates their own crop (should succeed 200)
    good_edit = client.put(
        f"/api/crops/{crop_id}",
        json={"quantity": 22.5, "expected_price_per_unit": 7200.0},
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert good_edit.status_code == 200
    updated_crop = good_edit.get_json()["crop"]
    assert updated_crop["quantity"] == 22.5
    assert updated_crop["expected_price_per_unit"] == 7200.0


def test_delete_crop_listing_and_ownership(client):
    """Test farmer can delete their own crop and is prevented from deleting others."""
    t1, _ = get_auth_token(client, "farmer", "f1_del@test.com", "9900112209")
    t2, _ = get_auth_token(client, "farmer", "f2_del@test.com", "9900112210")

    # Farmer 1 creates a crop
    c_res = client.post(
        "/api/crops/",
        json={"crop_name": "Mustard", "quantity": 8, "expected_price_per_unit": 5400},
        headers={"Authorization": f"Bearer {t1}"},
    )
    crop_id = c_res.get_json()["crop"]["id"]

    # Farmer 2 attempts to delete Farmer 1's crop (403 Forbidden)
    bad_del = client.delete(
        f"/api/crops/{crop_id}",
        headers={"Authorization": f"Bearer {t2}"},
    )
    assert bad_del.status_code == 403

    # Farmer 1 deletes their own crop (200 OK)
    good_del = client.delete(
        f"/api/crops/{crop_id}",
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert good_del.status_code == 200

    # Ensure crop is gone
    check_res = client.get(f"/api/crops/{crop_id}")
    assert check_res.status_code == 404


def test_crop_image_upload_and_serving(client):
    """Test uploading an image file to a crop listing and retrieving it."""
    token, _ = get_auth_token(client, "farmer", "f_img@test.com", "9900112211")

    # Create crop
    c_res = client.post(
        "/api/crops/",
        json={"crop_name": "Tomato", "quantity": 50, "expected_price_per_unit": 1200},
        headers={"Authorization": f"Bearer {token}"},
    )
    crop_id = c_res.get_json()["crop"]["id"]

    # Upload mock image
    image_bytes = io.BytesIO(b"fake-image-bytes-jpeg")
    upload_res = client.post(
        f"/api/crops/{crop_id}/images",
        data={"images": (image_bytes, "fresh_tomatoes.jpg")},
        content_type="multipart/form-data",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert upload_res.status_code == 200
    crop_data = upload_res.get_json()["crop"]
    assert len(crop_data["images"]) == 1
    image_url = crop_data["images"][0]["image_url"]

    # Test retrieving image file via HTTP
    img_get = client.get(image_url)
    assert img_get.status_code == 200
    assert img_get.data == b"fake-image-bytes-jpeg"

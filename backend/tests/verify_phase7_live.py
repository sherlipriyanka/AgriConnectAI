"""Live HTTP verification script for Phase 7 using Python standard library (urllib.request)."""

import json
import time
import urllib.request
import urllib.error

BASE_URL = "http://127.0.0.1:5000"


def make_request(url: str, method: str = "GET", data: dict | None = None, token: str | None = None) -> tuple[int, dict]:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    body_bytes = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body_bytes, headers=headers, method=method)

    try:
        with urllib.request.urlopen(req) as response:
            status = response.status
            content = response.read().decode("utf-8")
            return status, json.loads(content)
    except urllib.error.HTTPError as e:
        status = e.code
        content = e.read().decode("utf-8")
        return status, json.loads(content)


def test_live_workflow():
    print("--> Checking Root & Discovery API...")
    status, data = make_request(f"{BASE_URL}/")
    assert status == 200, f"Root failed: {data}"
    print(f"Status: {data['status']}, Phase: {data['phase']}")
    assert "transactions" in data["documentation"]

    ts = int(time.time())

    # 1. Register Farmer
    print("\n--> 1. Registering Farmer...")
    farmer_payload = {
        "full_name": "Kisan Harish",
        "email": f"harish_{ts}@live.com",
        "phone": f"9800{str(ts)[-6:]}",
        "password": "Password@123",
        "role": "farmer",
        "state": "Punjab",
        "district": "Patiala",
    }
    status, res = make_request(f"{BASE_URL}/api/auth/register", "POST", farmer_payload)
    assert status == 201, f"Farmer register failed: {res}"
    farmer_token = res["access_token"]
    farmer_id = res["user"]["id"]
    print(f"Farmer registered with ID: {farmer_id}")

    # 2. Farmer Creates Crop
    print("\n--> 2. Farmer Listing Crop (60 quintals)...")
    crop_payload = {
        "crop_name": "Organic Basmati Rice",
        "category": "Cereals",
        "quantity": 60.0,
        "unit": "quintal",
        "quality_grade": "Grade A",
        "expected_price_per_unit": 3500.0,
    }
    status, res = make_request(f"{BASE_URL}/api/crops/", "POST", crop_payload, token=farmer_token)
    assert status == 201, f"Crop creation failed: {res}"
    crop_id = res["crop"]["id"]
    print(f"Crop created with ID {crop_id}, Quantity: {res['crop']['quantity']}")

    # 3. Register Buyer
    print("\n--> 3. Registering Buyer...")
    buyer_payload = {
        "full_name": "Trader Vikrant",
        "email": f"vikrant_{ts}@live.com",
        "phone": f"9811{str(ts)[-6:]}",
        "password": "Password@123",
        "role": "buyer",
        "state": "Delhi",
        "district": "North Delhi",
    }
    status, res = make_request(f"{BASE_URL}/api/auth/register", "POST", buyer_payload)
    assert status == 201, f"Buyer register failed: {res}"
    buyer_token = res["access_token"]
    buyer_id = res["user"]["id"]
    print(f"Buyer registered with ID: {buyer_id}")

    # 4. Buyer Places Bid for 25 quintals @ 3600
    print("\n--> 4. Buyer Placing Bid (25 quintals @ Rs. 3600)...")
    bid_payload = {
        "crop_id": crop_id,
        "bid_price_per_unit": 3600.0,
        "quantity": 25.0,
        "delivery_requirements": "Express pickup by truck within 48h",
    }
    status, res = make_request(f"{BASE_URL}/api/bids/", "POST", bid_payload, token=buyer_token)
    assert status == 201, f"Bid failed: {res}"
    bid_id = res["bid"]["id"]
    total_amount = res["bid"]["total_bid_amount"]
    print(f"Bid placed with ID {bid_id}, Total: Rs. {total_amount}")

    # 5. Farmer Accepts Bid
    print(f"\n--> 5. Farmer Accepting Bid {bid_id}...")
    status, res = make_request(f"{BASE_URL}/api/bids/{bid_id}/accept", "POST", token=farmer_token)
    assert status == 200, f"Accept bid failed: {res}"
    txn = res["transaction"]
    crop_info = res["crop"]
    txn_id = txn["id"]
    txn_ref = txn["transaction_reference"]
    print(f"Accepted! Transaction Ref: {txn_ref}")
    print(f"Total Amount Settled: Rs. {txn['total_amount']}")
    print(f"Crop Remaining Quantity: {crop_info['remaining_quantity']} {crop_info['unit']}")
    assert crop_info["remaining_quantity"] == 35.0
    assert txn["payment_status"] == "completed"
    assert txn["delivery_status"] == "pending"

    # 6. Buyer Views Digital Receipt
    print(f"\n--> 6. Buyer Fetching Digital Receipt for Transaction {txn_id}...")
    status, res = make_request(f"{BASE_URL}/api/transactions/{txn_id}", "GET", token=buyer_token)
    assert status == 200, f"Get transaction failed: {res}"
    receipt = res["transaction"]
    print(f"Receipt - Seller: {receipt['farmer']['full_name']} ({receipt['farmer']['phone']})")
    print(f"Receipt - Buyer: {receipt['buyer']['full_name']} ({receipt['buyer']['phone']})")
    print(f"Produce: {receipt['crop_name']}, Volume: {receipt['quantity']} {receipt['unit']}")

    # 7. List Transactions
    print("\n--> 7. Checking User Transaction Lists...")
    status, res_f = make_request(f"{BASE_URL}/api/transactions/", "GET", token=farmer_token)
    assert status == 200
    print(f"Farmer Sales Records Count: {res_f['count']}")

    status, res_b = make_request(f"{BASE_URL}/api/transactions/", "GET", token=buyer_token)
    assert status == 200
    print(f"Buyer Purchase Records Count: {res_b['count']}")

    # 8. Update Delivery Status: in_transit -> delivered
    print("\n--> 8. Updating Delivery Status to 'in_transit'...")
    status, res = make_request(
        f"{BASE_URL}/api/transactions/{txn_id}/delivery",
        "PATCH",
        {"delivery_status": "in_transit"},
        token=farmer_token,
    )
    assert status == 200
    print(f"Delivery Status: {res['transaction']['delivery_status']}")

    print("--> 9. Confirming Delivery ('delivered')...")
    status, res = make_request(
        f"{BASE_URL}/api/transactions/{txn_id}/delivery",
        "PATCH",
        {"delivery_status": "delivered"},
        token=buyer_token,
    )
    assert status == 200
    print(f"Delivery Status: {res['transaction']['delivery_status']}, Order Status: {res['transaction']['status']}")
    assert res["transaction"]["delivery_status"] == "delivered"
    assert res["transaction"]["status"] == "completed"

    print("\n=======================================================")
    print("ALL LIVE HTTP VERIFICATION CHECKS PASSED PERFECTLY!")
    print("=======================================================")


if __name__ == "__main__":
    test_live_workflow()

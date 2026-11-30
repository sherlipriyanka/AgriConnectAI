"""Live HTTP verification script for Phase 8: Farmer Rewards & Buyer Prepaid Wallet."""

import json
import time
import urllib.error
import urllib.request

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


def test_live_rewards_and_wallet():
    print("--> Checking Root API & Phase 8 Discovery...")
    status, data = make_request(f"{BASE_URL}/")
    assert status == 200, f"Root failed: {data}"
    print(f"Status: {data['status']}, Phase: {data['phase']}")
    assert "rewards" in data["documentation"]
    assert "wallet" in data["documentation"]

    ts = int(time.time())

    # 1. Register Farmer
    print("\n--> 1. Registering Farmer...")
    f_res_code, f_res = make_request(
        f"{BASE_URL}/api/auth/register",
        "POST",
        {
            "full_name": "Farmer Gurmeet",
            "email": f"gurmeet_{ts}@live.com",
            "phone": f"9877{str(ts)[-6:]}",
            "password": "Password@123",
            "role": "farmer",
            "state": "Punjab",
            "district": "Amritsar",
        },
    )
    assert f_res_code == 201, f"Farmer registration failed: {f_res}"
    f_token = f_res["access_token"]
    f_id = f_res["user"]["id"]
    print(f"Farmer registered with ID: {f_id}")

    # 2. Check Farmer Rewards (Should have 50 bonus points)
    print("\n--> 2. Checking Farmer Rewards...")
    rw_code, rw_res = make_request(f"{BASE_URL}/api/rewards/", "GET", token=f_token)
    assert rw_code == 200, f"Rewards fetch failed: {rw_res}"
    rw = rw_res["reward_account"]
    print(f"Farmer Points: {rw['current_points']}, Tier: {rw['tier']}, Next Tier: {rw['tier_progress']['next_tier']}")
    assert rw["current_points"] == 50
    assert rw["tier"] == "Bronze"

    # 3. Farmer Lists Crop (+20 points)
    print("\n--> 3. Farmer Listing Crop (40 quintals)...")
    crop_code, crop_res = make_request(
        f"{BASE_URL}/api/crops/",
        "POST",
        {
            "crop_name": "Golden Maize",
            "category": "Cereals",
            "quantity": 40.0,
            "unit": "quintal",
            "expected_price_per_unit": 2200.0,
        },
        token=f_token,
    )
    assert crop_code == 201
    crop_id = crop_res["crop"]["id"]
    print(f"Crop listed with ID {crop_id}")

    # Check points increased to 70
    _, rw_res2 = make_request(f"{BASE_URL}/api/rewards/", "GET", token=f_token)
    print(f"Points after listing: {rw_res2['reward_account']['current_points']} (Earned +20)")
    assert rw_res2["reward_account"]["current_points"] == 70

    # 4. Register Buyer
    print("\n--> 4. Registering Buyer...")
    b_res_code, b_res = make_request(
        f"{BASE_URL}/api/auth/register",
        "POST",
        {
            "full_name": "Buyer Rajan",
            "email": f"rajan_{ts}@live.com",
            "phone": f"9866{str(ts)[-6:]}",
            "password": "Password@123",
            "role": "buyer",
            "state": "Punjab",
            "district": "Jalandhar",
        },
    )
    assert b_res_code == 201
    b_token = b_res["access_token"]
    b_id = b_res["user"]["id"]
    print(f"Buyer registered with ID: {b_id}")

    # 5. Check Initial Wallet Balance
    print("\n--> 5. Checking Buyer Wallet Balance...")
    w_code, w_res = make_request(f"{BASE_URL}/api/wallet/", "GET", token=b_token)
    assert w_code == 200
    print(f"Initial Wallet Balance: Rs. {w_res['wallet']['balance']:.2f} {w_res['wallet']['currency']}")
    assert w_res["wallet"]["balance"] == 0.0

    # 6. Buyer Deposits Rs. 60,000 into Wallet
    print("\n--> 6. Depositing Rs. 60,000 into Buyer Wallet via UPI...")
    dep_code, dep_res = make_request(
        f"{BASE_URL}/api/wallet/deposit",
        "POST",
        {"amount": 60000.0, "payment_method": "UPI"},
        token=b_token,
    )
    assert dep_code == 200
    print(f"Updated Wallet Balance: Rs. {dep_res['wallet']['balance']:.2f}")
    assert dep_res["wallet"]["balance"] == 60000.0

    # 7. Buyer Places Bid
    print("\n--> 7. Buyer Placing Bid (15 quintals @ Rs. 2400 = Rs. 36,000)...")
    bid_code, bid_res = make_request(
        f"{BASE_URL}/api/bids/",
        "POST",
        {"crop_id": crop_id, "bid_price_per_unit": 2400.0, "quantity": 15.0},
        token=b_token,
    )
    assert bid_code == 201
    bid_id = bid_res["bid"]["id"]
    print(f"Bid placed with ID {bid_id}")

    # 8. Farmer Accepts Bid (+100 points to farmer!)
    acc_code, acc_res = make_request(
        f"{BASE_URL}/api/bids/{bid_id}/accept",
        "POST",
        {"payment_status": "pending"},
        token=f_token,
    )
    assert acc_code == 200
    txn_id = acc_res["transaction"]["id"]
    txn_ref = acc_res["transaction"]["transaction_reference"]
    total_amount = acc_res["transaction"]["total_amount"]
    print(f"Bid Accepted! Transaction Ref: {txn_ref}, Amount: Rs. {total_amount:.2f}")

    # Verify farmer earned +100 points (70 + 100 = 170 points)
    _, rw_res3 = make_request(f"{BASE_URL}/api/rewards/", "GET", token=f_token)
    pts_after_trade = rw_res3["reward_account"]["current_points"]
    print(f"Farmer Points after deal closure: {pts_after_trade} (Earned +100)")
    assert pts_after_trade == 170

    # 9. Buyer Pays for Trade using Wallet Balance
    print("\n--> 9. Buyer Paying for Trade from Prepaid Wallet...")
    pay_code, pay_res = make_request(
        f"{BASE_URL}/api/wallet/pay",
        "POST",
        {"transaction_id": txn_id},
        token=b_token,
    )
    assert pay_code == 200
    print(f"Payment Status: {pay_res['payment_status']}")
    print(f"Remaining Wallet Balance: Rs. {pay_res['remaining_wallet_balance']:.2f} (60,000 - 36,000 = 24,000)")
    assert pay_res["remaining_wallet_balance"] == 24000.0

    # 10. Check Buyer Wallet Statement
    print("\n--> 10. Checking Buyer Wallet Ledger Statement...")
    stmt_code, stmt_res = make_request(f"{BASE_URL}/api/wallet/transactions", "GET", token=b_token)
    assert stmt_code == 200
    print(f"Wallet Ledger Entries: {stmt_res['count']}")
    for entry in stmt_res["transactions"]:
        print(f"   [{entry['transaction_type'].upper()}] Rs. {entry['amount']:.2f} - {entry['description']}")
    assert stmt_res["count"] == 2

    # 11. Farmer Redeems 100 Points for Discount Voucher
    print("\n--> 11. Farmer Redeeming 100 Points for Fertilizer Discount...")
    red_code, red_res = make_request(
        f"{BASE_URL}/api/rewards/redeem",
        "POST",
        {"points": 100, "category": "fertilizer_discount"},
        token=f_token,
    )
    assert red_code == 200
    voucher = red_res["voucher"]
    print(f"Voucher Generated: {voucher['voucher_code']}")
    print(f"Estimated Voucher Value: Rs. {voucher['estimated_value_inr']:.2f}")
    print(f"Farmer Remaining Points: {red_res['remaining_points']}")
    assert red_res["remaining_points"] == 70

    print("\n=======================================================")
    print("ALL PHASE 8 LIVE HTTP TESTS COMPLETED SUCCESSFULLY!")
    print("=======================================================")


if __name__ == "__main__":
    test_live_rewards_and_wallet()

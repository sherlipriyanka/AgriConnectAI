"""Live HTTP verification script for Phase 9: AI Agricultural Assistant."""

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


def test_live_ai_assistant():
    print("--> Checking Root API & Phase 9 Discovery...")
    status, data = make_request(f"{BASE_URL}/")
    assert status == 200, f"Root failed: {data}"
    print(f"Status: {data['status']}, Phase: {data['phase']}")
    assert "ai" in data["documentation"]

    ts = int(time.time())

    # 1. Register Farmer
    print("\n--> 1. Registering Farmer...")
    f_code, f_res = make_request(
        f"{BASE_URL}/api/auth/register",
        "POST",
        {
            "full_name": "Farmer Hardeep",
            "email": f"hardeep_{ts}@live.com",
            "phone": f"9855{str(ts)[-6:]}",
            "password": "Password@123",
            "role": "farmer",
            "state": "Punjab",
            "district": "Bathinda",
        },
    )
    assert f_code == 201
    f_token = f_res["access_token"]
    f_id = f_res["user"]["id"]
    print(f"Farmer registered with ID: {f_id}")

    # 2. Ask AI Question (Turn 1)
    print("\n--> 2. Asking AI Question: Selling Strategy for Wheat...")
    chat_code1, chat_res1 = make_request(
        f"{BASE_URL}/api/ai/chat",
        "POST",
        {"message": "What is the best selling strategy for my wheat harvest to get maximum profit?"},
        token=f_token,
    )
    assert chat_code1 == 200
    session_id = chat_res1["session_id"]
    print(f"AI Assistant Reply (Source: {chat_res1['source']}):")
    print(f"{chat_res1['message'][:180]}...")
    assert session_id is not None

    # 3. Follow-up Question in Same Session (Turn 2)
    print(f"\n--> 3. Asking Follow-up Question in Session {session_id}...")
    chat_code2, chat_res2 = make_request(
        f"{BASE_URL}/api/ai/chat",
        "POST",
        {
            "session_id": session_id,
            "message": "What are government subsidy schemes for PM-KISAN and crop insurance?",
        },
        token=f_token,
    )
    assert chat_code2 == 200
    print(f"Follow-up Reply (Source: {chat_res2['source']}):")
    print(f"{chat_res2['message'][:180]}...")

    # 4. View Session Transcript
    print(f"\n--> 4. Fetching Full Transcript for Session {session_id}...")
    trans_code, trans_res = make_request(f"{BASE_URL}/api/ai/sessions/{session_id}", "GET", token=f_token)
    assert trans_code == 200
    session_data = trans_res["session"]
    print(f"Session Title: {session_data['title']}")
    print(f"Total Messages Logged: {session_data['message_count']}")
    assert session_data["message_count"] == 4

    # 5. Smart Crop Pricing Guidance
    print("\n--> 5. Requesting Smart Crop Pricing Guidance for Basmati Rice (100 quintals, Grade A)...")
    price_code, price_res = make_request(
        f"{BASE_URL}/api/ai/pricing-advice",
        "POST",
        {
            "crop_name": "Basmati Rice",
            "quantity": 100.0,
            "quality_grade": "Grade A",
            "state": "Punjab",
        },
        token=f_token,
    )
    assert price_code == 200
    pricing = price_res["pricing_guidance"]
    rev = price_res["revenue_projections"]
    market = price_res["market_intelligence"]
    print(f"Recommended Min Price: Rs. {pricing['recommended_min_price_per_unit']:.2f} / quintal")
    print(f"Fair Market Target Price: Rs. {pricing['fair_market_target_price']:.2f} / quintal")
    print(f"Peak Upside Price: Rs. {pricing['peak_potential_price']:.2f} / quintal")
    print(f"Target Revenue: Rs. {rev['target_revenue_inr']:.2f}")
    print(f"Hold vs Sell Recommendation: {market['recommendation']}")

    # 6. Plant Pathology & Crop Health Advisor
    print("\n--> 6. Requesting Crop Health Diagnosis for Onion Purple Blotch...")
    health_code, health_res = make_request(
        f"{BASE_URL}/api/ai/crop-health",
        "POST",
        {
            "crop_name": "Red Onion",
            "symptoms": "Leaves have small sunken purple spots with yellow border and drying tips.",
        },
        token=f_token,
    )
    assert health_code == 200
    diag = health_res["diagnosis"]
    treat = health_res["treatment_protocol"]
    print(f"Diagnosed Issue: {diag['disease_or_pest']} (Severity: {diag['severity_level']})")
    print(f"Biological Remedy: {treat['biological_and_organic']}")
    print(f"Chemical Control: {treat['chemical_control']}")

    # 7. List and Delete Session
    print("\n--> 7. Listing Sessions and Deleting Session...")
    list_code, list_res = make_request(f"{BASE_URL}/api/ai/sessions", "GET", token=f_token)
    assert list_code == 200
    print(f"User Active Advisory Sessions: {list_res['count']}")

    del_code, _ = make_request(f"{BASE_URL}/api/ai/sessions/{session_id}", "DELETE", token=f_token)
    assert del_code == 200
    print(f"Session {session_id} deleted successfully.")

    check_code, _ = make_request(f"{BASE_URL}/api/ai/sessions/{session_id}", "GET", token=f_token)
    assert check_code == 404
    print("Confirmed 404 Not Found after deletion.")

    print("\n=======================================================")
    print("ALL PHASE 9 LIVE HTTP TESTS COMPLETED SUCCESSFULLY!")
    print("=======================================================")


if __name__ == "__main__":
    test_live_ai_assistant()

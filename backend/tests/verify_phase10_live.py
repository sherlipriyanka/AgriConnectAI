"""Live HTTP verification script for Phase 10: Market Intelligence & Multilingual Voice Integration."""

import json
import sys
import urllib.error
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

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


def test_live_market_intelligence():
    print("--> Checking Root API & Phase 10 Discovery...")
    status, data = make_request(f"{BASE_URL}/")
    assert status == 200, f"Root failed: {data}"
    print(f"Status: {data['status']}, Phase: {data['phase']}")
    assert "market" in data["documentation"]

    # 1. Query Mandi Prices for Wheat in Punjab
    print("\n--> 1. Querying APMC Mandi Prices for Wheat in Punjab...")
    mandi_code, mandi_res = make_request(f"{BASE_URL}/api/market/mandi-prices?commodity=Wheat&state=Punjab")
    assert mandi_code == 200
    print(f"Total Records Found: {mandi_res['count']}")
    rec = mandi_res["mandi_records"][0]
    print(f"Mandi: {rec['market_name']} ({rec['district']}, {rec['state']})")
    print(f"Modal Price: Rs. {rec['modal_price']:.2f} / {rec['unit']}")
    print(f"Daily Price Range: Rs. {rec['min_price']:.2f} - Rs. {rec['max_price']:.2f}")

    # 2. Compare Farmer Expected Price against Mandi Rates
    print("\n--> 2. Comparing Farmer Listing Price (Rs. 2,850) against APMC Mandi Rates...")
    comp_code, comp_res = make_request(
        f"{BASE_URL}/api/market/compare",
        "POST",
        {
            "crop_name": "Wheat",
            "listing_price": 2850.0,
            "state": "Punjab",
        },
    )
    assert comp_code == 200
    spread = comp_res["price_spread"]
    print(f"Comparison Status: {spread['status'].upper()}")
    print(f"Price Difference: Rs. {spread['difference_inr']:+.2f} ({spread['percentage_difference']:+.1f}%)")
    print(f"Arbitrage Analysis: {comp_res['market_arbitrage_analysis']}")

    # 3. Retrieve Historical Price Trends (30 Days)
    print("\n--> 3. Retrieving 30-Day Historical Price Trends for Basmati Rice...")
    trend_code, trend_res = make_request(f"{BASE_URL}/api/market/trends/Basmati%20Rice?days=30")
    assert trend_code == 200
    stats = trend_res["statistical_summary"]
    print(f"Commodity: {trend_res['commodity']}")
    print(f"Current Price: Rs. {stats['current_price']:.2f}")
    print(f"30-Day Shift: {stats['percentage_change']:+.2f}% (Trend: {stats['trend_direction'].upper()})")
    print(f"30-Day Range: Rs. {stats['period_low']:.2f} - Rs. {stats['period_high']:.2f}")
    print(f"Time-Series Data Points: {len(trend_res['price_history'])}")

    # 4. Multilingual & Voice Translation: Hindi
    print("\n--> 4. Testing Multilingual & Voice Speech Output (Hindi)...")
    hi_code, hi_res = make_request(
        f"{BASE_URL}/api/market/voice-translate",
        "POST",
        {
            "text": "Your crop trade has been confirmed successfully.",
            "target_language": "hi",
        },
    )
    assert hi_code == 200
    print(f"Target Language: {hi_res['target_language']['language_name']} ({hi_res['target_language']['code']})")
    print(f"Translated Text: {hi_res['translated_text']}")
    print(f"Voice TTS Config: Voice={hi_res['voice_tts_config']['voice_name']}, Lang={hi_res['voice_tts_config']['language_code']}")

    # 5. Multilingual & Voice Translation: Punjabi & Kannada
    print("\n--> 5. Testing Multilingual Voice (Punjabi & Kannada)...")
    pa_code, pa_res = make_request(
        f"{BASE_URL}/api/market/voice-translate",
        "POST",
        {
            "text": "Welcome to AgriConnect AI.",
            "target_language": "pa",
        },
    )
    assert pa_code == 200
    print(f"Punjabi Output: {pa_res['translated_text']}")
    print(f"Punjabi Voice: {pa_res['voice_tts_config']['voice_name']}")

    kn_code, kn_res = make_request(
        f"{BASE_URL}/api/market/voice-translate",
        "POST",
        {
            "text": "Your crop trade has been confirmed successfully.",
            "target_language": "kn",
        },
    )
    assert kn_code == 200
    print(f"Kannada Output: {kn_res['translated_text']}")
    print(f"Kannada Voice: {kn_res['voice_tts_config']['voice_name']}")

    print("\n=======================================================")
    print("ALL PHASE 10 LIVE HTTP TESTS COMPLETED SUCCESSFULLY!")
    print("=======================================================")


if __name__ == "__main__":
    test_live_market_intelligence()

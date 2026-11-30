"""
AgriConnect AI - Live HTTP Socket Verification Script.
Starts the Flask AI microservice in a test thread and verifies all 5 REST endpoints
over real localhost HTTP network requests.
"""

import sys
import os
import time
import requests
import threading

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

def run_tests():
    from ai.app import app
    server = threading.Thread(target=lambda: app.run(host="127.0.0.1", port=5001, debug=False, use_reloader=False), daemon=True)
    server.start()
    time.sleep(1.5)

    base_url = "http://127.0.0.1:5001"
    print("Testing Live AgriConnect AI Microservice at", base_url)

    # 1. Health
    r = requests.get(f"{base_url}/api/ai/health")
    assert r.status_code == 200
    print(" [1/5] GET /api/ai/health => OK:", r.json()["service"])

    # 2. Chat
    r = requests.post(f"{base_url}/api/ai/chat", json={"message": "What is the price of Mustard in Karnal?"})
    assert r.status_code == 200
    res = r.json()
    assert res["success"] is True
    print(" [2/5] POST /api/ai/chat => OK (Topic:", res["topic"], "| Voice:", res["voice_attributes"]["language_code"], ")")

    # 3. Market Insights
    r = requests.get(f"{base_url}/api/ai/market-insights?crop=Wheat")
    assert r.status_code == 200
    res = r.json()
    assert res["success"] is True
    print(" [3/5] GET /api/ai/market-insights => OK (Demand Pressure:", res["insights"]["demand_pressure"], ")")

    # 4. Recommendations
    r = requests.post(f"{base_url}/api/ai/recommendations", json={
        "crop_name": "Wheat",
        "quantity_qtl": 75.0,
        "farmer_state": "Punjab",
        "farmer_district": "Ludhiana"
    })
    assert r.status_code == 200
    res = r.json()
    assert res["success"] is True
    top_mandi = res["data"]["recommendations"][0]["market_name"]
    print(f" [4/5] POST /api/ai/recommendations => OK (Top Mandi: {top_mandi})")

    # 5. Price Prediction
    r = requests.post(f"{base_url}/api/ai/predict-price", json={
        "crop_name": "Basmati Rice",
        "market_name": "Karnal",
        "days_ahead": 7
    })
    assert r.status_code == 200
    res = r.json()
    assert res["success"] is True
    pred = res["data"]
    print(f" [5/5] POST /api/ai/predict-price => OK (Basmati Karnal: ₹{pred['current_price']} -> ₹{pred['projected_price_at_end']}, Trajectory: {pred['trend_direction']})")

    print("\nALL 5 REST ENDPOINTS VERIFIED OVER LIVE HTTP NETWORK SOCKET!")

if __name__ == "__main__":
    run_tests()

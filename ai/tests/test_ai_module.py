"""
AgriConnect AI - Comprehensive Test Suite for AI & Machine Learning Module.
Covers:
1. Conversational AI agent answering farmer questions.
2. Offline domain knowledge fallback engine.
3. Historical price comparison across mandis.
4. Market recommendation ranking based on net profits & distance.
5. ML model training, RandomForest regression, and metrics (MAE, RMSE, R2).
6. Prediction API response structure with confidence bounds.
7. Input validation and error handling on edge cases.
8. Standalone REST API execution and response verification.
"""

import pytest
import json
from ai.app import app
from ai.chatbot.assistant import AgriculturalAIAssistant
from ai.prediction.price_prediction import CropPricePredictor
from ai.prediction.demand_forecasting import DemandForecaster
from ai.recommendation.market_recommendation import MarketRecommender
from ai.utils.data_processor import load_market_data, add_lag_and_rolling_features

@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as client:
        yield client

@pytest.fixture
def assistant():
    # Force offline mode for deterministic testing
    bot = AgriculturalAIAssistant()
    bot._gemini_client = None
    return bot

@pytest.fixture
def predictor():
    return CropPricePredictor()

@pytest.fixture
def recommender():
    return MarketRecommender()

@pytest.fixture
def forecaster():
    return DemandForecaster()

# ============================================================================
# TEST 1: Conversational AI Agent Answers Common Farmer Questions
# ============================================================================
def test_ai_assistant_common_questions(assistant):
    """
    Verify AI agent answers farmer questions across key categories (overview, bidding, rewards).
    """
    # Overview
    r1 = assistant.chat("What is AgriConnect and how does it help farmers?")
    assert r1["text"] is not None
    assert len(r1["text"]) > 50
    assert r1["topic"] in ["platform_overview", "general_help"]
    assert "suggested_actions" in r1
    assert len(r1["suggested_actions"]) > 0

    # Bidding
    r2 = assistant.chat("How does the bidding process work on this platform?")
    assert "bidding" in r2["text"].lower() or "reserve" in r2["text"].lower()
    assert r2["topic"] == "bidding_process"

    # Rewards & Equipment
    r3 = assistant.chat("How can I get equipment discounts and tractor points?")
    assert "reward" in r3["text"].lower() or "points" in r3["text"].lower()
    assert r3["topic"] == "rewards_equipment"

# ============================================================================
# TEST 2: Offline Fallback Functions Correctly Without External API Key
# ============================================================================
def test_ai_assistant_offline_fallback(assistant):
    """
    Verify offline fallback functions gracefully with zero API keys.
    """
    assert assistant._gemini_client is None

    # Query with crop grounding
    r = assistant.chat("What is the current price of Mustard in Karnal?")
    assert r["context"]["engine"] == "offline_agronomic_engine"
    assert "₹" in r["text"] or "price" in r["text"].lower()
    assert r["voice_attributes"]["language_code"] in ["en-IN", "hi-IN"]
    assert "speaking_rate" in r["voice_attributes"]

# ============================================================================
# TEST 3: Historical Price Comparison Across Mandis
# ============================================================================
def test_price_comparison(forecaster):
    """
    Verify price comparison retrieves and processes crop prices across different mandis.
    """
    overview = forecaster.get_market_overview()
    assert "snapshot_date" in overview
    assert overview["total_crops"] >= 5
    assert len(overview["crops"]) >= 5

    # Check crop attributes
    first_crop = overview["crops"][0]
    assert "crop_name" in first_crop
    assert "avg_price" in first_crop
    assert "highest_price_mandi" in first_crop
    assert "lowest_price_mandi" in first_crop
    assert first_crop["avg_price"] > 0
    assert first_crop["price_spread"] >= 0

# ============================================================================
# TEST 4: Market Recommendation Ranking Based on Distance & Price
# ============================================================================
def test_market_recommendations_ranking(recommender):
    """
    Verify market recommendations return sensible, sorted results based on net realization & distance.
    """
    res = recommender.recommend_markets(
        crop_name="Wheat",
        quantity_qtl=100.0,
        farmer_state="Punjab",
        farmer_district="Ludhiana",
        top_k=5
    )

    assert res["crop_name"] == "Wheat"
    assert res["quantity_qtl"] == 100.0
    recs = res["recommendations"]
    assert len(recs) > 0

    # Ensure ranks are strictly ordered
    for idx, r in enumerate(recs):
        assert r["rank"] == idx + 1
        assert "net_price_per_qtl" in r
        assert "total_net_realization" in r
        assert "distance_km" in r
        assert r["distance_km"] > 0

    # First rank should have the highest match score
    assert recs[0]["match_score"] >= recs[-1]["match_score"]

# ============================================================================
# TEST 5: ML Model Training and Evaluation Metrics (MAE, RMSE, R2)
# ============================================================================
def test_ml_model_training_and_metrics(predictor):
    """
    Verify Scikit-learn RandomForestRegressor trains successfully and returns valid regression metrics.
    """
    bundle = predictor.train_or_get_model(crop_name="Wheat", market_name="Khanna")
    metrics = bundle["metrics"]

    assert "mae" in metrics
    assert "rmse" in metrics
    assert "r2_score" in metrics
    assert "accuracy_percentage" in metrics

    # Statistical validity checks
    assert metrics["mae"] > 0
    assert metrics["rmse"] > 0
    assert metrics["r2_score"] >= 0.0  # Non-negative R2 on test set
    assert 0.0 <= metrics["accuracy_percentage"] <= 100.0

# ============================================================================
# TEST 6: Prediction API Response Format
# ============================================================================
def test_prediction_api_response_format(client):
    """
    Verify the prediction API produces valid JSON with all required fields.
    """
    response = client.post("/api/ai/predict-price", json={
        "crop_name": "Soybean",
        "market_name": "Indore",
        "days_ahead": 7
    })

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    forecast = data["data"]

    assert forecast["crop_name"] == "Soybean"
    assert forecast["current_price"] > 0
    assert forecast["forecast_days"] == 7
    assert "trend_direction" in forecast
    assert "disclaimer" in forecast
    assert len(forecast["predictions"]) == 7

    for p in forecast["predictions"]:
        assert "date" in p
        assert "predicted_price" in p
        assert "min_expected_price" in p
        assert "max_expected_price" in p
        assert p["min_expected_price"] <= p["predicted_price"] <= p["max_expected_price"]

# ============================================================================
# TEST 7: Input Validation and Error Handling
# ============================================================================
def test_input_validation_and_error_handling(client):
    """
    Verify endpoints return clean 400 and 404 responses for malformed or missing requests.
    """
    # 1. Missing message in /api/ai/chat
    r1 = client.post("/api/ai/chat", json={})
    assert r1.status_code == 400
    assert r1.get_json()["success"] is False

    # 2. Missing crop_name in /api/ai/predict-price
    r2 = client.post("/api/ai/predict-price", json={})
    assert r2.status_code == 400

    # 3. Non-existent crop in /api/ai/predict-price
    r3 = client.post("/api/ai/predict-price", json={"crop_name": "NonExistentCrop123"})
    assert r3.status_code == 404

    # 4. Invalid quantity in /api/ai/recommendations
    r4 = client.post("/api/ai/recommendations", json={"crop_name": "Wheat", "quantity_qtl": -10})
    assert r4.status_code == 400

    # 5. Non-existent crop in /api/ai/market-insights
    r5 = client.get("/api/ai/market-insights?crop=UnknownCropX")
    assert r5.status_code == 404

# ============================================================================
# TEST 8: Standalone Endpoints Execution
# ============================================================================
def test_standalone_endpoints(client):
    """
    Verify all AI microservice endpoints can be queried independently.
    """
    # Health endpoint
    h = client.get("/api/ai/health")
    assert h.status_code == 200
    h_data = h.get_json()
    assert h_data["status"] == "healthy"
    assert h_data["dataset_rows"] > 1000
    assert len(h_data["supported_crops"]) >= 10

    # Chat endpoint
    c = client.post("/api/ai/chat", json={"message": "Hello AgriConnect"})
    assert c.status_code == 200
    assert c.get_json()["success"] is True

    # Market insights overview endpoint
    m = client.get("/api/ai/market-insights")
    assert m.status_code == 200
    assert "overview" in m.get_json()

    # Recommendations endpoint
    r = client.post("/api/ai/recommendations", json={
        "crop_name": "Mustard",
        "quantity_qtl": 60,
        "farmer_state": "Haryana"
    })
    assert r.status_code == 200
    assert r.get_json()["success"] is True

# ============================================================================
# TEST 9: 22 Official Indian Languages Catalog Endpoint
# ============================================================================
def test_22_languages_catalog(client):
    """
    Verify /api/ai/languages returns all 22 official scheduled languages (+ English).
    """
    response = client.get("/api/ai/languages")
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert data["total_languages"] >= 23  # 22 scheduled + English
    
    codes = [l["code"] for l in data["languages"]]
    for expected in ["hi", "pa", "mr", "bn", "gu", "ta", "te", "kn", "ml", "or", "as", "ur", "en"]:
        assert expected in codes

    first = data["languages"][0]
    assert "bcp47" in first
    assert "native_name" in first
    assert "voice_attributes" in first
    assert "language_code" in first["voice_attributes"]

# ============================================================================
# TEST 10: Multilingual Voice Chat & Speech Attributes
# ============================================================================
def test_multilingual_voice_chat(client):
    """
    Verify /api/ai/chat returns proper voice synthesis attributes for selected languages.
    """
    # Punjabi chat
    r_pa = client.post("/api/ai/chat", json={
        "message": "ਕਣਕ ਦਾ ਭਾਅ ਕੀ ਹੈ?",
        "language": "pa"
    })
    assert r_pa.status_code == 200
    data_pa = r_pa.get_json()
    assert data_pa["voice_attributes"]["language_code"] == "pa-IN"
    assert data_pa["voice_attributes"]["language_name"] == "Punjabi"

    # Tamil chat
    r_ta = client.post("/api/ai/chat", json={
        "message": "பருத்தி விலை என்ன?",
        "language": "ta"
    })
    assert r_ta.status_code == 200
    data_ta = r_ta.get_json()
    assert data_ta["voice_attributes"]["language_code"] == "ta-IN"
    assert data_ta["voice_attributes"]["language_name"] == "Tamil"

    # Hindi chat
    r_hi = client.post("/api/ai/chat", json={
        "message": "खन्ना में गेहूं का क्या भाव है?",
        "language": "hi"
    })
    assert r_hi.status_code == 200
    data_hi = r_hi.get_json()
    assert data_hi["voice_attributes"]["language_code"] == "hi-IN"


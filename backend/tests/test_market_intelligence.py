"""Tests for Phase 10: Market Intelligence (APMC Mandi Rates, Price Comparisons, Trends, Multilingual Voice)."""


def test_get_mandi_prices_returns_benchmarks(client):
    """Test retrieving APMC mandi benchmark prices from Agmarknet/eNAM data structures."""
    res = client.get("/api/market/mandi-prices")
    assert res.status_code == 200
    data = res.get_json()
    assert "mandi_records" in data
    assert data["count"] > 0
    record = data["mandi_records"][0]
    assert "commodity" in record
    assert "market_name" in record
    assert "modal_price" in record
    assert record["modal_price"] > 0
    assert record["min_price"] <= record["modal_price"] <= record["max_price"]


def test_filter_mandi_prices_by_commodity_and_state(client):
    """Test filtering mandi records by crop commodity and state."""
    res = client.get("/api/market/mandi-prices?commodity=Onion&state=Maharashtra")
    assert res.status_code == 200
    data = res.get_json()
    assert data["count"] >= 1
    record = data["mandi_records"][0]
    assert "Onion" in record["commodity"]
    assert "Maharashtra" in record["state"]
    assert "Lasalgaon" in record["market_name"]


def test_compare_price_with_mandi_premium(client):
    """Test comparing farmer listing price that commands a premium above APMC mandi rate."""
    res = client.post(
        "/api/market/compare",
        json={
            "crop_name": "Wheat",
            "listing_price": 2900.0,
            "state": "Punjab",
        },
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["crop_name"] == "Wheat"
    assert data["listing_price"] == 2900.0

    spread = data["price_spread"]
    assert spread["difference_inr"] > 0
    assert spread["percentage_difference"] > 0
    assert spread["status"] == "premium"
    assert "mandi modal rate" in data["market_arbitrage_analysis"]


def test_compare_price_with_mandi_discount(client):
    """Test comparing farmer listing price that offers a discount below APMC mandi rate."""
    res = client.post(
        "/api/market/compare",
        json={
            "crop_name": "Wheat",
            "listing_price": 2100.0,
            "state": "Punjab",
        },
    )
    assert res.status_code == 200
    data = res.get_json()
    spread = data["price_spread"]
    assert spread["difference_inr"] < 0
    assert spread["percentage_difference"] < 0
    assert spread["status"] == "discount"
    assert "below the APMC mandi modal rate" in data["market_arbitrage_analysis"]


def test_compare_price_validation(client):
    """Test price comparison endpoint validation on missing fields or negative price."""
    # Missing crop_name
    res1 = client.post("/api/market/compare", json={"listing_price": 2500.0})
    assert res1.status_code == 400

    # Negative price
    res2 = client.post("/api/market/compare", json={"crop_name": "Paddy", "listing_price": -100.0})
    assert res2.status_code == 400


def test_price_trends_time_series_30_days(client):
    """Test 30-day historical price curves and trend statistical summary."""
    res = client.get("/api/market/trends/Onion?days=30")
    assert res.status_code == 200
    data = res.get_json()
    assert data["commodity"] == "Onion"
    assert data["time_window_days"] == 30

    stats = data["statistical_summary"]
    assert "current_price" in stats
    assert "percentage_change" in stats
    assert "trend_direction" in stats
    assert stats["period_low"] <= stats["average_price"] <= stats["period_high"]

    history = data["price_history"]
    assert len(history) == 30
    assert "date" in history[0]
    assert "modal_price" in history[0]
    assert "volume_quintals" in history[0]


def test_price_trends_7_days(client):
    """Test 7-day short-term price trend curve."""
    res = client.get("/api/market/trends/Soybean?days=7")
    assert res.status_code == 200
    data = res.get_json()
    assert len(data["price_history"]) == 7


def test_voice_translate_hindi(client):
    """Test translating agricultural advisory into Hindi with TTS voice audio attributes."""
    res = client.post(
        "/api/market/voice-translate",
        json={
            "text": "Your crop trade has been confirmed successfully.",
            "target_language": "hi",
        },
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["target_language"]["code"] == "hi"
    assert data["target_language"]["language_name"] == "Hindi"
    assert data["voice_tts_config"]["language_code"] == "hi-IN"
    assert "hi-IN" in data["voice_tts_config"]["voice_name"]
    assert len(data["translated_text"]) > 0


def test_voice_translate_punjabi_and_kannada(client):
    """Test translating agricultural advisory into Punjabi and Kannada."""
    # Punjabi
    res_pa = client.post(
        "/api/market/voice-translate",
        json={"text": "Welcome to AgriConnect AI.", "target_language": "pa"},
    )
    assert res_pa.status_code == 200
    assert res_pa.get_json()["target_language"]["code"] == "pa"
    assert res_pa.get_json()["voice_tts_config"]["language_code"] == "pa-IN"

    # Kannada
    res_kn = client.post(
        "/api/market/voice-translate",
        json={"text": "Your crop trade has been confirmed successfully.", "target_language": "kn"},
    )
    assert res_kn.status_code == 200
    assert res_kn.get_json()["target_language"]["code"] == "kn"
    assert res_kn.get_json()["voice_tts_config"]["language_code"] == "kn-IN"


def test_voice_translate_empty_text_validation(client):
    """Test voice translation returns 400 Bad Request when text is empty."""
    res = client.post("/api/market/voice-translate", json={"text": "   "})
    assert res.status_code == 400
    assert "cannot be empty" in res.get_json()["message"]

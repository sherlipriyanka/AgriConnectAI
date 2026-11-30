"""
AgriConnect AI - Standalone AI & Machine Learning Microservice API.
Exposes REST endpoints for Conversational Assistant, Market Intelligence Dashboard,
Price Predictions (Random Forest / Ridge), and Geographic Market Recommendations.
Runs independently on port 5001 with full CORS support.
"""

import os
import sys
from datetime import datetime

# Configure Windows-safe UTF-8 console output
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask import Flask, request, jsonify, render_template
from flask_cors import CORS

from ai.chatbot.assistant import get_agricultural_assistant
from ai.chatbot.prompts import SUPPORTED_LANGUAGES_22
from ai.prediction.price_prediction import get_price_predictor
from ai.prediction.demand_forecasting import get_demand_forecaster
from ai.recommendation.market_recommendation import get_market_recommender
from ai.utils.data_processor import load_market_data

templates_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "templates")
app = Flask(__name__, template_folder=templates_dir)
CORS(app, resources={r"/api/*": {"origins": "*"}})

@app.route("/", methods=["GET"])
@app.route("/api/ai", methods=["GET"])
@app.route("/dashboard", methods=["GET"])
def index():
    """
    Root entrypoint: returns interactive HTML dashboard for browser visits
    or API discovery JSON for API clients.
    """
    accept = request.headers.get("Accept", "")
    if "application/json" in accept and "text/html" not in accept:
        return health_check()
    try:
        return render_template("index.html")
    except Exception:
        return health_check()

@app.route("/api/ai/health", methods=["GET"])
def health_check():
    """
    Health check and diagnostic metadata endpoint.
    """
    try:
        df = load_market_data()
        crops = sorted(list(df["crop_name"].unique()))
        mandis = sorted(list(df["market_name"].unique()))
        return jsonify({
            "status": "healthy",
            "service": "AgriConnect AI Microservice",
            "version": "1.0.0",
            "timestamp": datetime.now().isoformat(),
            "dataset_rows": len(df),
            "supported_crops": crops,
            "supported_mandis": mandis,
            "port": 5001
        }), 200
    except Exception as e:
        return jsonify({"status": "degraded", "error": str(e)}), 500

@app.route("/api/ai/languages", methods=["GET"])
def get_supported_languages():
    """
    Returns the catalog of 22 Official Indian Scheduled Languages (+ English)
    with BCP-47 speech tags, native names, and voice parameters for speech synthesis.
    """
    return jsonify({
        "success": True,
        "total_languages": len(SUPPORTED_LANGUAGES_22),
        "languages": list(SUPPORTED_LANGUAGES_22.values())
    }), 200

@app.route("/api/ai/chat", methods=["POST"])
def ai_chat():
    """
    Intelligent Conversational Agent endpoint (Module 4).
    Accepts farmer messages, maintains multi-turn context,
    and returns voice synthesis attributes for 22 languages.
    """
    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()

    if not message:
        return jsonify({
            "success": False,
            "error": "Field 'message' is required and cannot be empty."
        }), 400

    history = data.get("conversation_history", [])
    language = data.get("language") or data.get("language_code")
    assistant = get_agricultural_assistant()

    try:
        response = assistant.chat(user_message=message, conversation_history=history, language=language)
        return jsonify({
            "success": True,
            "response": response["text"],
            "topic": response["topic"],
            "suggested_actions": response["suggested_actions"],
            "voice_attributes": response["voice_attributes"],
            "context": response["context"]
        }), 200
    except Exception as e:
        return jsonify({"success": False, "error": f"Chat processing failed: {str(e)}"}), 500

@app.route("/api/ai/market-insights", methods=["GET"])
def market_insights():
    """
    AI-Based Market Intelligence Dashboard endpoint (Module 8).
    Provides arrivals trends, price comparisons, and demand pressure diagnostics.
    """
    crop = request.args.get("crop", "").strip()
    market = request.args.get("market", "").strip() or None

    forecaster = get_demand_forecaster()

    try:
        if crop:
            result = forecaster.analyze_crop_demand(crop_name=crop, market_name=market)
            return jsonify({
                "success": True,
                "crop": crop,
                "insights": result
            }), 200
        else:
            overview = forecaster.get_market_overview()
            return jsonify({
                "success": True,
                "overview": overview
            }), 200
    except ValueError as ve:
        return jsonify({"success": False, "error": str(ve)}), 404
    except Exception as e:
        return jsonify({"success": False, "error": f"Failed to retrieve market insights: {str(e)}"}), 500

@app.route("/api/ai/recommendations", methods=["POST"])
def market_recommendations():
    """
    Geographic & Net Profit Market Recommendation endpoint.
    Ranks mandis considering transport freight deductions and market liquidity.
    """
    data = request.get_json(silent=True) or {}
    crop_name = data.get("crop_name", "").strip()

    if not crop_name:
        return jsonify({
            "success": False,
            "error": "Field 'crop_name' is required."
        }), 400

    try:
        quantity_qtl = float(data.get("quantity_qtl", 50.0))
        if quantity_qtl <= 0:
            return jsonify({"success": False, "error": "'quantity_qtl' must be greater than zero."}), 400
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid numeric 'quantity_qtl'."}), 400

    farmer_state = data.get("farmer_state", "Punjab").strip()
    farmer_district = data.get("farmer_district", "").strip() or None
    top_k = int(data.get("top_k", 5))

    recommender = get_market_recommender()

    try:
        result = recommender.recommend_markets(
            crop_name=crop_name,
            quantity_qtl=quantity_qtl,
            farmer_state=farmer_state,
            farmer_district=farmer_district,
            top_k=top_k
        )
        return jsonify({
            "success": True,
            "data": result
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "error": str(ve)}), 404
    except Exception as e:
        return jsonify({"success": False, "error": f"Recommendation failed: {str(e)}"}), 500

@app.route("/api/ai/predict-price", methods=["POST"])
def predict_price():
    """
    Machine Learning Crop Price Prediction endpoint.
    Forecasts modal prices for 7, 14, or 30 days with confidence intervals.
    """
    data = request.get_json(silent=True) or {}
    crop_name = data.get("crop_name", "").strip()

    if not crop_name:
        return jsonify({
            "success": False,
            "error": "Field 'crop_name' is required."
        }), 400

    market_name = data.get("market_name", "").strip() or None
    try:
        days_ahead = int(data.get("days_ahead", 7))
        if days_ahead not in [7, 14, 30]:
            days_ahead = 7
    except (ValueError, TypeError):
        days_ahead = 7

    predictor = get_price_predictor()

    try:
        forecast = predictor.predict_future_prices(
            crop_name=crop_name,
            market_name=market_name,
            days_ahead=days_ahead
        )
        return jsonify({
            "success": True,
            "data": forecast
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "error": str(ve)}), 404
    except Exception as e:
        return jsonify({"success": False, "error": f"Prediction failed: {str(e)}"}), 500

if __name__ == "__main__":
    port = int(os.environ.get("AI_PORT", 5001))
    print(f"[AgriConnect AI] Microservice active on http://127.0.0.1:{port} (http://localhost:{port})")
    app.run(host="0.0.0.0", port=port, debug=False)

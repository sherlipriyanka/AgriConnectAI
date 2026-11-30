"""Market intelligence routes for APMC mandi rates, price comparisons, trends, and voice translation."""

from flask import Blueprint, jsonify, request
from app.services import market_service

market_bp = Blueprint("market", __name__)


@market_bp.get("/mandi-prices")
def get_mandi_prices():
    """Retrieve APMC mandi market price records from Agmarknet/eNAM with multi-filter search.

    Query Parameters:
        commodity (str): Filter by crop name (e.g., 'Wheat', 'Onion').
        state (str): Filter by state (e.g., 'Punjab', 'Maharashtra').
        district (str): Filter by district.
        limit (int): Max records (default: 50).
    """
    commodity = request.args.get("commodity")
    state = request.args.get("state")
    district = request.args.get("district")
    limit = request.args.get("limit", 50, type=int)

    response, status = market_service.get_mandi_prices(commodity, state, district, limit)
    return jsonify(response), status


@market_bp.post("/compare")
def compare_price():
    """Compare a farmer's crop listing price against prevailing APMC mandi rates.

    Request Body:
        crop_name (str): Crop commodity title (required).
        listing_price (float): Proposed selling price per quintal in INR (required).
        state (str): State of harvest (optional).
        district (str): District of harvest (optional).
    """
    payload = request.get_json(silent=True) or {}

    crop_name = payload.get("crop_name")
    listing_price = payload.get("listing_price")
    state = payload.get("state")
    district = payload.get("district")

    response, status = market_service.compare_price_with_mandi(crop_name, listing_price, state, district)
    return jsonify(response), status


@market_bp.get("/trends/<string:commodity>")
def get_trends(commodity: str):
    """Retrieve historical time-series price curves and statistical metrics for a commodity.

    URL Parameters:
        commodity (str): Name of crop commodity.

    Query Parameters:
        days (int): Time-series window in days (7 to 90, default 30).
    """
    days = request.args.get("days", 30, type=int)
    response, status = market_service.get_price_trends(commodity, days)
    return jsonify(response), status


@market_bp.post("/voice-translate")
def voice_translate():
    """Translate agricultural advisory text into Indian regional languages and configure voice TTS speech.

    Request Body:
        text (str): English source text (required).
        target_language (str): Target language code ('hi', 'pa', 'kn', 'te', 'ta', 'mr', 'bn', 'gu', 'en').
    """
    payload = request.get_json(silent=True) or {}

    text = payload.get("text")
    target_language = payload.get("target_language", "hi")

    response, status = market_service.translate_and_format_voice(text, target_language)
    return jsonify(response), status

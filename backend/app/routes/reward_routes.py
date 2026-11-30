"""Farmer rewards routes for loyalty points, tier progression, and voucher redemption."""

from flask import Blueprint, g, jsonify, request
from app.services import reward_service
from app.utils.decorators import role_required

reward_bp = Blueprint("rewards", __name__)


@reward_bp.get("/")
@reward_bp.get("/my-rewards")
@role_required("farmer")
def get_my_rewards():
    """Retrieve loyalty points balance, tier progression, and history for the authenticated farmer.

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    farmer_id = g.current_user.id
    response, status = reward_service.get_farmer_rewards_summary(farmer_id)
    return jsonify(response), status


@reward_bp.post("/redeem")
@role_required("farmer")
def redeem_points():
    """Redeem loyalty points for partner discounts, fertilizer vouchers, or transport subsidies.

    Request Body:
        points (int): Number of points to redeem (minimum 50, required).
        category (str): Optional perk category ('fertilizer_discount', 'transport_voucher', 'equipment_rental').

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    farmer_id = g.current_user.id
    payload = request.get_json(silent=True) or {}

    points = payload.get("points")
    category = payload.get("category")

    response, status = reward_service.redeem_farmer_points(farmer_id, points, category)
    return jsonify(response), status

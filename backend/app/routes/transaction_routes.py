"""Transaction routes for trade history, digital receipts, and delivery tracking."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from app.services import transaction_service

transaction_bp = Blueprint("transactions", __name__)


@transaction_bp.get("/")
@jwt_required()
def list_transactions():
    """Retrieve transaction history for the authenticated user.

    Farmers see sales; buyers see purchases.

    Requires:
        Authorization: Bearer <token>
    """
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    role = claims.get("role", "farmer")

    response, status = transaction_service.get_user_transactions(user_id, role)
    return jsonify(response), status


@transaction_bp.get("/<int:transaction_id>")
@jwt_required()
def get_transaction(transaction_id: int):
    """Retrieve complete transaction details and digital receipt.

    Requires:
        Authorization: Bearer <token> (must be buyer or farmer on trade)
    """
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    role = claims.get("role", "farmer")

    response, status = transaction_service.get_transaction_by_id(transaction_id, user_id, role)
    return jsonify(response), status


@transaction_bp.patch("/<int:transaction_id>/delivery")
@jwt_required()
def update_delivery(transaction_id: int):
    """Update shipment/delivery fulfillment status.

    Request Body:
        delivery_status (str): 'pending', 'in_transit', 'delivered', 'cancelled' (required)

    Requires:
        Authorization: Bearer <token> (buyer or farmer)
    """
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    role = claims.get("role", "farmer")

    payload = request.get_json(silent=True) or {}
    new_status = payload.get("delivery_status")

    response, status = transaction_service.update_delivery_status(transaction_id, user_id, role, new_status)
    return jsonify(response), status

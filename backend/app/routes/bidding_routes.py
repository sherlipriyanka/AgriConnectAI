"""Competitive bidding route controller for placing bids, order book discovery, and bid management."""

from flask import Blueprint, g, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from app.services import bidding_service
from app.utils.decorators import role_required

bidding_bp = Blueprint("bidding", __name__)


@bidding_bp.post("/")
@role_required("buyer")
def place_bid():
    """Place a competitive bid on an available crop listing.

    Request Body:
        crop_id (int): Target crop ID (required)
        bid_price_per_unit (float): Price offered per unit (required, > 0)
        quantity (float): Requested quantity (required, > 0)
        delivery_requirements (str): Delivery/quality conditions (optional)
        delivery_date (str): Proposed delivery date 'YYYY-MM-DD' (optional)

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    payload = request.get_json(silent=True) or {}
    response, status = bidding_service.place_bid(g.current_user.id, payload)
    return jsonify(response), status


@bidding_bp.get("/my-bids")
@role_required("buyer")
def get_my_bids():
    """Retrieve all bids placed by the authenticated buyer.

    Query Parameters:
        status (str): Optional filter ('pending', 'accepted', 'rejected', 'cancelled', 'all')

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    status_filter = request.args.get("status")
    response, status = bidding_service.get_my_bids(g.current_user.id, status_filter)
    return jsonify(response), status


@bidding_bp.get("/crop/<int:crop_id>")
@jwt_required()
def get_crop_bids(crop_id: int):
    """Retrieve all competitive bids placed on a specific crop listing.

    Displays order book depth with highest bids ranked first.
    For farmers, only the owner can access this view.

    Requires:
        Authorization: Bearer <token>
    """
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    user_role = claims.get("role", "buyer")

    response, status = bidding_service.get_bids_for_crop(crop_id, user_id, user_role)
    return jsonify(response), status


@bidding_bp.get("/incoming")
@role_required("farmer")
def get_incoming_bids():
    """Retrieve all incoming bids received across all crops listed by the authenticated farmer.

    Query Parameters:
        status (str): Optional filter ('pending', 'accepted', 'rejected', 'all')

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    status_filter = request.args.get("status")
    response, status = bidding_service.get_incoming_bids_for_farmer(g.current_user.id, status_filter)
    return jsonify(response), status


@bidding_bp.put("/<int:bid_id>")
@role_required("buyer")
def update_bid(bid_id: int):
    """Increase or update a pending bid to compete with rival buyers.

    Request Body:
        bid_price_per_unit (float): New price offered (optional, > 0)
        quantity (float): New quantity requested (optional, > 0)
        delivery_requirements (str): Updated requirements (optional)
        delivery_date (str): Updated delivery date (optional)

    Requires:
        Authorization: Bearer <token> (buyer role and bid owner)
    """
    payload = request.get_json(silent=True) or {}
    response, status = bidding_service.update_bid(bid_id, g.current_user.id, payload)
    return jsonify(response), status


@bidding_bp.delete("/<int:bid_id>")
@role_required("buyer")
def cancel_bid(bid_id: int):
    """Cancel an active pending bid.

    Requires:
        Authorization: Bearer <token> (buyer role and bid owner)
    """
    response, status = bidding_service.cancel_bid(bid_id, g.current_user.id)
    return jsonify(response), status


@bidding_bp.post("/<int:bid_id>/accept")
@role_required("farmer")
def accept_bid_endpoint(bid_id: int):
    """Accept a pending bid as the crop listing farmer, initiating a confirmed direct transaction.

    Requires:
        Authorization: Bearer <token> (farmer role and listing owner)
    """
    from app.services import transaction_service
    payload = request.get_json(silent=True) or {}
    payment_status = payload.get("payment_status")
    response, status = transaction_service.accept_bid(bid_id, g.current_user.id, payment_status=payment_status)
    return jsonify(response), status


@bidding_bp.post("/<int:bid_id>/reject")
@role_required("farmer")
def reject_bid_endpoint(bid_id: int):
    """Reject a pending bid as the crop listing farmer.

    Request Body:
        reason (str): Optional reason for rejection

    Requires:
        Authorization: Bearer <token> (farmer role and listing owner)
    """
    from app.services import transaction_service
    payload = request.get_json(silent=True) or {}
    reason = payload.get("reason")
    response, status = transaction_service.reject_bid(bid_id, g.current_user.id, reason)
    return jsonify(response), status

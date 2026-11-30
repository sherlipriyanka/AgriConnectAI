"""Profile routes for farmer and buyer profile management and public trading cards."""

from flask import Blueprint, g, jsonify, request
from flask_jwt_extended import jwt_required
from app.services import profile_service
from app.utils.decorators import role_required

profile_bp = Blueprint("profile", __name__)


@profile_bp.get("/farmer")
@role_required("farmer")
def get_farmer_profile_endpoint():
    """Get the authenticated farmer's detailed profile.

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    response, status = profile_service.get_farmer_profile(g.current_user.id)
    return jsonify(response), status


@profile_bp.put("/farmer")
@role_required("farmer")
def update_farmer_profile_endpoint():
    """Update the authenticated farmer's profile.

    Request Body:
        full_name (str): optional
        phone (str): optional
        state (str): optional
        district (str): optional
        preferred_language (str): optional
        farm_size_acres (float): optional
        primary_crops (str): optional
        farming_experience_years (int): optional
        farming_type (str): optional
        village (str): optional
        taluk (str): optional
        address (str): optional
        upi_id (str): optional

    Requires:
        Authorization: Bearer <token> (farmer role)
    """
    payload = request.get_json(silent=True) or {}
    response, status = profile_service.update_farmer_profile(g.current_user.id, payload)
    return jsonify(response), status


@profile_bp.get("/buyer")
@role_required("buyer")
def get_buyer_profile_endpoint():
    """Get the authenticated buyer's detailed profile.

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    response, status = profile_service.get_buyer_profile(g.current_user.id)
    return jsonify(response), status


@profile_bp.put("/buyer")
@role_required("buyer")
def update_buyer_profile_endpoint():
    """Update the authenticated buyer's profile.

    Request Body:
        full_name (str): optional
        phone (str): optional
        state (str): optional
        district (str): optional
        preferred_language (str): optional
        business_name (str): optional
        business_type (str): optional ('wholesaler', 'retailer', 'processor', 'exporter', 'individual')
        gst_number (str): optional
        delivery_address (str): optional

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    payload = request.get_json(silent=True) or {}
    response, status = profile_service.update_buyer_profile(g.current_user.id, payload)
    return jsonify(response), status


@profile_bp.get("/user/<int:user_id>")
@jwt_required()
def get_public_profile_endpoint(user_id: int):
    """Retrieve public trading profile for any platform user (farmer or buyer).

    Requires:
        Authorization: Bearer <token>
    """
    response, status = profile_service.get_public_profile(user_id)
    return jsonify(response), status

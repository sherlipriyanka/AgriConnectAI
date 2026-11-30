"""Authentication routes for farmer and buyer registration, login, and profile retrieval."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.services import auth_service

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/register")
def register():
    """Register a new user (farmer or buyer).

    Request Body:
        full_name (str): Full name (required)
        email (str): Unique email address (required)
        phone (str): Unique 10+ digit phone number (required)
        password (str): At least 6 characters (required)
        role (str): 'farmer' or 'buyer' (default 'farmer')
        state (str): State / region (optional)
        district (str): District / city (optional)
        preferred_language (str): Preferred language code, e.g. 'hi', 'kn', 'en' (default 'en')

    Returns:
        JSON with success message, JWT access token, and user details (201 Created).
    """
    payload = request.get_json(silent=True) or {}
    response, status = auth_service.register_user(payload)
    return jsonify(response), status


@auth_bp.post("/login")
def login():
    """Authenticate a user using email or phone and password.

    Request Body:
        email (str) or phone (str) or identifier (str): User identifier (required)
        password (str): Account password (required)

    Returns:
        JSON with JWT access token and user profile data (200 OK).
    """
    payload = request.get_json(silent=True) or {}
    response, status = auth_service.login_user(payload)
    return jsonify(response), status


@auth_bp.get("/me")
@jwt_required()
def get_current_user_profile():
    """Get profile information for the currently authenticated user.

    Requires:
        Authorization: Bearer <access_token>

    Returns:
        JSON with user profile attributes (200 OK).
    """
    user_id = get_jwt_identity()
    try:
        user_id = int(user_id)
    except (ValueError, TypeError):
        pass

    response, status = auth_service.get_user_profile(user_id)
    return jsonify(response), status


@auth_bp.post("/send-otp")
def send_otp():
    """Generate and dispatch a real 4-digit OTP for phone number authentication.

    Request Body:
        mobile / phone (str): 10-digit mobile number (required)
        name (str): Full name (optional)
        role (str): 'farmer' or 'buyer' (optional)
        language (str): Preferred language (optional)

    Returns:
        JSON with dispatch message and otp_preview (200 OK).
    """
    payload = request.get_json(silent=True) or {}
    response, status = auth_service.send_otp(payload)
    return jsonify(response), status


@auth_bp.post("/verify-otp")
def verify_otp():
    """Verify OTP and authenticate or auto-register the user with real JWT token.

    Request Body:
        mobile / phone (str): 10-digit mobile number (required)
        otp (str): 4-digit verification code (required)
        name (str): Full name (optional)
        role (str): 'farmer' or 'buyer' (optional)

    Returns:
        JSON with JWT access token and user record (200 OK).
    """
    payload = request.get_json(silent=True) or {}
    response, status = auth_service.verify_otp(payload)
    return jsonify(response), status


"""Authentication service handling registration, login, and token generation."""

import re
from typing import Any, Dict, Tuple
from flask_jwt_extended import create_access_token
from app.extensions import db
from app.models.user import User

EMAIL_REGEX = re.compile(r"^[\w\.-]+@[\w\.-]+\.\w+$")


def register_user(data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Validate data and register a new user (farmer, buyer, or admin).

    Args:
        data: Request JSON containing full_name, email, phone, password, role,
            and optional location and preferred language.

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request payload must be a JSON object."}, 400

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")
    role = data.get("role", "farmer").strip().lower()
    state = data.get("state", "").strip() or None
    district = data.get("district", "").strip() or None
    preferred_language = data.get("preferred_language", "en").strip() or "en"

    # Validation
    if not full_name:
        return {"error": "Validation Error", "message": "Field 'full_name' is required."}, 400

    if not email or not EMAIL_REGEX.match(email):
        return {"error": "Validation Error", "message": "A valid 'email' address is required."}, 400

    digits_only_phone = re.sub(r"\D", "", phone)
    if not phone or len(digits_only_phone) < 10:
        return {
            "error": "Validation Error",
            "message": "A valid 'phone' number with at least 10 digits is required.",
        }, 400

    if not password or len(password) < 6:
        return {
            "error": "Validation Error",
            "message": "Field 'password' must be at least 6 characters long.",
        }, 400

    if role not in User.ALLOWED_ROLES:
        return {
            "error": "Validation Error",
            "message": f"Invalid role '{role}'. Allowed roles are: {sorted(list(User.ALLOWED_ROLES))}.",
        }, 400

    # Uniqueness checks
    if User.query.filter_by(email=email).first():
        return {
            "error": "Conflict",
            "message": "An account with this email address already exists.",
        }, 409

    if User.query.filter_by(phone=phone).first():
        return {
            "error": "Conflict",
            "message": "An account with this phone number already exists.",
        }, 409

    # Create new user
    new_user = User(
        full_name=full_name,
        email=email,
        phone=phone,
        role=role,
        state=state,
        district=district,
        preferred_language=preferred_language,
        is_active=True,
    )
    new_user.set_password(password)

    # Auto-initialize role-specific profile
    if role == "farmer":
        from app.models.profile import FarmerProfile
        new_user.farmer_profile = FarmerProfile(
            farm_size_acres=data.get("farm_size_acres"),
            primary_crops=data.get("primary_crops"),
            farming_experience_years=data.get("farming_experience_years"),
            farming_type=data.get("farming_type", "conventional"),
            village=data.get("village"),
            taluk=data.get("taluk"),
            address=data.get("address"),
            upi_id=data.get("upi_id"),
        )
    elif role == "buyer":
        from app.models.profile import BuyerProfile
        new_user.buyer_profile = BuyerProfile(
            business_name=data.get("business_name"),
            business_type=data.get("business_type", "retailer"),
            gst_number=data.get("gst_number"),
            delivery_address=data.get("delivery_address") or data.get("address"),
        )

    db.session.add(new_user)
    db.session.commit()

    # Gamification & Wallet initializations
    if role == "farmer":
        from app.services.reward_service import award_farmer_points
        award_farmer_points(
            new_user.id,
            50,
            "registration",
            "Welcome bonus for registering on AgriConnect AI",
        )
    elif role == "buyer":
        from app.services.wallet_service import get_or_create_wallet
        get_or_create_wallet(new_user.id)

    # Generate JWT token
    access_token = create_access_token(
        identity=str(new_user.id),
        additional_claims={
            "role": new_user.role,
            "email": new_user.email,
            "full_name": new_user.full_name,
        },
    )

    return (
        {
            "message": f"{role.capitalize()} registered successfully.",
            "access_token": access_token,
            "token_type": "Bearer",
            "user": new_user.to_dict(),
        },
        201,
    )


def login_user(data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Authenticate user by email or phone and password, returning a JWT token.

    Args:
        data: Request JSON containing identifier (or email/phone) and password.

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request payload must be a JSON object."}, 400

    identifier = (
        data.get("identifier")
        or data.get("email")
        or data.get("phone")
        or ""
    ).strip()
    password = data.get("password", "")

    if not identifier:
        return {
            "error": "Validation Error",
            "message": "Field 'email', 'phone', or 'identifier' is required.",
        }, 400

    if not password:
        return {"error": "Validation Error", "message": "Field 'password' is required."}, 400

    # Look up user by email or phone
    user = None
    if "@" in identifier:
        user = User.query.filter_by(email=identifier.lower()).first()
    else:
        user = User.query.filter_by(phone=identifier).first()
        if not user:
            # Fallback to search email in case identifier without @ is an email format
            user = User.query.filter_by(email=identifier.lower()).first()

    if not user or not user.check_password(password):
        return {
            "error": "Unauthorized",
            "message": "Invalid email/phone or password.",
        }, 401

    if not user.is_active:
        return {
            "error": "Forbidden",
            "message": "Your account has been deactivated. Please contact support.",
        }, 403

    # Generate JWT token
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "email": user.email,
            "full_name": user.full_name,
        },
    )

    return (
        {
            "message": "Login successful.",
            "access_token": access_token,
            "token_type": "Bearer",
            "user": user.to_dict(),
        },
        200,
    )


def get_user_profile(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve the profile data for an authenticated user.

    Args:
        user_id: The primary key of the user.

    Returns:
        Tuple of (response_dict, status_code).
    """
    user = db.session.get(User, user_id)
    if not user:
        return {"error": "Not Found", "message": "User account was not found."}, 404

    return {"user": user.to_dict()}, 200

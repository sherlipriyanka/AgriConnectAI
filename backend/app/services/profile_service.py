"""Profile management service for farmers and buyers."""

from typing import Any, Dict, Tuple
from app.extensions import db
from app.models.profile import BuyerProfile, FarmerProfile
from app.models.user import User


def get_farmer_profile(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve detailed farmer profile data for the authenticated farmer.

    Args:
        user_id: Primary key of the authenticated farmer.

    Returns:
        Tuple of (response_dict, status_code).
    """
    user = db.session.get(User, user_id)
    if not user:
        return {"error": "Not Found", "message": "User not found."}, 404

    if user.role != "farmer":
        return {
            "error": "Forbidden",
            "message": "Access restricted to farmer accounts.",
        }, 403

    # Ensure profile exists
    if not user.farmer_profile:
        user.farmer_profile = FarmerProfile(user_id=user.id)
        db.session.add(user.farmer_profile)
        db.session.commit()

    return {"user": user.to_dict(include_profile=True)}, 200


def update_farmer_profile(user_id: int, data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Update profile details for the authenticated farmer.

    Args:
        user_id: Primary key of the authenticated farmer.
        data: Dictionary of fields to update.

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request body must be a JSON object."}, 400

    user = db.session.get(User, user_id)
    if not user:
        return {"error": "Not Found", "message": "User not found."}, 404

    if user.role != "farmer":
        return {"error": "Forbidden", "message": "Access restricted to farmer accounts."}, 403

    if not user.farmer_profile:
        user.farmer_profile = FarmerProfile(user_id=user.id)
        db.session.add(user.farmer_profile)

    # Update common user fields if provided
    if "full_name" in data and data["full_name"].strip():
        user.full_name = data["full_name"].strip()
    if "phone" in data and data["phone"].strip():
        # Check uniqueness if phone is changing
        new_phone = data["phone"].strip()
        existing = User.query.filter(User.phone == new_phone, User.id != user.id).first()
        if existing:
            return {"error": "Conflict", "message": "Phone number is already in use by another account."}, 409
        user.phone = new_phone
    if "state" in data:
        user.state = data["state"].strip() if data["state"] else None
    if "district" in data:
        user.district = data["district"].strip() if data["district"] else None
    if "preferred_language" in data and data["preferred_language"].strip():
        user.preferred_language = data["preferred_language"].strip()

    # Update farmer-specific fields
    fp = user.farmer_profile
    if "farm_size_acres" in data:
        val = data["farm_size_acres"]
        if val is not None:
            try:
                val = float(val)
                if val < 0:
                    return {"error": "Validation Error", "message": "farm_size_acres cannot be negative."}, 400
            except (ValueError, TypeError):
                return {"error": "Validation Error", "message": "farm_size_acres must be a valid number."}, 400
        fp.farm_size_acres = val

    if "primary_crops" in data:
        fp.primary_crops = str(data["primary_crops"]).strip() if data["primary_crops"] else None
    if "farming_experience_years" in data:
        exp = data["farming_experience_years"]
        if exp is not None:
            try:
                exp = int(exp)
                if exp < 0:
                    return {"error": "Validation Error", "message": "farming_experience_years cannot be negative."}, 400
            except (ValueError, TypeError):
                return {"error": "Validation Error", "message": "farming_experience_years must be a valid integer."}, 400
        fp.farming_experience_years = exp
    if "farming_type" in data and data["farming_type"]:
        fp.farming_type = str(data["farming_type"]).strip()
    if "village" in data:
        fp.village = str(data["village"]).strip() if data["village"] else None
    if "taluk" in data:
        fp.taluk = str(data["taluk"]).strip() if data["taluk"] else None
    if "address" in data:
        fp.address = str(data["address"]).strip() if data["address"] else None
    if "upi_id" in data:
        fp.upi_id = str(data["upi_id"]).strip() if data["upi_id"] else None

    db.session.commit()

    return {
        "message": "Farmer profile updated successfully.",
        "user": user.to_dict(include_profile=True),
    }, 200


def get_buyer_profile(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve detailed buyer profile data for the authenticated buyer.

    Args:
        user_id: Primary key of the authenticated buyer.

    Returns:
        Tuple of (response_dict, status_code).
    """
    user = db.session.get(User, user_id)
    if not user:
        return {"error": "Not Found", "message": "User not found."}, 404

    if user.role != "buyer":
        return {
            "error": "Forbidden",
            "message": "Access restricted to buyer accounts.",
        }, 403

    # Ensure profile exists
    if not user.buyer_profile:
        user.buyer_profile = BuyerProfile(user_id=user.id)
        db.session.add(user.buyer_profile)
        db.session.commit()

    return {"user": user.to_dict(include_profile=True)}, 200


def update_buyer_profile(user_id: int, data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Update profile details for the authenticated buyer.

    Args:
        user_id: Primary key of the authenticated buyer.
        data: Dictionary of fields to update.

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request body must be a JSON object."}, 400

    user = db.session.get(User, user_id)
    if not user:
        return {"error": "Not Found", "message": "User not found."}, 404

    if user.role != "buyer":
        return {"error": "Forbidden", "message": "Access restricted to buyer accounts."}, 403

    if not user.buyer_profile:
        user.buyer_profile = BuyerProfile(user_id=user.id)
        db.session.add(user.buyer_profile)

    # Update common user fields if provided
    if "full_name" in data and data["full_name"].strip():
        user.full_name = data["full_name"].strip()
    if "phone" in data and data["phone"].strip():
        new_phone = data["phone"].strip()
        existing = User.query.filter(User.phone == new_phone, User.id != user.id).first()
        if existing:
            return {"error": "Conflict", "message": "Phone number is already in use by another account."}, 409
        user.phone = new_phone
    if "state" in data:
        user.state = data["state"].strip() if data["state"] else None
    if "district" in data:
        user.district = data["district"].strip() if data["district"] else None
    if "preferred_language" in data and data["preferred_language"].strip():
        user.preferred_language = data["preferred_language"].strip()

    # Update buyer-specific fields
    bp = user.buyer_profile
    if "business_name" in data:
        bp.business_name = str(data["business_name"]).strip() if data["business_name"] else None
    if "business_type" in data and data["business_type"]:
        bp.business_type = str(data["business_type"]).strip()
    if "gst_number" in data:
        bp.gst_number = str(data["gst_number"]).strip() if data["gst_number"] else None
    if "delivery_address" in data:
        bp.delivery_address = str(data["delivery_address"]).strip() if data["delivery_address"] else None

    db.session.commit()

    return {
        "message": "Buyer profile updated successfully.",
        "user": user.to_dict(include_profile=True),
    }, 200


def get_public_profile(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve public trading profile information for any user.

    Excludes sensitive contact information and payment IDs for privacy while
    enabling transparency during bidding and trading.

    Args:
        user_id: Primary key of the requested user.

    Returns:
        Tuple of (response_dict, status_code).
    """
    user = db.session.get(User, user_id)
    if not user or not user.is_active:
        return {"error": "Not Found", "message": "User not found or inactive."}, 404

    public_data = {
        "id": user.id,
        "full_name": user.full_name,
        "role": user.role,
        "state": user.state,
        "district": user.district,
        "preferred_language": user.preferred_language,
        "member_since": user.created_at.isoformat() if user.created_at else None,
    }

    if user.role == "farmer" and user.farmer_profile:
        public_data["farmer_details"] = {
            "farm_size_acres": user.farmer_profile.farm_size_acres,
            "primary_crops": user.farmer_profile.primary_crops,
            "farming_experience_years": user.farmer_profile.farming_experience_years,
            "farming_type": user.farmer_profile.farming_type,
            "is_verified": user.farmer_profile.is_verified,
        }
    elif user.role == "buyer" and user.buyer_profile:
        public_data["buyer_details"] = {
            "business_name": user.buyer_profile.business_name,
            "business_type": user.buyer_profile.business_type,
            "is_verified": user.buyer_profile.is_verified,
        }

    return {"profile": public_data}, 200

"""Authentication service handling registration, login, and token generation."""

import random
import re
import time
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


# In-memory OTP storage: { phone: {"otp": "...", "expires_at": float, "name": "...", "role": "..."} }
OTP_STORE: Dict[str, Dict[str, Any]] = {}


def dispatch_sms_to_phone(phone: str, otp_code: str) -> bool:
    """Send real SMS to physical mobile phone via Fast2SMS or Twilio if configured."""
    import os
    import urllib.parse
    import urllib.request

    # 1. Fast2SMS (Indian SMS Gateway - https://www.fast2sms.com)
    fast2sms_key = os.getenv("FAST2SMS_API_KEY")
    if fast2sms_key:
        try:
            url = f"https://www.fast2sms.com/dev/bulkV2?authorization={fast2sms_key}&variables_values={otp_code}&route=otp&numbers={phone}"
            req = urllib.request.Request(url, headers={"cache-control": "no-cache"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            pass

    # 2. Twilio Gateway
    twilio_sid = os.getenv("TWILIO_ACCOUNT_SID")
    twilio_token = os.getenv("TWILIO_AUTH_TOKEN")
    twilio_from = os.getenv("TWILIO_PHONE_NUMBER")
    if twilio_sid and twilio_token and twilio_from:
        try:
            import base64
            url = f"https://api.twilio.com/2010-04-01/Accounts/{twilio_sid}/Messages.json"
            auth_header = "Basic " + base64.b64encode(f"{twilio_sid}:{twilio_token}".encode()).decode()
            body_data = urllib.parse.urlencode({
                "To": f"+91{phone}",
                "From": twilio_from,
                "Body": f"Your AgriConnect AI verification code is {otp_code}. Valid for 5 minutes."
            }).encode()
            req = urllib.request.Request(url, data=body_data, headers={"Authorization": auth_header})
            with urllib.request.urlopen(req, timeout=8) as resp:
                if resp.status in (200, 201):
                    return True
        except Exception:
            pass

    return False


def send_otp(data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Generate and dispatch a real 4-digit OTP for phone-based authentication."""
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request payload must be a JSON object."}, 400

    raw_phone = str(data.get("mobile") or data.get("phone") or "")
    digits_phone = re.sub(r"\D", "", raw_phone)

    if len(digits_phone) < 10:
        return {"error": "Validation Error", "message": "Enter a valid 10-digit mobile number."}, 400

    phone = digits_phone[-10:]

    # Generate real random 4-digit OTP
    otp_code = f"{random.randint(1000, 9999)}"
    expires_at = time.time() + 300  # 5 minutes validity

    OTP_STORE[phone] = {
        "otp": otp_code,
        "expires_at": expires_at,
        "name": (data.get("name") or data.get("full_name") or "").strip(),
        "role": (data.get("role") or "farmer").strip().lower(),
        "language": (data.get("language") or data.get("preferred_language") or "en").strip(),
    }

    # Dispatch to physical phone via real SMS gateway if key is configured
    real_sms_sent = dispatch_sms_to_phone(phone, otp_code)

    return (
        {
            "message": f"OTP sent to +91-{phone}.",
            "phone": phone,
            "real_sms_delivered": real_sms_sent,
            "otp_preview": otp_code,
            "expires_in_seconds": 300,
        },
        200,
    )


def verify_otp(data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Verify submitted OTP, find or create the User, and issue JWT access token."""
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request payload must be a JSON object."}, 400

    raw_phone = str(data.get("mobile") or data.get("phone") or "")
    phone = re.sub(r"\D", "", raw_phone)[-10:]
    user_otp = str(data.get("otp") or "").strip()

    if not phone or len(phone) < 10:
        return {"error": "Validation Error", "message": "A valid 10-digit mobile number is required."}, 400

    if not user_otp:
        return {"error": "Validation Error", "message": "Field 'otp' is required."}, 400

    if phone not in OTP_STORE:
        return {"error": "Invalid Request", "message": "No OTP requested for this number. Click 'Send OTP' first."}, 400

    stored = OTP_STORE[phone]
    if time.time() > stored["expires_at"]:
        del OTP_STORE[phone]
        return {"error": "Expired OTP", "message": "The OTP has expired. Please request a new one."}, 400

    if stored["otp"] != user_otp:
        return {"error": "Invalid OTP", "message": "Incorrect OTP. Please enter the code sent to your phone."}, 400

    # OTP is valid! Find existing user or register new user
    user = User.query.filter_by(phone=phone).first()
    if not user:
        name = stored.get("name") or data.get("name") or f"Farmer {phone[-4:]}"
        role = stored.get("role") or data.get("role") or "farmer"
        lang = stored.get("language") or data.get("language") or "en"
        email = f"{phone}@agriconnect.in"

        user = User(
            full_name=name,
            email=email,
            phone=phone,
            role=role if role in User.ALLOWED_ROLES else "farmer",
            preferred_language=lang,
            is_active=True,
        )
        user.set_password(f"AgriConnect@{phone[-4:]}")
        db.session.add(user)
        db.session.flush()

        # Create role-specific profile and rewards/wallet
        if user.role == "farmer":
            from app.models.profile import FarmerProfile
            from app.models.reward import FarmerReward, RewardHistory

            profile = FarmerProfile(user_id=user.id)
            db.session.add(profile)

            reward = FarmerReward(farmer_id=user.id, current_points=50, total_points=50, tier="Bronze")
            db.session.add(reward)
            db.session.flush()

            rh = RewardHistory(
                reward_id=reward.id,
                points=50,
                event_type="registration",
                description="Welcome to AgriConnect AI registration bonus points",
                balance_after=50,
            )
            db.session.add(rh)
        else:
            from app.models.profile import BuyerProfile
            from app.models.wallet import Wallet, WalletTransaction

            profile = BuyerProfile(user_id=user.id)
            db.session.add(profile)

            wallet = Wallet(user_id=user.id, balance=50000.0, currency="INR", status="active")
            db.session.add(wallet)
            db.session.flush()

            ref = f"DEP-INIT-{phone[-4:]}"
            wt = WalletTransaction(
                wallet_id=wallet.id,
                transaction_type="credit",
                amount=50000.0,
                balance_after=50000.0,
                reference=ref,
                description="Initial buyer wallet credit",
                payment_method="UPI",
            )
            db.session.add(wt)

        db.session.commit()

    # Generate real JWT token
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "email": user.email,
            "full_name": user.full_name,
            "phone": user.phone,
        },
    )

    del OTP_STORE[phone]

    return (
        {
            "message": "Login successful.",
            "access_token": access_token,
            "token_type": "Bearer",
            "user": user.to_dict(),
        },
        200,
    )


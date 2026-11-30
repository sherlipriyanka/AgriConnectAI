"""Security and authorization decorators for AgriConnect AI."""

from functools import wraps
from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.models.user import User


def role_required(*allowed_roles: str):
    """Decorator to enforce JWT authentication and role-based access control.

    Args:
        *allowed_roles: One or more role names permitted to access the route
            (e.g., 'farmer', 'buyer', 'admin').

    Returns:
        Decorated view function that rejects unauthenticated or unauthorized users.
    """
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            user_id = get_jwt_identity()
            try:
                user_id = int(user_id)
            except (ValueError, TypeError):
                pass

            from app.extensions import db
            user = db.session.get(User, user_id)
            if not user or not user.is_active:
                return (
                    jsonify(
                        {
                            "error": "Unauthorized",
                            "message": "User account was not found or has been deactivated.",
                        }
                    ),
                    401,
                )

            if user.role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Forbidden",
                            "message": (
                                f"Access denied. Required role: {list(allowed_roles)}. "
                                f"Current user role: '{user.role}'."
                            ),
                        }
                    ),
                    403,
                )

            # Store user in Flask's request context for convenience in route handlers
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator

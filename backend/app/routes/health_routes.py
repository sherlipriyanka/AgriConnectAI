"""Health check and platform status routes for AgriConnect AI."""

from datetime import datetime, timezone
from flask import Blueprint, jsonify
from app.database import check_db_connection

health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
def health_check():
    """Health check endpoint to verify backend API and database connectivity."""
    db_connected = check_db_connection()
    is_healthy = db_connected

    response_data = {
        "status": "ok" if is_healthy else "degraded",
        "service": "AgriConnect AI Backend",
        "message": (
            "AgriConnect AI backend service is online and healthy."
            if is_healthy
            else "AgriConnect AI service is running with degraded database connectivity."
        ),
        "database": "connected" if db_connected else "disconnected",
        "phase": "Phase 11 - Production Ready",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    status_code = 200 if is_healthy else 503
    return jsonify(response_data), status_code


@health_bp.get("/version")
def version_check():
    """API version and platform information."""
    return (
        jsonify(
            {
                "platform": "AgriConnect AI",
                "title": "An Intelligent Farmer-to-Market Direct Trading and Bidding Platform",
                "version": "1.0.0",
                "api_prefix": "/api",
            }
        ),
        200,
    )

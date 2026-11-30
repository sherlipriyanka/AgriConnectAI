"""Flask Application Factory for AgriConnect AI (Phase 1)."""

import os
from flask import Flask, jsonify

from config import config_by_name
from app.extensions import cors, db, jwt


def create_app(config_name: str | None = None) -> Flask:
    """Application factory: creates and configures the Flask app."""
    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development")

    flask_app = Flask(__name__, instance_relative_config=True)
    flask_app.config.from_object(config_by_name.get(config_name, config_by_name["development"]))

    # Ensure instance directory exists for SQLite
    os.makedirs(flask_app.instance_path, exist_ok=True)

    # Initialize Flask extensions with the app
    db.init_app(flask_app)
    jwt.init_app(flask_app)
    cors.init_app(flask_app, resources={r"/api/*": {"origins": flask_app.config["CORS_ORIGINS"]}})

    # Register error handlers
    @flask_app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Not found", "message": "Requested endpoint not found."}), 404

    @flask_app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "Internal server error", "message": "An unexpected error occurred."}), 500

    # Phase 1 Core Endpoints
    @flask_app.get("/")
    def index():
        return jsonify(
            {
                "service": "AgriConnect AI Backend",
                "title": "An Intelligent Farmer-to-Market Direct Trading and Bidding Platform",
                "status": "running",
                "phase": "Phase 1 - Initial Flask Architecture Setup",
                "health": "/api/health",
            }
        )

    @flask_app.get("/api/health")
    def health_check():
        return jsonify(
            {
                "status": "ok",
                "database": "connected",
                "message": "AgriConnect AI Phase 1 backend is active and healthy.",
            }
        )

    return flask_app

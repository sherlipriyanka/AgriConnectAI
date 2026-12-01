"""Application Factory for AgriConnect AI Backend.

Constructs and configures the Flask application instance using configurations,
initializes extensions, registers blueprints, registers CLI commands, and defines
consistent JSON error handlers across the entire API.
"""

import os
import click
from flask import Flask, jsonify, send_from_directory
from config import config_by_name
from app.extensions import cors, db, jwt
from app.routes.ai_routes import ai_bp
from app.routes.auth_routes import auth_bp
from app.routes.bidding_routes import bidding_bp
from app.routes.crop_routes import crop_bp
from app.routes.health_routes import health_bp
from app.routes.market_routes import market_bp
from app.routes.profile_routes import profile_bp
from app.routes.reward_routes import reward_bp
from app.routes.transaction_routes import transaction_bp
from app.routes.wallet_routes import wallet_bp
from app.database import init_db as db_init, reset_db as db_reset
from app.models import (  # Ensures all models are loaded
    AIChatMessage,
    AIChatSession,
    BaseModel,
    Bid,
    BidHistory,
    BuyerProfile,
    CropImage,
    CropListing,
    FarmerProfile,
    FarmerReward,
    MandiPriceRecord,
    RewardHistory,
    Transaction,
    User,
    Wallet,
    WalletTransaction,
)


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure a Flask application instance.

    Args:
        config_name: The configuration environment name ('development',
            'testing', 'production'). If None, reads from FLASK_ENV environment
            variable, defaulting to 'development'.

    Returns:
        Flask: The configured Flask application instance.
    """
    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development").lower()

    flask_app = Flask(__name__, instance_relative_config=True)

    # Load configuration
    config_class = config_by_name.get(config_name, config_by_name["development"])
    flask_app.config.from_object(config_class)

    # Ensure instance and upload directories exist
    os.makedirs(flask_app.instance_path, exist_ok=True)
    if "UPLOAD_FOLDER" in flask_app.config and flask_app.config["UPLOAD_FOLDER"]:
        os.makedirs(flask_app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Initialize extensions
    db.init_app(flask_app)
    jwt.init_app(flask_app)
    cors.init_app(
        flask_app,
        resources={r"/*": {"origins": flask_app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    # Configure JWT error handlers for clean JSON responses
    @jwt.unauthorized_loader
    def unauthorized_callback(reason):
        return (
            jsonify(
                {
                    "error": "Unauthorized",
                    "message": "Missing Authorization Header. Please include 'Authorization: Bearer <token>'.",
                    "details": reason,
                }
            ),
            401,
        )

    @jwt.invalid_token_loader
    def invalid_token_callback(reason):
        return (
            jsonify(
                {
                    "error": "Unauthorized",
                    "message": "The provided token is invalid or malformed.",
                    "details": reason,
                }
            ),
            401,
        )

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return (
            jsonify(
                {
                    "error": "Unauthorized",
                    "message": "The token has expired. Please log in again.",
                }
            ),
            401,
        )

    # Automatically create database tables within application context (Dev / Prod)
    with flask_app.app_context():
        db.create_all()
        if config_name == "production" and User.query.first() is None:
            try:
                from seed_demo_data import seed_database

                seed_database(app=flask_app, reset=False)
            except Exception as exc:
                flask_app.logger.warning("Auto-seed skipped: %s", exc)

    # Register blueprints
    flask_app.register_blueprint(health_bp, url_prefix="/api")
    flask_app.register_blueprint(auth_bp, url_prefix="/api/auth")
    flask_app.register_blueprint(profile_bp, url_prefix="/api/profile")
    flask_app.register_blueprint(crop_bp, url_prefix="/api/crops")
    flask_app.register_blueprint(bidding_bp, url_prefix="/api/bids")
    flask_app.register_blueprint(transaction_bp, url_prefix="/api/transactions")
    flask_app.register_blueprint(reward_bp, url_prefix="/api/rewards")
    flask_app.register_blueprint(wallet_bp, url_prefix="/api/wallet")
    flask_app.register_blueprint(ai_bp, url_prefix="/api/ai")
    flask_app.register_blueprint(market_bp, url_prefix="/api/market")

    # Register CLI commands for database management
    @flask_app.cli.command("init-db")
    def init_db_command():
        """Initialize all database tables."""
        db_init(flask_app)
        click.echo("Initialized the database tables successfully.")

    @flask_app.cli.command("reset-db")
    def reset_db_command():
        """Reset the database (drops and recreates all tables)."""
        db_reset(flask_app)
        click.echo("Reset the database successfully.")

    dist_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "dist"))
    serve_spa = (config_name == "production") and os.path.isfile(os.path.join(dist_dir, "index.html"))

    # Root welcome & discovery endpoint (or built React SPA in production)
    @flask_app.get("/")
    def index():
        if serve_spa:
            return send_from_directory(dist_dir, "index.html")
        return (
            jsonify(
                {
                    "platform": "AgriConnect AI",
                    "title": "An Intelligent Farmer-to-Market Direct Trading and Bidding Platform",
                    "status": "online",
                    "version": "1.0.0",
                    "phase": "Phase 11 - Production Ready",
                    "documentation": {
                        "health_check": "/api/health",
                        "version": "/api/version",
                        "auth": {
                            "register": "POST /api/auth/register",
                            "login": "POST /api/auth/login",
                            "profile": "GET /api/auth/me",
                        },
                        "profiles": {
                            "farmer": "GET/PUT /api/profile/farmer",
                            "buyer": "GET/PUT /api/profile/buyer",
                            "public_user": "GET /api/profile/user/<id>",
                        },
                        "crops": {
                            "browse": "GET /api/crops",
                            "create": "POST /api/crops",
                            "my_listings": "GET /api/crops/my-listings",
                            "detail": "GET /api/crops/<id>",
                            "update": "PUT /api/crops/<id>",
                            "delete": "DELETE /api/crops/<id>",
                            "upload_images": "POST /api/crops/<id>/images",
                        },
                        "bidding": {
                            "place_bid": "POST /api/bids",
                            "my_bids": "GET /api/bids/my-bids",
                            "crop_bids": "GET /api/bids/crop/<crop_id>",
                            "incoming_bids": "GET /api/bids/incoming",
                            "update_bid": "PUT /api/bids/<bid_id>",
                            "cancel_bid": "DELETE /api/bids/<bid_id>",
                            "accept_bid": "POST /api/bids/<bid_id>/accept",
                            "reject_bid": "POST /api/bids/<bid_id>/reject",
                        },
                        "transactions": {
                            "my_transactions": "GET /api/transactions",
                            "transaction_detail": "GET /api/transactions/<id>",
                            "update_delivery": "PATCH /api/transactions/<id>/delivery",
                        },
                        "rewards": {
                            "my_rewards": "GET /api/rewards",
                            "redeem_points": "POST /api/rewards/redeem",
                        },
                        "wallet": {
                            "balance": "GET /api/wallet",
                            "deposit": "POST /api/wallet/deposit",
                            "transactions": "GET /api/wallet/transactions",
                            "pay_order": "POST /api/wallet/pay",
                        },
                        "ai": {
                            "chat": "POST /api/ai/chat",
                            "pricing_advice": "POST /api/ai/pricing-advice",
                            "crop_health": "POST /api/ai/crop-health",
                            "sessions": "GET /api/ai/sessions",
                            "session_transcript": "GET /api/ai/sessions/<id>",
                            "delete_session": "DELETE /api/ai/sessions/<id>",
                        },
                        "market": {
                            "mandi_prices": "GET /api/market/mandi-prices",
                            "compare_price": "POST /api/market/compare",
                            "price_trends": "GET /api/market/trends/<commodity>",
                            "voice_translate": "POST /api/market/voice-translate",
                        },
                    },
                }
            ),
            200,
        )

    if serve_spa:

        @flask_app.get("/<path:req_path>")
        def serve_spa_routes(req_path):
            if req_path == "api" or req_path.startswith("api/"):
                return (
                    jsonify(
                        {
                            "error": "Not Found",
                            "message": "The requested API endpoint was not found.",
                        }
                    ),
                    404,
                )
            full_path = os.path.join(dist_dir, req_path)
            if os.path.isfile(full_path):
                return send_from_directory(dist_dir, req_path)
            return send_from_directory(dist_dir, "index.html")

    # JSON Error Handlers for consistent API responses
    @flask_app.errorhandler(400)
    def bad_request(error):
        return (
            jsonify(
                {
                    "error": "Bad Request",
                    "message": getattr(error, "description", "The request was invalid or cannot be served."),
                }
            ),
            400,
        )

    @flask_app.errorhandler(404)
    def not_found(error):
        return (
            jsonify(
                {
                    "error": "Not Found",
                    "message": getattr(error, "description", "The requested endpoint or resource was not found."),
                }
            ),
            404,
        )

    @flask_app.errorhandler(405)
    def method_not_allowed(error):
        return (
            jsonify(
                {
                    "error": "Method Not Allowed",
                    "message": getattr(error, "description", "The HTTP method is not allowed for the requested URL."),
                }
            ),
            405,
        )

    @flask_app.errorhandler(500)
    def internal_server_error(error):
        return (
            jsonify(
                {
                    "error": "Internal Server Error",
                    "message": "An unexpected error occurred on the server.",
                }
            ),
            500,
        )

    return flask_app

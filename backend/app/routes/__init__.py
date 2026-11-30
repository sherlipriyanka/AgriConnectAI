"""Routes and Blueprints package for AgriConnect AI."""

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

__all__ = [
    "ai_bp",
    "auth_bp",
    "bidding_bp",
    "crop_bp",
    "health_bp",
    "market_bp",
    "profile_bp",
    "reward_bp",
    "transaction_bp",
    "wallet_bp",
]

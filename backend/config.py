"""Configuration classes for AgriConnect AI Backend.

Provides configurations for development, testing, and production environments.
Reads settings from environment variables when present, using sensible defaults
for local development.
"""

import os
from datetime import timedelta
from dotenv import load_dotenv

# Load variables from .env file if present
load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
INSTANCE_DIR = os.path.join(BASE_DIR, "instance")
os.makedirs(INSTANCE_DIR, exist_ok=True)

DEFAULT_DB_PATH = os.path.join(INSTANCE_DIR, "agriconnect.db").replace("\\", "/")
DEFAULT_DB_URI = f"sqlite:///{DEFAULT_DB_PATH}"


def get_database_uri() -> str:
    """Resolve database URI, ensuring relative SQLite paths resolve to backend/instance/."""
    env_uri = os.getenv("DATABASE_URL")
    if not env_uri or not env_uri.strip() or env_uri.startswith("sqlite:///instance/"):
        return DEFAULT_DB_URI

    # If it's a relative SQLite URI (e.g. sqlite:///agriconnect.db), resolve to instance folder
    if env_uri.startswith("sqlite:///") and ":" not in env_uri[10:]:
        rel_name = os.path.basename(env_uri.replace("sqlite:///", ""))
        resolved_path = os.path.join(INSTANCE_DIR, rel_name).replace("\\", "/")
        return f"sqlite:///{resolved_path}"

    return env_uri


class Config:
    """Base configuration shared across all environments."""

    # Security keys - must be replaced with strong secrets in production
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-agriconnect-secret-key-replace-in-production")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-agriconnect-jwt-secret-key-replace-in-production")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    # Database settings
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # File uploads
    UPLOAD_FOLDER = os.path.join(BASE_DIR, os.getenv("UPLOAD_FOLDER", "uploads"))
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 16 * 1024 * 1024))  # 16 MB max
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

    # CORS configuration for frontend integration
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")


class DevelopmentConfig(Config):
    """Local development configuration with SQLite database."""

    DEBUG = True
    SQLALCHEMY_DATABASE_URI = get_database_uri()


class TestingConfig(Config):
    """Testing configuration using an isolated in-memory SQLite database."""

    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    # Short token expiration for testing if needed
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)


class ProductionConfig(Config):
    """Production configuration with stricter defaults."""

    DEBUG = False
    TESTING = False
    SQLALCHEMY_DATABASE_URI = get_database_uri()


config_by_name = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}

"""Database management utilities for table initialization, resets, and connectivity checks."""

import logging
from sqlalchemy import text
from app.extensions import db

logger = logging.getLogger(__name__)


def check_db_connection() -> bool:
    """Test whether the database is responsive.

    Executes a simple 'SELECT 1' test query to verify that the SQLite file or
    database server is connected and accessible.

    Returns:
        bool: True if connection is healthy, False otherwise.
    """
    try:
        db.session.execute(text("SELECT 1"))
        return True
    except Exception as exc:
        logger.error("Database connectivity check failed: %s", exc)
        return False


def init_db(app=None) -> None:
    """Create all database tables defined across registered models.

    Args:
        app: Optional Flask app instance. If provided, enters app context.
    """
    if app:
        with app.app_context():
            db.create_all()
            logger.info("Database tables initialized successfully.")
    else:
        db.create_all()
        logger.info("Database tables initialized successfully.")


def reset_db(app=None) -> None:
    """Drop all tables and recreate them from scratch.

    CAUTION: This erases all data in the active database. Intended for development
    and testing only.

    Args:
        app: Optional Flask app instance. If provided, enters app context.
    """
    if app:
        with app.app_context():
            db.drop_all()
            db.create_all()
            logger.warning("Database reset: all tables dropped and recreated.")
    else:
        db.drop_all()
        db.create_all()
        logger.warning("Database reset: all tables dropped and recreated.")

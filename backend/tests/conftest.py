"""Pytest configuration and shared test fixtures."""

import os
import sys
import pytest

# Ensure backend root is on sys.path so app and config can be imported directly
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app import create_app
from app.extensions import db


@pytest.fixture
def app():
    """Create and configure a Flask application instance for testing."""
    flask_app = create_app("testing")

    with flask_app.app_context():
        db.create_all()
        yield flask_app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """A test client for sending HTTP requests to the app."""
    return app.test_client()

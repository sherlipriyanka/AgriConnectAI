"""Tests for database connectivity, BaseModel inheritance, and table management."""

from datetime import datetime
from app.extensions import db
from app.models.base import BaseModel
from app.database import check_db_connection, init_db, reset_db


class DummyProduct(BaseModel):
    """Dummy model to test BaseModel column inheritance and serialization."""

    __tablename__ = "dummy_products"

    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)
    password_hash = db.Column(db.String(255), nullable=True)


def test_db_connection_alive(app):
    """Verify that check_db_connection successfully pings the database."""
    with app.app_context():
        assert check_db_connection() is True


def test_base_model_inheritance_and_serialization(app):
    """Verify that models inheriting from BaseModel have timestamps and clean serialization."""
    with app.app_context():
        db.create_all()

        item = DummyProduct(
            name="Organic Basmati Rice",
            price=65.5,
            password_hash="secret_hash_value",
        )
        db.session.add(item)
        db.session.commit()

        # Check attributes
        assert item.id is not None
        assert isinstance(item.created_at, datetime)
        assert isinstance(item.updated_at, datetime)

        # Check serialization
        serialized = item.to_dict()
        assert serialized["id"] == item.id
        assert serialized["name"] == "Organic Basmati Rice"
        assert serialized["price"] == 65.5
        assert isinstance(serialized["created_at"], str)
        assert isinstance(serialized["updated_at"], str)

        # Verify security: password hashes must not be exposed in to_dict()
        assert "password_hash" not in serialized


def test_health_check_reports_database_connected(client):
    """Verify /api/health reports that the database is connected."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert "Phase" in data["phase"]


def test_init_and_reset_db_functions(app):
    """Verify that init_db and reset_db run without error."""
    with app.app_context():
        init_db()
        assert check_db_connection() is True
        reset_db()
        assert check_db_connection() is True

"""Base database model providing common columns and serialization helpers."""

from datetime import datetime, timezone
from app.extensions import db


class BaseModel(db.Model):
    """Abstract base model with standard primary key, timestamps, and serialization.

    Attributes:
        id: Integer primary key.
        created_at: UTC timestamp when the record was created.
        updated_at: UTC timestamp when the record was last modified.
    """

    __abstract__ = True

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    created_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    def to_dict(self) -> dict:
        """Convert model instance attributes to a dictionary.

        Serializes columns and formats datetime values into ISO 8601 strings.
        Excludes private attributes and password hashes by default.
        """
        result = {}
        for column in self.__table__.columns:
            # Exclude password hashes from default serialization for security
            if column.name in ("password_hash", "password"):
                continue

            value = getattr(self, column.name)
            if isinstance(value, datetime):
                result[column.name] = value.isoformat()
            else:
                result[column.name] = value

        return result

"""User database model for farmers, buyers, and administrators."""

from werkzeug.security import check_password_hash, generate_password_hash
from app.extensions import db
from app.models.base import BaseModel


class User(BaseModel):
    """User account representing farmers, buyers, and administrators.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        full_name: User's legal or trade name.
        email: Unique email address used for login and notifications.
        phone: Unique mobile phone number used for direct communication.
        password_hash: Securely hashed password.
        role: User role ('farmer', 'buyer', 'admin').
        state: State/Province of residence or operation.
        district: District/City of operation.
        preferred_language: Preferred UI & voice language (e.g. 'en', 'hi', 'kn').
        is_active: Whether the account is active.
        created_at: Creation timestamp (inherited).
        updated_at: Modification timestamp (inherited).
    """

    __tablename__ = "users"

    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="farmer")
    state = db.Column(db.String(100), nullable=True)
    district = db.Column(db.String(100), nullable=True)
    preferred_language = db.Column(db.String(20), nullable=False, default="en")
    is_active = db.Column(db.Boolean, nullable=False, default=True)

    # 1-to-1 relationships to role-specific profiles
    farmer_profile = db.relationship(
        "FarmerProfile",
        backref="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    buyer_profile = db.relationship(
        "BuyerProfile",
        backref="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    ALLOWED_ROLES = {"farmer", "buyer", "admin"}

    def set_password(self, password: str) -> None:
        """Hash and store the user's password."""
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        """Check provided plaintext password against stored hash."""
        return check_password_hash(self.password_hash, password)

    def to_dict(self, include_profile: bool = True) -> dict:
        """Convert user instance to safe dictionary without sensitive password hash.

        Args:
            include_profile: If True, nests role profile data (farmer or buyer).
        """
        data = super().to_dict()
        data.pop("password_hash", None)

        if include_profile:
            if self.role == "farmer" and self.farmer_profile:
                data["profile"] = self.farmer_profile.to_dict()
            elif self.role == "buyer" and self.buyer_profile:
                data["profile"] = self.buyer_profile.to_dict()
            else:
                data["profile"] = None

        return data

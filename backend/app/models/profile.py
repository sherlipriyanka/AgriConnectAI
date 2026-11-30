"""Profile database models for farmers and buyers."""

from app.extensions import db
from app.models.base import BaseModel


class FarmerProfile(BaseModel):
    """Detailed profile data specific to agricultural producers (farmers).

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        user_id: Foreign key linking to the User record (1-to-1).
        farm_size_acres: Cultivated land size in acres.
        primary_crops: Comma-separated list or description of primary crops grown.
        farming_experience_years: Number of years engaged in agriculture.
        farming_type: Farming methodology ('conventional', 'organic', 'natural', 'mixed').
        village: Village / locality name.
        taluk: Sub-district / Taluk / Tehsil.
        address: Full operational farm address.
        upi_id: UPI ID or payment handle for receiving trading proceeds.
        is_verified: Whether the farmer's credentials/land docs are verified.
    """

    __tablename__ = "farmer_profiles"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    farm_size_acres = db.Column(db.Float, nullable=True)
    primary_crops = db.Column(db.String(255), nullable=True)
    farming_experience_years = db.Column(db.Integer, nullable=True)
    farming_type = db.Column(db.String(50), default="conventional", nullable=True)
    village = db.Column(db.String(100), nullable=True)
    taluk = db.Column(db.String(100), nullable=True)
    address = db.Column(db.Text, nullable=True)
    upi_id = db.Column(db.String(100), nullable=True)
    is_verified = db.Column(db.Boolean, default=False, nullable=False)


class BuyerProfile(BaseModel):
    """Detailed profile data specific to agricultural buyers, traders, and wholesalers.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        user_id: Foreign key linking to the User record (1-to-1).
        business_name: Registered trade or business name.
        business_type: Type of buyer ('wholesaler', 'retailer', 'processor', 'exporter', 'individual').
        gst_number: Goods and Services Tax Identification Number (GSTIN), if applicable.
        delivery_address: Primary destination address for crop shipments.
        is_verified: Whether buyer business credentials are formally verified.
    """

    __tablename__ = "buyer_profiles"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    business_name = db.Column(db.String(150), nullable=True)
    business_type = db.Column(db.String(100), default="retailer", nullable=True)
    gst_number = db.Column(db.String(50), nullable=True)
    delivery_address = db.Column(db.Text, nullable=True)
    is_verified = db.Column(db.Boolean, default=False, nullable=False)

"""Transaction database model representing confirmed direct trades between farmers and buyers."""

import uuid
from datetime import datetime, timezone
from app.extensions import db
from app.models.base import BaseModel


class Transaction(BaseModel):
    """Confirmed direct trade created upon bid acceptance.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        transaction_reference: Unique receipt code (e.g., 'TXN-202611301700-ABCDEF').
        crop_id: Reference to the sold crop listing.
        bid_id: Reference to the accepted winning bid (unique 1-to-1).
        farmer_id: Seller farmer user ID.
        buyer_id: Purchasing buyer user ID.
        crop_name: Produce title at the time of trade.
        quantity: Agreed trade volume.
        unit: Measurement unit (e.g. quintal, kg).
        unit_price: Agreed purchase price per unit.
        total_amount: Total transaction settlement amount.
        payment_status: Settlement status ('pending', 'completed', 'refunded').
        delivery_status: Fulfillment status ('pending', 'in_transit', 'delivered', 'cancelled').
        status: Transaction status ('active', 'completed', 'cancelled').
        notes: Special terms, delivery instructions, or dispute notes.
    """

    __tablename__ = "transactions"

    transaction_reference = db.Column(
        db.String(64),
        unique=True,
        nullable=False,
        index=True,
    )
    crop_id = db.Column(
        db.Integer,
        db.ForeignKey("crop_listings.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    bid_id = db.Column(
        db.Integer,
        db.ForeignKey("bids.id", ondelete="SET NULL"),
        nullable=True,
        unique=True,
        index=True,
    )
    farmer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    buyer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    crop_name = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(20), nullable=False, default="quintal")
    unit_price = db.Column(db.Float, nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    payment_status = db.Column(db.String(30), default="completed", nullable=False, index=True)
    delivery_status = db.Column(db.String(30), default="pending", nullable=False, index=True)
    status = db.Column(db.String(30), default="active", nullable=False, index=True)
    notes = db.Column(db.Text, nullable=True)

    # Relationships
    farmer = db.relationship("User", foreign_keys=[farmer_id], backref="sales_transactions")
    buyer = db.relationship("User", foreign_keys=[buyer_id], backref="purchase_transactions")
    crop = db.relationship("CropListing", backref="transactions")
    bid = db.relationship("Bid", backref=db.backref("transaction", uselist=False))

    VALID_DELIVERY_STATUSES = {"pending", "in_transit", "delivered", "cancelled"}
    VALID_PAYMENT_STATUSES = {"pending", "completed", "refunded"}

    @staticmethod
    def generate_reference() -> str:
        """Generate a cryptographically secure, readable transaction receipt reference."""
        timestamp_part = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
        uuid_part = uuid.uuid4().hex[:6].upper()
        return f"TXN-{timestamp_part}-{uuid_part}"

    def to_dict(self, include_parties: bool = True) -> dict:
        """Convert transaction to dictionary with optional buyer and farmer details."""
        data = super().to_dict()
        if include_parties:
            if self.farmer:
                data["farmer"] = {
                    "id": self.farmer.id,
                    "full_name": self.farmer.full_name,
                    "phone": self.farmer.phone,
                    "state": self.farmer.state,
                    "district": self.farmer.district,
                }
            if self.buyer:
                data["buyer"] = {
                    "id": self.buyer.id,
                    "full_name": self.buyer.full_name,
                    "phone": self.buyer.phone,
                    "state": self.buyer.state,
                    "district": self.buyer.district,
                    "business_name": (
                        self.buyer.buyer_profile.business_name
                        if self.buyer.buyer_profile
                        else None
                    ),
                    "delivery_address": (
                        self.buyer.buyer_profile.delivery_address
                        if self.buyer.buyer_profile
                        else None
                    ),
                }
        return data

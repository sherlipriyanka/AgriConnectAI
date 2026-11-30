"""Competitive bidding models for buyer bids and historical bid audit records."""

from app.extensions import db
from app.models.base import BaseModel


class Bid(BaseModel):
    """Competitive bid placed by a registered buyer on a crop listing.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        crop_id: Foreign key referencing the targeted CropListing.
        buyer_id: Foreign key referencing the buyer User.
        bid_price_per_unit: Offered purchase price per unit of produce.
        quantity: Quantity of crop requested by the buyer.
        total_bid_amount: Computed total valuation (bid_price_per_unit * quantity).
        delivery_requirements: Buyer's delivery specifications, packing requirements, or location notes.
        delivery_date: Proposed delivery / pickup date.
        status: Bid lifecycle status ('pending', 'accepted', 'rejected', 'cancelled').
        created_at: Bid submission timestamp (inherited).
        updated_at: Bid revision timestamp (inherited).
    """

    __tablename__ = "bids"

    crop_id = db.Column(
        db.Integer,
        db.ForeignKey("crop_listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    buyer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    bid_price_per_unit = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Float, nullable=False)
    total_bid_amount = db.Column(db.Float, nullable=False)
    delivery_requirements = db.Column(db.Text, nullable=True)
    delivery_date = db.Column(db.String(30), nullable=True)
    status = db.Column(db.String(30), default="pending", nullable=False, index=True)

    # Relationships
    crop = db.relationship(
        "CropListing",
        backref=db.backref("bids", lazy="dynamic", cascade="all, delete-orphan"),
    )
    buyer = db.relationship(
        "User",
        backref=db.backref("bids_placed", lazy="dynamic", cascade="all, delete-orphan"),
    )
    history = db.relationship(
        "BidHistory",
        backref="bid",
        cascade="all, delete-orphan",
        lazy="joined",
        order_by="desc(BidHistory.created_at)",
    )

    VALID_STATUSES = {"pending", "accepted", "rejected", "cancelled"}

    def to_dict(self, include_crop: bool = True, include_buyer: bool = True) -> dict:
        """Convert bid instance to dictionary including crop, buyer, and audit trail."""
        data = super().to_dict()
        data["history"] = [h.to_dict() for h in self.history] if self.history else []

        if include_crop and self.crop:
            data["crop"] = {
                "id": self.crop.id,
                "crop_name": self.crop.crop_name,
                "category": self.crop.category,
                "quantity": self.crop.quantity,
                "unit": self.crop.unit,
                "quality_grade": self.crop.quality_grade,
                "expected_price_per_unit": self.crop.expected_price_per_unit,
                "status": self.crop.status,
                "farmer_id": self.crop.farmer_id,
                "state": self.crop.state,
                "district": self.crop.district,
            }

        if include_buyer and self.buyer:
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
                "business_type": (
                    self.buyer.buyer_profile.business_type
                    if self.buyer.buyer_profile
                    else None
                ),
                "is_verified": (
                    self.buyer.buyer_profile.is_verified
                    if self.buyer.buyer_profile
                    else False
                ),
            }

        return data


class BidHistory(BaseModel):
    """Historical audit record tracking initial placement, revisions, and status changes of a bid."""

    __tablename__ = "bid_history"

    bid_id = db.Column(
        db.Integer,
        db.ForeignKey("bids.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    bid_price_per_unit = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Float, nullable=False)
    total_bid_amount = db.Column(db.Float, nullable=False)
    action = db.Column(db.String(50), nullable=False)  # created, updated, cancelled, accepted, rejected
    notes = db.Column(db.Text, nullable=True)

"""Crop marketplace database models for listings and crop produce imagery."""

from app.extensions import db
from app.models.base import BaseModel


class CropListing(BaseModel):
    """Agricultural produce listed for sale or competitive bidding by a farmer.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        farmer_id: Foreign key referencing the farmer User.
        crop_name: Name of the agricultural produce (e.g., 'Basmati Rice', 'Red Onion').
        category: Agricultural category ('Cereals', 'Vegetables', 'Fruits', 'Pulses', 'Oilseeds', 'Commercial', 'Spices').
        quantity: Total amount available.
        unit: Measurement unit ('kg', 'quintal', 'ton', 'box').
        quality_grade: Quality grade (e.g., 'Grade A', 'Grade B', 'Grade C', 'Organic').
        harvest_date: Approximate or exact date of harvest (YYYY-MM-DD).
        expected_price_per_unit: Farmer's minimum acceptable or expected asking price.
        description: Additional details regarding soil type, grain length, freshness, etc.
        state: State of harvest location.
        district: District / APMC region of harvest location.
        status: Listing status ('available', 'under_bidding', 'sold', 'cancelled').
        created_at: Listing creation timestamp (inherited).
        updated_at: Listing update timestamp (inherited).
    """

    __tablename__ = "crop_listings"

    farmer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    crop_name = db.Column(db.String(100), nullable=False, index=True)
    category = db.Column(db.String(50), nullable=True, default="Vegetables")
    quantity = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(20), default="quintal", nullable=False)
    quality_grade = db.Column(db.String(50), nullable=False, default="Grade A")
    harvest_date = db.Column(db.String(30), nullable=True)
    expected_price_per_unit = db.Column(db.Float, nullable=False)
    description = db.Column(db.Text, nullable=True)
    state = db.Column(db.String(100), nullable=True, index=True)
    district = db.Column(db.String(100), nullable=True, index=True)
    status = db.Column(db.String(30), default="available", nullable=False, index=True)

    # Relationships
    farmer = db.relationship(
        "User",
        backref=db.backref("crop_listings", lazy="dynamic", cascade="all, delete-orphan"),
    )
    images = db.relationship(
        "CropImage",
        backref="crop",
        cascade="all, delete-orphan",
        lazy="joined",
    )

    VALID_STATUSES = {"available", "under_bidding", "sold", "cancelled"}
    VALID_UNITS = {"kg", "quintal", "ton", "bag", "box"}

    def to_dict(self, include_farmer: bool = True) -> dict:
        """Convert crop listing to a dictionary, including image URLs and farmer metadata."""
        data = super().to_dict()
        data["images"] = [image.to_dict() for image in self.images] if self.images else []

        if include_farmer and self.farmer:
            data["farmer"] = {
                "id": self.farmer.id,
                "full_name": self.farmer.full_name,
                "phone": self.farmer.phone,
                "state": self.farmer.state,
                "district": self.farmer.district,
                "preferred_language": self.farmer.preferred_language,
                "is_verified": (
                    self.farmer.farmer_profile.is_verified
                    if self.farmer.farmer_profile
                    else False
                ),
            }

        return data


class CropImage(BaseModel):
    """Image associated with a specific crop listing.

    Attributes:
        id: Primary key (inherited).
        crop_id: Foreign key referencing the parent CropListing.
        image_filename: Stored filename on the server file system.
        image_url: Relative URL path accessible by the frontend.
        is_primary: Whether this is the main thumbnail image.
    """

    __tablename__ = "crop_images"

    crop_id = db.Column(
        db.Integer,
        db.ForeignKey("crop_listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    image_filename = db.Column(db.String(255), nullable=False)
    image_url = db.Column(db.String(255), nullable=False)
    is_primary = db.Column(db.Boolean, default=False, nullable=False)

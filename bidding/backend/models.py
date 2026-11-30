"""SQLAlchemy ORM models for crop listings and bids."""

from __future__ import annotations

import enum
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class ListingStatus(str, enum.Enum):
    """Lifecycle status for a crop bidding listing."""

    OPEN = "open"
    CLOSED = "closed"


class CropListing(Base):
    """Represents a farmer's crop listing open for live buyer bids."""

    __tablename__ = "crop_listings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    farmer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    crop_name: Mapped[str] = mapped_column(String(120), nullable=False)
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(40), nullable=False)
    starting_price: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ListingStatus.OPEN.value,
        index=True,
    )
    winning_bid_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("bids.id", use_alter=True, name="fk_crop_listings_winning_bid"),
        nullable=True,
    )
    accepted_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )
    closed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    bids: Mapped[list[Bid]] = relationship(
        "Bid",
        back_populates="listing",
        foreign_keys="Bid.listing_id",
        cascade="all, delete-orphan",
        order_by="Bid.amount.desc(), Bid.id.desc()",
    )
    winning_bid: Mapped[Bid | None] = relationship(
        "Bid",
        foreign_keys=[winning_bid_id],
        post_update=True,
    )


class Bid(Base):
    """Represents a buyer's bid placed on a crop listing."""

    __tablename__ = "bids"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    listing_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("crop_listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    buyer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
    )

    listing: Mapped[CropListing] = relationship(
        "CropListing",
        back_populates="bids",
        foreign_keys=[listing_id],
    )

"""Pydantic request and response schemas for the Live Bidding API."""

from __future__ import annotations

import math
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .models import ListingStatus


def _validate_non_empty_text(value: str, field_label: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_label} must not be empty.")
    return cleaned


def _validate_positive_finite(value: float, field_label: str) -> float:
    if not math.isfinite(value) or value <= 0:
        raise ValueError(f"{field_label} must be a finite number greater than 0.")
    return value


class CreateListingRequest(BaseModel):
    """Payload for a farmer creating a new crop listing."""

    crop_name: str = Field(..., min_length=1, max_length=120)
    quantity: float = Field(..., gt=0)
    unit: str = Field(..., min_length=1, max_length=40)
    starting_price: float = Field(..., gt=0)
    farmer_name: str = Field(default="Demo Farmer", min_length=1, max_length=120)

    @field_validator("crop_name")
    @classmethod
    def check_crop_name(cls, value: str) -> str:
        return _validate_non_empty_text(value, "crop_name")

    @field_validator("unit")
    @classmethod
    def check_unit(cls, value: str) -> str:
        return _validate_non_empty_text(value, "unit")

    @field_validator("farmer_name")
    @classmethod
    def check_farmer_name(cls, value: str) -> str:
        return _validate_non_empty_text(value, "farmer_name")

    @field_validator("quantity")
    @classmethod
    def check_quantity(cls, value: float) -> float:
        return _validate_positive_finite(value, "quantity")

    @field_validator("starting_price")
    @classmethod
    def check_starting_price(cls, value: float) -> float:
        validated = _validate_positive_finite(value, "starting_price")
        return round(validated, 2)


class PlaceBidRequest(BaseModel):
    """Payload for a buyer placing a bid on an open crop listing."""

    buyer_name: str = Field(default="Demo Buyer", min_length=1, max_length=120)
    amount: float = Field(..., gt=0)

    @field_validator("buyer_name")
    @classmethod
    def check_buyer_name(cls, value: str) -> str:
        return _validate_non_empty_text(value, "buyer_name")

    @field_validator("amount")
    @classmethod
    def check_amount(cls, value: float) -> float:
        validated = _validate_positive_finite(value, "amount")
        return round(validated, 2)


class AcceptBidRequest(BaseModel):
    """Payload for a farmer accepting a bid and closing a crop listing."""

    farmer_name: str = Field(default="Demo Farmer", min_length=1, max_length=120)
    bid_id: int | None = Field(default=None, gt=0)

    @field_validator("farmer_name")
    @classmethod
    def check_farmer_name(cls, value: str) -> str:
        return _validate_non_empty_text(value, "farmer_name")


class BidResponse(BaseModel):
    """Serialized bid record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    buyer_name: str
    amount: float
    created_at: datetime


class ListingSummaryResponse(BaseModel):
    """Summary view of a crop listing including live highest bid metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_name: str
    crop_name: str
    quantity: float
    unit: str
    starting_price: float
    status: ListingStatus
    highest_bid: float | None = None
    highest_bidder: str | None = None
    bid_count: int = 0
    winning_bid_id: int | None = None
    accepted_price: float | None = None
    created_at: datetime
    closed_at: datetime | None = None


class ListingDetailResponse(ListingSummaryResponse):
    """Detailed view of a crop listing including its full bid history."""

    bids: list[BidResponse] = Field(default_factory=list)


class BidPlacedResponse(BaseModel):
    """Response returned when a new bid is successfully committed."""

    bid: BidResponse
    listing: ListingSummaryResponse


class AcceptBidResponse(BaseModel):
    """Response returned when a farmer accepts a bid and closes a listing."""

    listing: ListingDetailResponse
    accepted_bid: BidResponse

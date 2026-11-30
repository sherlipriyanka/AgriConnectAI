"""FastAPI APIRouter for the AgriConnectAI Live Bidding module."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from . import repository, sockets
from .config import settings
from .database import get_db
from .models import ListingStatus
from .schemas import (
    AcceptBidRequest,
    AcceptBidResponse,
    BidPlacedResponse,
    CreateListingRequest,
    ListingDetailResponse,
    ListingSummaryResponse,
    PlaceBidRequest,
)

router = APIRouter(prefix=settings.api_prefix, tags=["bidding"])
DbSession = Annotated[Session, Depends(get_db)]


@router.get("/health")
def health_check() -> dict[str, str]:
    """Liveness check for the bidding router."""
    return {"status": "ok", "module": "bidding"}


@router.get("/listings", response_model=list[ListingSummaryResponse])
def get_listings(
    db: DbSession,
    status_filter: Annotated[ListingStatus | None, Query(alias="status")] = None,
) -> list[ListingSummaryResponse]:
    """Return all crop listings, optionally filtered by open/closed status."""
    return repository.list_listings(db, status_filter=status_filter)


@router.post(
    "/listings",
    response_model=ListingSummaryResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_listing(
    payload: CreateListingRequest,
    db: DbSession,
) -> ListingSummaryResponse:
    """Create a crop listing and emit a real-time event after DB commit."""
    try:
        listing = repository.create_listing(db, payload)
    except repository.BiddingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    await sockets.emit_listing_created(listing)
    return listing


@router.get("/listings/{listing_id}", response_model=ListingDetailResponse)
def get_listing(listing_id: int, db: DbSession) -> ListingDetailResponse:
    """Return a single crop listing with its complete bid history."""
    try:
        return repository.get_listing_detail(db, listing_id)
    except repository.BiddingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc


@router.post(
    "/listings/{listing_id}/bids",
    response_model=BidPlacedResponse,
    status_code=status.HTTP_201_CREATED,
)
async def place_bid(
    listing_id: int,
    payload: PlaceBidRequest,
    db: DbSession,
) -> BidPlacedResponse:
    """Place a validated buyer bid and emit a real-time event after DB commit."""
    try:
        result = repository.place_bid(db, listing_id, payload)
    except repository.BiddingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    await sockets.emit_bid_placed(result)
    return result


@router.post("/listings/{listing_id}/accept", response_model=AcceptBidResponse)
async def accept_bid(
    listing_id: int,
    payload: AcceptBidRequest,
    db: DbSession,
) -> AcceptBidResponse:
    """Accept a bid, close the listing, and emit a real-time event after DB commit."""
    try:
        result = repository.accept_bid(db, listing_id, payload)
    except repository.BiddingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    await sockets.emit_listing_closed(result)
    return result

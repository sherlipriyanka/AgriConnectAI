"""Data access and transactional business logic for Live Bidding."""

from __future__ import annotations

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session, selectinload

from .models import Bid, CropListing, ListingStatus, utc_now
from .schemas import (
    AcceptBidRequest,
    AcceptBidResponse,
    BidPlacedResponse,
    BidResponse,
    CreateListingRequest,
    ListingDetailResponse,
    ListingSummaryResponse,
    PlaceBidRequest,
)


class BiddingError(Exception):
    """Base domain error for bidding workflow failures."""

    def __init__(self, detail: str, status_code: int = 400) -> None:
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


class ListingNotFoundError(BiddingError):
    """Raised when the requested crop listing does not exist."""

    def __init__(self, listing_id: int) -> None:
        super().__init__(f"Crop listing {listing_id} was not found.", status_code=404)


class BidNotFoundError(BiddingError):
    """Raised when a targeted bid does not exist on the listing."""

    def __init__(self, listing_id: int, bid_id: int) -> None:
        super().__init__(
            f"Bid {bid_id} was not found on listing {listing_id}.",
            status_code=404,
        )


class ListingClosedError(BiddingError):
    """Raised when attempting to bid on or accept an already closed listing."""

    def __init__(self, listing_id: int) -> None:
        super().__init__(
            f"Crop listing {listing_id} is closed and no longer accepts bids.",
            status_code=409,
        )


class InvalidBidAmountError(BiddingError):
    """Raised when a bid amount violates starting or current highest bid rules."""

    def __init__(self, detail: str) -> None:
        super().__init__(detail, status_code=400)


class UnauthorizedActionError(BiddingError):
    """Raised when a non-owner attempts a farmer-only listing action."""

    def __init__(self, detail: str) -> None:
        super().__init__(detail, status_code=403)


class NoBidsToAcceptError(BiddingError):
    """Raised when a farmer tries to accept a bid on a listing with zero bids."""

    def __init__(self, listing_id: int) -> None:
        super().__init__(
            f"Crop listing {listing_id} has no bids to accept yet.",
            status_code=400,
        )


def _acquire_listing_for_write(db: Session, listing_id: int) -> CropListing:
    """Load a listing under a write lock appropriate for the SQL dialect."""
    dialect_name = db.get_bind().dialect.name
    if dialect_name == "sqlite" and not db.in_transaction():
        db.execute(text("BEGIN IMMEDIATE"))

    stmt = select(CropListing).where(CropListing.id == listing_id)
    if dialect_name != "sqlite":
        stmt = stmt.with_for_update()

    listing = db.execute(stmt).scalar_one_or_none()
    if listing is None:
        raise ListingNotFoundError(listing_id)
    return listing


def _get_highest_bid(db: Session, listing_id: int) -> Bid | None:
    stmt = (
        select(Bid)
        .where(Bid.listing_id == listing_id)
        .order_by(Bid.amount.desc(), Bid.id.desc())
        .limit(1)
    )
    return db.execute(stmt).scalar_one_or_none()


def _get_bid_count(db: Session, listing_id: int) -> int:
    stmt = select(func.count(Bid.id)).where(Bid.listing_id == listing_id)
    return int(db.execute(stmt).scalar_one() or 0)


def _to_listing_summary(
    listing: CropListing,
    highest_bid: Bid | None,
    bid_count: int,
) -> ListingSummaryResponse:
    return ListingSummaryResponse(
        id=listing.id,
        farmer_name=listing.farmer_name,
        crop_name=listing.crop_name,
        quantity=listing.quantity,
        unit=listing.unit,
        starting_price=listing.starting_price,
        status=ListingStatus(listing.status),
        highest_bid=highest_bid.amount if highest_bid else None,
        highest_bidder=highest_bid.buyer_name if highest_bid else None,
        bid_count=bid_count,
        winning_bid_id=listing.winning_bid_id,
        accepted_price=listing.accepted_price,
        created_at=listing.created_at,
        closed_at=listing.closed_at,
    )


def _to_listing_detail(listing: CropListing) -> ListingDetailResponse:
    ordered_bids = sorted(listing.bids, key=lambda b: (-b.amount, -b.id))
    highest_bid = ordered_bids[0] if ordered_bids else None
    summary = _to_listing_summary(listing, highest_bid, len(ordered_bids))
    return ListingDetailResponse(
        **summary.model_dump(),
        bids=[BidResponse.model_validate(bid) for bid in ordered_bids],
    )


def create_listing(db: Session, payload: CreateListingRequest) -> ListingSummaryResponse:
    """Create and commit a new open crop listing."""
    listing = CropListing(
        farmer_name=payload.farmer_name,
        crop_name=payload.crop_name,
        quantity=payload.quantity,
        unit=payload.unit,
        starting_price=payload.starting_price,
        status=ListingStatus.OPEN.value,
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _to_listing_summary(listing, highest_bid=None, bid_count=0)


def list_listings(
    db: Session,
    status_filter: ListingStatus | None = None,
) -> list[ListingSummaryResponse]:
    """Return crop listings ordered newest first, optionally filtered by status."""
    stmt = (
        select(CropListing)
        .options(selectinload(CropListing.bids))
        .order_by(CropListing.created_at.desc(), CropListing.id.desc())
    )
    if status_filter is not None:
        stmt = stmt.where(CropListing.status == status_filter.value)

    listings = db.execute(stmt).scalars().all()
    summaries: list[ListingSummaryResponse] = []
    for listing in listings:
        ordered_bids = sorted(listing.bids, key=lambda b: (-b.amount, -b.id))
        highest_bid = ordered_bids[0] if ordered_bids else None
        summaries.append(_to_listing_summary(listing, highest_bid, len(ordered_bids)))
    return summaries


def get_listing_detail(db: Session, listing_id: int) -> ListingDetailResponse:
    """Return a single crop listing with its full bid history."""
    stmt = (
        select(CropListing)
        .options(selectinload(CropListing.bids))
        .where(CropListing.id == listing_id)
    )
    listing = db.execute(stmt).scalar_one_or_none()
    if listing is None:
        raise ListingNotFoundError(listing_id)
    return _to_listing_detail(listing)


def place_bid(
    db: Session,
    listing_id: int,
    payload: PlaceBidRequest,
) -> BidPlacedResponse:
    """Validate and commit a new buyer bid on an open listing."""
    try:
        listing = _acquire_listing_for_write(db, listing_id)
        if listing.status != ListingStatus.OPEN.value:
            raise ListingClosedError(listing_id)

        current_highest = _get_highest_bid(db, listing_id)
        if current_highest is None:
            if payload.amount < listing.starting_price:
                raise InvalidBidAmountError(
                    f"Opening bid must be at least the starting price of {listing.starting_price:.2f}."
                )
        elif payload.amount <= current_highest.amount:
            raise InvalidBidAmountError(
                f"Bid amount must be greater than the current highest bid of {current_highest.amount:.2f}."
            )

        bid = Bid(
            listing_id=listing_id,
            buyer_name=payload.buyer_name,
            amount=payload.amount,
        )
        db.add(bid)
        db.commit()
        db.refresh(bid)
        db.refresh(listing)
        bid_count = _get_bid_count(db, listing_id)
        return BidPlacedResponse(
            bid=BidResponse.model_validate(bid),
            listing=_to_listing_summary(listing, highest_bid=bid, bid_count=bid_count),
        )
    except Exception:
        db.rollback()
        raise


def accept_bid(
    db: Session,
    listing_id: int,
    payload: AcceptBidRequest,
) -> AcceptBidResponse:
    """Accept a bid, mark the listing closed, and prevent future bids."""
    try:
        listing = _acquire_listing_for_write(db, listing_id)
        if listing.status != ListingStatus.OPEN.value:
            raise ListingClosedError(listing_id)

        if payload.farmer_name.strip().casefold() != listing.farmer_name.strip().casefold():
            raise UnauthorizedActionError(
                "Only the farmer who created this listing can accept a bid."
            )

        if payload.bid_id is not None:
            target_stmt = select(Bid).where(
                Bid.id == payload.bid_id,
                Bid.listing_id == listing_id,
            )
            target_bid = db.execute(target_stmt).scalar_one_or_none()
            if target_bid is None:
                raise BidNotFoundError(listing_id, payload.bid_id)
        else:
            target_bid = _get_highest_bid(db, listing_id)
            if target_bid is None:
                raise NoBidsToAcceptError(listing_id)

        listing.status = ListingStatus.CLOSED.value
        listing.winning_bid_id = target_bid.id
        listing.accepted_price = target_bid.amount
        listing.closed_at = utc_now()

        db.commit()

        refreshed = get_listing_detail(db, listing_id)
        db.refresh(target_bid)
        return AcceptBidResponse(
            listing=refreshed,
            accepted_bid=BidResponse.model_validate(target_bid),
        )
    except Exception:
        db.rollback()
        raise

"""Competitive bidding business logic for buyer bids, competition, and audit logging."""

from typing import Any, Dict, Tuple
from app.extensions import db
from app.models.bidding import Bid, BidHistory
from app.models.crop import CropListing
from app.models.user import User


def place_bid(buyer_id: int, data: Dict[str, Any]) -> Tuple[Dict[str, Any], int]:
    """Place a competitive bid on a crop listing as a verified buyer.

    Args:
        buyer_id: ID of the authenticated buyer.
        data: Bid details including crop_id, bid_price_per_unit, quantity, and delivery notes.

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(data, dict):
        return {"error": "Bad Request", "message": "Request payload must be a JSON object."}, 400

    buyer = db.session.get(User, buyer_id)
    if not buyer or buyer.role != "buyer":
        return {"error": "Forbidden", "message": "Only registered buyers can place bids."}, 403

    crop_id = data.get("crop_id")
    if not crop_id:
        return {"error": "Validation Error", "message": "Field 'crop_id' is required."}, 400

    try:
        crop_id = int(crop_id)
    except (ValueError, TypeError):
        return {"error": "Validation Error", "message": "Field 'crop_id' must be an integer."}, 400

    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    if crop.farmer_id == buyer_id:
        return {"error": "Bad Request", "message": "You cannot bid on your own crop listing."}, 400

    if crop.status not in ("available", "under_bidding"):
        return {
            "error": "Bad Request",
            "message": f"This crop is no longer accepting bids. Current status: '{crop.status}'.",
        }, 400

    # Validate price
    try:
        bid_price = float(data.get("bid_price_per_unit", 0))
        if bid_price <= 0:
            return {
                "error": "Validation Error",
                "message": "Field 'bid_price_per_unit' must be greater than 0.",
            }, 400
    except (ValueError, TypeError):
        return {
            "error": "Validation Error",
            "message": "Field 'bid_price_per_unit' must be a valid number.",
        }, 400

    # Validate quantity
    try:
        quantity = float(data.get("quantity", 0))
        if quantity <= 0:
            return {"error": "Validation Error", "message": "Field 'quantity' must be greater than 0."}, 400
        if quantity > crop.quantity:
            return {
                "error": "Validation Error",
                "message": (
                    f"Bid quantity ({quantity}) cannot exceed available crop inventory ({crop.quantity} {crop.unit})."
                ),
            }, 400
    except (ValueError, TypeError):
        return {"error": "Validation Error", "message": "Field 'quantity' must be a valid number."}, 400

    total_amount = round(bid_price * quantity, 2)
    delivery_requirements = data.get("delivery_requirements", "").strip() or None
    delivery_date = data.get("delivery_date")

    # Create new bid
    new_bid = Bid(
        crop_id=crop.id,
        buyer_id=buyer.id,
        bid_price_per_unit=bid_price,
        quantity=quantity,
        total_bid_amount=total_amount,
        delivery_requirements=delivery_requirements,
        delivery_date=delivery_date,
        status="pending",
    )
    db.session.add(new_bid)
    db.session.flush()

    # Create audit history record
    history_entry = BidHistory(
        bid_id=new_bid.id,
        bid_price_per_unit=bid_price,
        quantity=quantity,
        total_bid_amount=total_amount,
        action="created",
        notes=f"Initial bid placed at Rs. {bid_price:.2f}/{crop.unit}",
    )
    db.session.add(history_entry)

    # Transition crop status to under_bidding if currently available
    if crop.status == "available":
        crop.status = "under_bidding"

    db.session.commit()

    return {
        "message": "Bid placed successfully.",
        "bid": new_bid.to_dict(),
    }, 201


def get_my_bids(buyer_id: int, status_filter: str | None = None) -> Tuple[Dict[str, Any], int]:
    """Retrieve all bids placed by the authenticated buyer.

    Args:
        buyer_id: Primary key of the authenticated buyer.
        status_filter: Optional filter ('pending', 'accepted', 'rejected', 'cancelled', 'all').

    Returns:
        Tuple of (response_dict, status_code).
    """
    query = Bid.query.filter_by(buyer_id=buyer_id)
    if status_filter and status_filter.lower() != "all":
        query = query.filter_by(status=status_filter.lower())

    query = query.order_by(Bid.created_at.desc())
    bids = query.all()

    return {
        "bids": [b.to_dict() for b in bids],
        "count": len(bids),
    }, 200


def get_bids_for_crop(
    crop_id: int,
    user_id: int,
    user_role: str,
) -> Tuple[Dict[str, Any], int]:
    """Retrieve competitive bid book for a crop listing.

    Farmers see all bids with buyer details for their own crops.
    Buyers can view the market prices to inform competitive bidding.

    Args:
        crop_id: Primary key of the crop listing.
        user_id: Requesting user's ID.
        user_role: Role of the requesting user ('farmer', 'buyer', 'admin').

    Returns:
        Tuple of (response_dict, status_code).
    """
    crop = db.session.get(CropListing, crop_id)
    if not crop:
        return {"error": "Not Found", "message": "Crop listing not found."}, 404

    # Enforce that only the listing's farmer (or buyers viewing the board) can see bids
    if user_role == "farmer" and crop.farmer_id != user_id:
        return {
            "error": "Forbidden",
            "message": "You can only view bids placed on your own crop listings.",
        }, 403

    query = Bid.query.filter_by(crop_id=crop_id)
    # Order by highest price per unit first (stock-market style bidding depth)
    query = query.order_by(Bid.bid_price_per_unit.desc(), Bid.created_at.asc())
    bids = query.all()

    highest_bid = bids[0].bid_price_per_unit if bids else None

    return {
        "crop_id": crop.id,
        "crop_name": crop.crop_name,
        "expected_price_per_unit": crop.expected_price_per_unit,
        "highest_bid_price": highest_bid,
        "count": len(bids),
        "bids": [b.to_dict() for b in bids],
    }, 200


def get_incoming_bids_for_farmer(
    farmer_id: int,
    status_filter: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Retrieve all incoming bids across all crop listings owned by the authenticated farmer.

    Args:
        farmer_id: Primary key of the authenticated farmer.
        status_filter: Optional filter ('pending', 'accepted', 'rejected', 'all').

    Returns:
        Tuple of (response_dict, status_code).
    """
    query = Bid.query.join(CropListing).filter(CropListing.farmer_id == farmer_id)

    if status_filter and status_filter.lower() != "all":
        query = query.filter(Bid.status == status_filter.lower())

    query = query.order_by(Bid.created_at.desc())
    bids = query.all()

    return {
        "incoming_bids": [b.to_dict() for b in bids],
        "count": len(bids),
    }, 200


def update_bid(
    bid_id: int,
    buyer_id: int,
    data: Dict[str, Any],
) -> Tuple[Dict[str, Any], int]:
    """Update or increase a pending bid in response to competitor bids.

    Args:
        bid_id: ID of the bid to modify.
        buyer_id: ID of the requesting buyer.
        data: Updated fields (bid_price_per_unit, quantity, delivery_requirements).

    Returns:
        Tuple of (response_dict, status_code).
    """
    bid = db.session.get(Bid, bid_id)
    if not bid:
        return {"error": "Not Found", "message": "Bid not found."}, 404

    if bid.buyer_id != buyer_id:
        return {"error": "Forbidden", "message": "You can only update your own bids."}, 403

    if bid.status != "pending":
        return {
            "error": "Bad Request",
            "message": f"Cannot modify a bid that is already '{bid.status}'.",
        }, 400

    if bid.crop.status in ("sold", "cancelled"):
        return {
            "error": "Bad Request",
            "message": "The associated crop is no longer open for bidding.",
        }, 400

    price_changed = False
    qty_changed = False

    if "bid_price_per_unit" in data:
        try:
            new_price = float(data["bid_price_per_unit"])
            if new_price <= 0:
                return {
                    "error": "Validation Error",
                    "message": "bid_price_per_unit must be greater than 0.",
                }, 400
            if new_price != bid.bid_price_per_unit:
                bid.bid_price_per_unit = new_price
                price_changed = True
        except (ValueError, TypeError):
            return {"error": "Validation Error", "message": "bid_price_per_unit must be a valid number."}, 400

    if "quantity" in data:
        try:
            new_qty = float(data["quantity"])
            if new_qty <= 0:
                return {"error": "Validation Error", "message": "quantity must be greater than 0."}, 400
            if new_qty > bid.crop.quantity:
                return {
                    "error": "Validation Error",
                    "message": f"Bid quantity cannot exceed available crop inventory ({bid.crop.quantity}).",
                }, 400
            if new_qty != bid.quantity:
                bid.quantity = new_qty
                qty_changed = True
        except (ValueError, TypeError):
            return {"error": "Validation Error", "message": "quantity must be a valid number."}, 400

    if "delivery_requirements" in data:
        bid.delivery_requirements = data["delivery_requirements"].strip() if data["delivery_requirements"] else None

    if "delivery_date" in data:
        bid.delivery_date = data["delivery_date"]

    bid.total_bid_amount = round(bid.bid_price_per_unit * bid.quantity, 2)

    # Record history if price or quantity changed
    if price_changed or qty_changed:
        history_entry = BidHistory(
            bid_id=bid.id,
            bid_price_per_unit=bid.bid_price_per_unit,
            quantity=bid.quantity,
            total_bid_amount=bid.total_bid_amount,
            action="updated",
            notes=f"Bid revised to Rs. {bid.bid_price_per_unit:.2f} for {bid.quantity} {bid.crop.unit}",
        )
        db.session.add(history_entry)

    db.session.commit()

    return {
        "message": "Bid updated successfully.",
        "bid": bid.to_dict(),
    }, 200


def cancel_bid(bid_id: int, buyer_id: int) -> Tuple[Dict[str, Any], int]:
    """Cancel a pending bid.

    Args:
        bid_id: ID of the bid to cancel.
        buyer_id: ID of the requesting buyer.

    Returns:
        Tuple of (response_dict, status_code).
    """
    bid = db.session.get(Bid, bid_id)
    if not bid:
        return {"error": "Not Found", "message": "Bid not found."}, 404

    if bid.buyer_id != buyer_id:
        return {"error": "Forbidden", "message": "You can only cancel your own bids."}, 403

    if bid.status != "pending":
        return {
            "error": "Bad Request",
            "message": f"Cannot cancel a bid that is already '{bid.status}'.",
        }, 400

    bid.status = "cancelled"

    history_entry = BidHistory(
        bid_id=bid.id,
        bid_price_per_unit=bid.bid_price_per_unit,
        quantity=bid.quantity,
        total_bid_amount=bid.total_bid_amount,
        action="cancelled",
        notes="Bid cancelled by buyer",
    )
    db.session.add(history_entry)
    db.session.commit()

    return {
        "message": "Bid cancelled successfully.",
        "bid": bid.to_dict(),
    }, 200

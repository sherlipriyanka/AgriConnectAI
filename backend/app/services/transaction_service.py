"""Transaction management and bid acceptance service with atomic inventory settlement."""

from typing import Any, Dict, Tuple
from app.extensions import db
from app.models.bidding import Bid, BidHistory
from app.models.crop import CropListing
from app.models.transaction import Transaction


def accept_bid(
    bid_id: int,
    farmer_id: int,
    payment_status: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Accept a pending bid on a farmer's crop and atomically generate a Transaction.

    Guarantees:
    - Only the crop's farmer owner can accept.
    - Prevents double-acceptance or accepting expired/closed bids.
    - Accurately decrements remaining crop inventory.
    - Closes the listing ('sold') and rejects competing bids if inventory is exhausted.
    - Creates a permanent Transaction receipt with a unique reference.

    Args:
        bid_id: ID of the bid to accept.
        farmer_id: ID of the requesting farmer.
        payment_status: Optional initial payment status ('pending' or 'completed', default 'completed').

    Returns:
        Tuple of (response_dict, status_code).
    """
    bid = db.session.get(Bid, bid_id)
    if not bid:
        return {"error": "Not Found", "message": "Bid not found."}, 404

    crop = bid.crop
    if not crop:
        return {"error": "Not Found", "message": "Associated crop listing not found."}, 404

    if crop.farmer_id != farmer_id:
        return {
            "error": "Forbidden",
            "message": "You can only accept bids placed on your own crop listings.",
        }, 403

    if bid.status != "pending":
        return {
            "error": "Bad Request",
            "message": f"Cannot accept a bid that is already '{bid.status}'.",
        }, 400

    if crop.status in ("sold", "cancelled"):
        return {
            "error": "Bad Request",
            "message": f"Crop listing is already closed with status '{crop.status}'.",
        }, 400

    if bid.quantity > crop.quantity:
        return {
            "error": "Bad Request",
            "message": (
                f"Requested bid quantity ({bid.quantity} {crop.unit}) exceeds remaining "
                f"available crop inventory ({crop.quantity} {crop.unit})."
            ),
        }, 400

    # 1. Update bid status
    bid.status = "accepted"

    # 2. Record bid history
    db.session.add(
        BidHistory(
            bid_id=bid.id,
            bid_price_per_unit=bid.bid_price_per_unit,
            quantity=bid.quantity,
            total_bid_amount=bid.total_bid_amount,
            action="accepted",
            notes="Bid accepted by farmer. Direct trade initiated.",
        )
    )

    # 3. Deduct crop inventory
    crop.quantity = round(crop.quantity - bid.quantity, 3)

    if crop.quantity <= 0.001:
        crop.quantity = 0.0
        crop.status = "sold"

        # Auto-reject any other competing pending bids on this exhausted crop
        competing_bids = Bid.query.filter(
            Bid.crop_id == crop.id,
            Bid.id != bid.id,
            Bid.status == "pending",
        ).all()

        for c_bid in competing_bids:
            c_bid.status = "rejected"
            db.session.add(
                BidHistory(
                    bid_id=c_bid.id,
                    bid_price_per_unit=c_bid.bid_price_per_unit,
                    quantity=c_bid.quantity,
                    total_bid_amount=c_bid.total_bid_amount,
                    action="rejected",
                    notes="Automatically rejected because crop harvest was fully sold to winning bidder.",
                )
            )

    # 4. Generate transaction record
    pay_status = (payment_status or "completed").strip().lower()
    if pay_status not in Transaction.VALID_PAYMENT_STATUSES:
        pay_status = "completed"

    txn = Transaction(
        transaction_reference=Transaction.generate_reference(),
        crop_id=crop.id,
        bid_id=bid.id,
        farmer_id=crop.farmer_id,
        buyer_id=bid.buyer_id,
        crop_name=crop.crop_name,
        quantity=bid.quantity,
        unit=crop.unit,
        unit_price=bid.bid_price_per_unit,
        total_amount=bid.total_bid_amount,
        payment_status=pay_status,
        delivery_status="pending",
        status="active",
        notes=bid.delivery_requirements,
    )
    db.session.add(txn)

    db.session.commit()

    # Gamification: Award 100 points to farmer for deal closure
    from app.services.reward_service import award_farmer_points
    award_farmer_points(
        crop.farmer_id,
        100,
        "trade_completed",
        f"Completed direct trade {txn.transaction_reference} for {txn.quantity} {txn.unit} of {txn.crop_name}",
    )

    return {
        "message": "Bid accepted successfully. Transaction record created.",
        "transaction": txn.to_dict(),
        "crop": {
            "id": crop.id,
            "status": crop.status,
            "remaining_quantity": crop.quantity,
            "unit": crop.unit,
        },
    }, 200


def reject_bid(
    bid_id: int,
    farmer_id: int,
    reason: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Reject a pending bid with ownership validation.

    Args:
        bid_id: ID of the bid to reject.
        farmer_id: ID of the requesting farmer.
        reason: Optional rejection explanation.

    Returns:
        Tuple of (response_dict, status_code).
    """
    bid = db.session.get(Bid, bid_id)
    if not bid:
        return {"error": "Not Found", "message": "Bid not found."}, 404

    crop = bid.crop
    if not crop:
        return {"error": "Not Found", "message": "Associated crop listing not found."}, 404

    if crop.farmer_id != farmer_id:
        return {
            "error": "Forbidden",
            "message": "You can only reject bids placed on your own crop listings.",
        }, 403

    if bid.status != "pending":
        return {
            "error": "Bad Request",
            "message": f"Cannot reject a bid that is already '{bid.status}'.",
        }, 400

    bid.status = "rejected"

    db.session.add(
        BidHistory(
            bid_id=bid.id,
            bid_price_per_unit=bid.bid_price_per_unit,
            quantity=bid.quantity,
            total_bid_amount=bid.total_bid_amount,
            action="rejected",
            notes=reason or "Rejected by farmer.",
        )
    )

    # Check if any other pending bids remain on this crop
    remaining_pending = Bid.query.filter(
        Bid.crop_id == crop.id,
        Bid.id != bid.id,
        Bid.status == "pending",
    ).count()

    if remaining_pending == 0 and crop.status == "under_bidding" and crop.quantity > 0:
        crop.status = "available"

    db.session.commit()

    return {
        "message": "Bid rejected successfully.",
        "bid": bid.to_dict(),
    }, 200


def get_user_transactions(user_id: int, role: str) -> Tuple[Dict[str, Any], int]:
    """Retrieve transaction history for the authenticated user.

    Farmers see sales transactions; buyers see purchase transactions.

    Args:
        user_id: ID of the authenticated user.
        role: User role ('farmer', 'buyer', 'admin').

    Returns:
        Tuple of (response_dict, status_code).
    """
    if role == "farmer":
        query = Transaction.query.filter_by(farmer_id=user_id)
    elif role == "buyer":
        query = Transaction.query.filter_by(buyer_id=user_id)
    else:
        query = Transaction.query

    query = query.order_by(Transaction.created_at.desc())
    txns = query.all()

    return {
        "transactions": [t.to_dict() for t in txns],
        "count": len(txns),
    }, 200


def get_transaction_by_id(
    transaction_id: int,
    user_id: int,
    role: str,
) -> Tuple[Dict[str, Any], int]:
    """Retrieve complete transaction detail and digital receipt.

    Args:
        transaction_id: Primary key of the transaction.
        user_id: ID of the requesting user.
        role: Role of the requesting user.

    Returns:
        Tuple of (response_dict, status_code).
    """
    txn = db.session.get(Transaction, transaction_id)
    if not txn:
        return {"error": "Not Found", "message": "Transaction not found."}, 404

    # Enforce access permissions
    if role != "admin" and user_id not in (txn.farmer_id, txn.buyer_id):
        return {
            "error": "Forbidden",
            "message": "You are not authorized to view this transaction.",
        }, 403

    return {"transaction": txn.to_dict(include_parties=True)}, 200


def update_delivery_status(
    transaction_id: int,
    user_id: int,
    role: str,
    new_status: str,
) -> Tuple[Dict[str, Any], int]:
    """Update shipment and delivery fulfillment status.

    Args:
        transaction_id: ID of the transaction.
        user_id: ID of requesting user.
        role: Role of requesting user.
        new_status: Target delivery status ('pending', 'in_transit', 'delivered', 'cancelled').

    Returns:
        Tuple of (response_dict, status_code).
    """
    txn = db.session.get(Transaction, transaction_id)
    if not txn:
        return {"error": "Not Found", "message": "Transaction not found."}, 404

    if role != "admin" and user_id not in (txn.farmer_id, txn.buyer_id):
        return {
            "error": "Forbidden",
            "message": "You are not authorized to update this transaction.",
        }, 403

    status_clean = (new_status or "").strip().lower()
    if status_clean not in Transaction.VALID_DELIVERY_STATUSES:
        return {
            "error": "Validation Error",
            "message": f"Invalid delivery status '{new_status}'. Allowed: {list(Transaction.VALID_DELIVERY_STATUSES)}.",
        }, 400

    txn.delivery_status = status_clean
    if status_clean == "delivered":
        txn.status = "completed"

    db.session.commit()

    return {
        "message": f"Delivery status updated to '{status_clean}'.",
        "transaction": txn.to_dict(),
    }, 200

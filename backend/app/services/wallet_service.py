"""Prepaid Wallet service managing buyer funds, simulated deposits, and trade debits."""

from typing import Any, Dict, Tuple
from app.extensions import db
from app.models.transaction import Transaction
from app.models.wallet import Wallet, WalletTransaction


def get_or_create_wallet(user_id: int) -> Wallet:
    """Retrieve an existing wallet for a user or lazily initialize one.

    Args:
        user_id: Primary key of the user (buyer).

    Returns:
        Wallet database instance.
    """
    wallet = Wallet.query.filter_by(user_id=user_id).first()
    if not wallet:
        wallet = Wallet(
            user_id=user_id,
            balance=0.0,
            currency="INR",
            status="active",
        )
        db.session.add(wallet)
        db.session.flush()
    return wallet


def get_wallet_balance(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve wallet balance, currency, and account status.

    Args:
        user_id: Authenticated user ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    wallet = get_or_create_wallet(user_id)
    return {
        "wallet": {
            "id": wallet.id,
            "user_id": wallet.user_id,
            "balance": round(wallet.balance, 2),
            "currency": wallet.currency,
            "status": wallet.status,
            "created_at": wallet.created_at.isoformat() if wallet.created_at else None,
            "updated_at": wallet.updated_at.isoformat() if wallet.updated_at else None,
        }
    }, 200


def deposit_to_wallet(
    user_id: int,
    amount: float,
    payment_method: str = "UPI",
    reference: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Simulate advance fund deposit into buyer's prepaid wallet.

    Args:
        user_id: User ID depositing funds.
        amount: Positive monetary amount to credit.
        payment_method: Source channel ('UPI', 'Card', 'NetBanking').
        reference: Optional external payment reference.

    Returns:
        Tuple of (response_dict, status_code).
    """
    try:
        val = float(amount)
    except (ValueError, TypeError):
        return {
            "error": "Validation Error",
            "message": "Field 'amount' must be a valid positive number.",
        }, 400

    if val <= 0:
        return {
            "error": "Validation Error",
            "message": "Deposit amount must be strictly greater than 0.",
        }, 400

    if val > 1_000_000:
        return {
            "error": "Validation Error",
            "message": "Single deposit exceeds maximum transaction limit of Rs. 10,00,000.",
        }, 400

    wallet = get_or_create_wallet(user_id)
    if wallet.status != "active":
        return {
            "error": "Forbidden",
            "message": f"Wallet is currently '{wallet.status}' and cannot receive deposits.",
        }, 403

    wallet.balance = round(wallet.balance + val, 2)
    deposit_ref = reference or Wallet.generate_reference("DEP")
    method_name = (payment_method or "UPI").strip().title()

    txn = WalletTransaction(
        wallet_id=wallet.id,
        transaction_type="credit",
        amount=val,
        balance_after=wallet.balance,
        reference=deposit_ref,
        description=f"Advance prepaid deposit via {method_name}",
        payment_method=method_name,
    )
    db.session.add(txn)
    db.session.commit()

    return {
        "message": f"Successfully credited Rs. {val:,.2f} to your prepaid wallet.",
        "wallet": {
            "balance": wallet.balance,
            "currency": wallet.currency,
        },
        "transaction": txn.to_dict(),
    }, 200


def pay_for_transaction(buyer_id: int, transaction_id: int) -> Tuple[Dict[str, Any], int]:
    """Settle an accepted trade directly using prepaid wallet balance.

    Args:
        buyer_id: Authenticated buyer user ID.
        transaction_id: Trade transaction ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    txn = db.session.get(Transaction, transaction_id)
    if not txn:
        return {"error": "Not Found", "message": "Transaction record not found."}, 404

    if txn.buyer_id != buyer_id:
        return {
            "error": "Forbidden",
            "message": "You can only pay for your own direct trade transactions.",
        }, 403

    if txn.payment_status == "completed":
        return {
            "error": "Bad Request",
            "message": "This transaction has already been settled and paid.",
        }, 400

    wallet = get_or_create_wallet(buyer_id)
    if wallet.status != "active":
        return {
            "error": "Forbidden",
            "message": f"Wallet is currently '{wallet.status}' and cannot be used for payments.",
        }, 403

    if wallet.balance < txn.total_amount:
        return {
            "error": "Bad Request",
            "message": (
                f"Insufficient wallet balance. Required: Rs. {txn.total_amount:,.2f}, "
                f"Available: Rs. {wallet.balance:,.2f}. Please deposit funds first."
            ),
        }, 400

    # Deduct wallet balance
    wallet.balance = round(wallet.balance - txn.total_amount, 2)
    pay_ref = Wallet.generate_reference("PAY")

    wallet_txn = WalletTransaction(
        wallet_id=wallet.id,
        transaction_type="debit",
        amount=txn.total_amount,
        balance_after=wallet.balance,
        reference=pay_ref,
        description=f"Payment for direct trade {txn.transaction_reference} ({txn.crop_name})",
        payment_method="TradeSettlement",
    )
    db.session.add(wallet_txn)

    # Mark trade transaction payment as completed
    txn.payment_status = "completed"

    db.session.commit()

    return {
        "message": f"Payment of Rs. {txn.total_amount:,.2f} completed successfully using wallet.",
        "transaction_reference": txn.transaction_reference,
        "payment_status": txn.payment_status,
        "remaining_wallet_balance": wallet.balance,
        "wallet_transaction": wallet_txn.to_dict(),
    }, 200


def get_wallet_transactions(user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve full chronological statement of wallet credits and debits.

    Args:
        user_id: Authenticated buyer user ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    wallet = get_or_create_wallet(user_id)
    logs = wallet.transactions.all()

    return {
        "wallet_id": wallet.id,
        "current_balance": round(wallet.balance, 2),
        "currency": wallet.currency,
        "transactions": [l.to_dict() for l in logs],
        "count": len(logs),
    }, 200

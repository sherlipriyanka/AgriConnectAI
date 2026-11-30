"""Prepaid digital wallet routes for buyer deposit simulation, balance queries, and trade payments."""

from flask import Blueprint, g, jsonify, request
from app.services import wallet_service
from app.utils.decorators import role_required

wallet_bp = Blueprint("wallet", __name__)


@wallet_bp.get("/")
@wallet_bp.get("/balance")
@role_required("buyer")
def get_balance():
    """Retrieve wallet balance, currency, and account status for the authenticated buyer.

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    buyer_id = g.current_user.id
    response, status = wallet_service.get_wallet_balance(buyer_id)
    return jsonify(response), status


@wallet_bp.post("/deposit")
@role_required("buyer")
def deposit():
    """Deposit advance funds into prepaid digital wallet.

    Request Body:
        amount (float): Monetary amount in INR (required, > 0).
        payment_method (str): Funding source ('UPI', 'NetBanking', 'Card').
        reference (str): Optional client or bank reference.

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    buyer_id = g.current_user.id
    payload = request.get_json(silent=True) or {}

    amount = payload.get("amount")
    payment_method = payload.get("payment_method", "UPI")
    reference = payload.get("reference")

    response, status = wallet_service.deposit_to_wallet(buyer_id, amount, payment_method, reference)
    return jsonify(response), status


@wallet_bp.get("/transactions")
@role_required("buyer")
def get_transactions():
    """Retrieve complete chronological statement of wallet credits and debits.

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    buyer_id = g.current_user.id
    response, status = wallet_service.get_wallet_transactions(buyer_id)
    return jsonify(response), status


@wallet_bp.post("/pay")
@role_required("buyer")
def pay_transaction():
    """Pay and settle a direct trade using available prepaid wallet balance.

    Request Body:
        transaction_id (int): ID of the direct trade transaction to settle (required).

    Requires:
        Authorization: Bearer <token> (buyer role)
    """
    buyer_id = g.current_user.id
    payload = request.get_json(silent=True) or {}

    transaction_id = payload.get("transaction_id")
    if not transaction_id:
        return {"error": "Validation Error", "message": "Field 'transaction_id' is required."}, 400

    response, status = wallet_service.pay_for_transaction(buyer_id, int(transaction_id))
    return jsonify(response), status

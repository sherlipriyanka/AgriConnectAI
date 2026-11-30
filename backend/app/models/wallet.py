"""Prepaid Wallet database models for buyer funds, payment settlement, and ledger transactions."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict
from app.extensions import db
from app.models.base import BaseModel


class Wallet(BaseModel):
    """Prepaid digital wallet for buyers to hold advance funds and settle direct trades.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        user_id: One-to-one foreign key referencing the owner user (buyer).
        balance: Available spendable balance in INR.
        currency: ISO currency code ('INR').
        status: Account status ('active', 'frozen', 'closed').
    """

    __tablename__ = "wallets"

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    balance = db.Column(db.Float, default=0.0, nullable=False)
    currency = db.Column(db.String(10), default="INR", nullable=False)
    status = db.Column(db.String(20), default="active", nullable=False)

    # Relationships
    user = db.relationship(
        "User",
        backref=db.backref("wallet", uselist=False, cascade="all, delete-orphan"),
    )
    transactions = db.relationship(
        "WalletTransaction",
        backref="wallet",
        cascade="all, delete-orphan",
        lazy="dynamic",
        order_by="desc(WalletTransaction.created_at)",
    )

    @staticmethod
    def generate_reference(prefix: str = "WAL") -> str:
        """Generate unique wallet transaction reference."""
        ts = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
        token = uuid.uuid4().hex[:6].upper()
        return f"{prefix}-{ts}-{token}"

    def to_dict(self, include_transactions: bool = False, limit: int = 10) -> Dict[str, Any]:
        """Convert wallet instance to dictionary with optional recent ledger logs."""
        data = super().to_dict()
        data["balance"] = round(float(self.balance), 2)
        if include_transactions:
            recent_txns = self.transactions.limit(limit).all()
            data["recent_transactions"] = [t.to_dict() for t in recent_txns]
        return data


class WalletTransaction(BaseModel):
    """Immutable ledger statement for wallet credits (deposits, refunds) and debits (purchases).

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        wallet_id: Reference to the parent Wallet.
        transaction_type: 'credit' (funds added) or 'debit' (funds deducted).
        amount: Transaction amount in INR.
        balance_after: Wallet balance immediately following this entry.
        reference: Unique reference code for tracking.
        description: Readable purpose (e.g., 'UPI Deposit', 'Settlement for TXN-...').
        payment_method: Funding channel ('UPI', 'Card', 'NetBanking', 'TradeSettlement').
    """

    __tablename__ = "wallet_transactions"

    wallet_id = db.Column(
        db.Integer,
        db.ForeignKey("wallets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    transaction_type = db.Column(db.String(20), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    balance_after = db.Column(db.Float, nullable=False)
    reference = db.Column(db.String(64), nullable=False, index=True)
    description = db.Column(db.String(255), nullable=True)
    payment_method = db.Column(db.String(50), nullable=True, default="UPI")

    def to_dict(self) -> Dict[str, Any]:
        """Convert wallet transaction to dictionary with rounded monetary values."""
        data = super().to_dict()
        data["amount"] = round(float(self.amount), 2)
        data["balance_after"] = round(float(self.balance_after), 2)
        return data

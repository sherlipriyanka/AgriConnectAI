"""Farmer Rewards database models for gamification, loyalty tiers, and activity milestones."""

from typing import Dict, Any
from app.extensions import db
from app.models.base import BaseModel


class FarmerReward(BaseModel):
    """Farmer gamification and loyalty points account.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        farmer_id: One-to-one foreign key pointing to the farmer user.
        total_points: Lifetime earned points (used for tier elevation).
        current_points: Redeemable point balance.
        redeemed_points: Points already redeemed for coupons/vouchers.
        tier: Current loyalty tier ('Bronze', 'Silver', 'Gold').
    """

    __tablename__ = "farmer_rewards"

    farmer_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    total_points = db.Column(db.Integer, default=0, nullable=False)
    current_points = db.Column(db.Integer, default=0, nullable=False)
    redeemed_points = db.Column(db.Integer, default=0, nullable=False)
    tier = db.Column(db.String(20), default="Bronze", nullable=False)

    # Relationships
    farmer = db.relationship(
        "User",
        backref=db.backref("reward_account", uselist=False, cascade="all, delete-orphan"),
    )
    history = db.relationship(
        "RewardHistory",
        backref="reward_account",
        cascade="all, delete-orphan",
        lazy="dynamic",
        order_by="desc(RewardHistory.created_at)",
    )

    TIER_THRESHOLDS = {
        "Bronze": 0,
        "Silver": 200,
        "Gold": 500,
    }

    @staticmethod
    def calculate_tier(total_points: int) -> str:
        """Calculate the loyalty tier based on lifetime earned points."""
        if total_points >= 500:
            return "Gold"
        if total_points >= 200:
            return "Silver"
        return "Bronze"

    def points_to_next_tier(self) -> Dict[str, Any]:
        """Compute progress and remaining points required for next tier."""
        if self.tier == "Bronze":
            return {
                "next_tier": "Silver",
                "points_required": 200,
                "points_remaining": max(0, 200 - self.total_points),
                "progress_percentage": round(min(100.0, (self.total_points / 200.0) * 100), 1),
            }
        if self.tier == "Silver":
            return {
                "next_tier": "Gold",
                "points_required": 500,
                "points_remaining": max(0, 500 - self.total_points),
                "progress_percentage": round(
                    min(100.0, ((self.total_points - 200) / 300.0) * 100), 1
                ),
            }
        return {
            "next_tier": "Max Tier Reached",
            "points_required": 500,
            "points_remaining": 0,
            "progress_percentage": 100.0,
        }

    def to_dict(self, include_history: bool = False, history_limit: int = 10) -> Dict[str, Any]:
        """Serialize reward account with tier progression details."""
        data = super().to_dict()
        data["tier_progress"] = self.points_to_next_tier()
        if include_history:
            recent_logs = self.history.limit(history_limit).all()
            data["recent_history"] = [log.to_dict() for log in recent_logs]
        return data


class RewardHistory(BaseModel):
    """Immutable audit log of reward points earned or redeemed.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        reward_id: Reference to the parent FarmerReward account.
        points: Points change (positive for earned, negative for redeemed).
        event_type: Category ('registration', 'crop_listing', 'trade_completed', 'redemption').
        description: Readable reason/activity description.
        balance_after: Current redeemable balance following this transaction.
    """

    __tablename__ = "reward_history"

    reward_id = db.Column(
        db.Integer,
        db.ForeignKey("farmer_rewards.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    points = db.Column(db.Integer, nullable=False)
    event_type = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(255), nullable=True)
    balance_after = db.Column(db.Integer, nullable=False)

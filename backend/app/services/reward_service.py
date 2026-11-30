"""Farmer Rewards service for gamification, point awards, tier management, and redemption."""

import uuid
from typing import Any, Dict, Tuple
from app.extensions import db
from app.models.reward import FarmerReward, RewardHistory


def get_or_create_farmer_reward(farmer_id: int) -> FarmerReward:
    """Retrieve existing FarmerReward account or initialize a new one.

    Args:
        farmer_id: User ID of the farmer.

    Returns:
        FarmerReward database instance.
    """
    reward = FarmerReward.query.filter_by(farmer_id=farmer_id).first()
    if not reward:
        reward = FarmerReward(
            farmer_id=farmer_id,
            total_points=0,
            current_points=0,
            redeemed_points=0,
            tier="Bronze",
        )
        db.session.add(reward)
        db.session.flush()
    return reward


def award_farmer_points(
    farmer_id: int,
    points: int,
    event_type: str,
    description: str,
) -> FarmerReward:
    """Award milestone reward points to a farmer and elevate tier if threshold is crossed.

    Args:
        farmer_id: Farmer's user ID.
        points: Positive integer point value to award.
        event_type: Event category ('registration', 'crop_listing', 'trade_completed').
        description: Readable reason for points.

    Returns:
        Updated FarmerReward instance.
    """
    reward = get_or_create_farmer_reward(farmer_id)
    reward.total_points += points
    reward.current_points += points
    reward.tier = FarmerReward.calculate_tier(reward.total_points)

    history_entry = RewardHistory(
        reward_id=reward.id,
        points=points,
        event_type=event_type,
        description=description,
        balance_after=reward.current_points,
    )
    db.session.add(history_entry)
    db.session.commit()
    return reward


def get_farmer_rewards_summary(farmer_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve complete reward account details, tier status, and transaction history.

    Args:
        farmer_id: User ID of the farmer.

    Returns:
        Tuple of (response_dict, status_code).
    """
    reward = get_or_create_farmer_reward(farmer_id)
    history_entries = reward.history.all()

    return {
        "reward_account": {
            "farmer_id": reward.farmer_id,
            "total_points": reward.total_points,
            "current_points": reward.current_points,
            "redeemed_points": reward.redeemed_points,
            "tier": reward.tier,
            "tier_progress": reward.points_to_next_tier(),
            "history": [h.to_dict() for h in history_entries],
        }
    }, 200


def redeem_farmer_points(
    farmer_id: int,
    points_to_redeem: int,
    redemption_option: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Redeem farmer loyalty points for partner discounts or platform vouchers.

    Args:
        farmer_id: User ID of the requesting farmer.
        points_to_redeem: Number of points to redeem (minimum 50).
        redemption_option: Type of perk ('fertilizer_discount', 'transport_voucher', 'equipment_rental').

    Returns:
        Tuple of (response_dict, status_code).
    """
    if not isinstance(points_to_redeem, int) or points_to_redeem <= 0:
        return {
            "error": "Validation Error",
            "message": "Field 'points' must be a positive integer greater than 0.",
        }, 400

    if points_to_redeem < 50:
        return {
            "error": "Validation Error",
            "message": "Minimum redemption threshold is 50 points.",
        }, 400

    reward = get_or_create_farmer_reward(farmer_id)

    if reward.current_points < points_to_redeem:
        return {
            "error": "Bad Request",
            "message": (
                f"Insufficient points. You have {reward.current_points} points available, "
                f"but requested to redeem {points_to_redeem} points."
            ),
        }, 400

    # Calculate monetary voucher value (e.g. 1 point = Rs. 2 in partner vouchers)
    voucher_value = points_to_redeem * 2.0
    voucher_code = f"AGRI-{reward.tier.upper()}-{uuid.uuid4().hex[:8].upper()}"
    option_name = redemption_option or "partner_store_voucher"

    reward.current_points -= points_to_redeem
    reward.redeemed_points += points_to_redeem

    history_entry = RewardHistory(
        reward_id=reward.id,
        points=-points_to_redeem,
        event_type="redemption",
        description=f"Redeemed {points_to_redeem} points for {option_name} (Code: {voucher_code})",
        balance_after=reward.current_points,
    )
    db.session.add(history_entry)
    db.session.commit()

    return {
        "message": f"Successfully redeemed {points_to_redeem} points!",
        "voucher": {
            "voucher_code": voucher_code,
            "estimated_value_inr": voucher_value,
            "category": option_name,
            "farmer_tier": reward.tier,
        },
        "remaining_points": reward.current_points,
        "total_redeemed": reward.redeemed_points,
    }, 200

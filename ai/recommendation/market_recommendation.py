"""
AgriConnect AI - Geographic & Economic Market Recommendation Engine.
Ranks agricultural wholesale mandis based on net price realization,
transport logistics cost, geographic distance, and demand absorption capacity.
"""

import os
import pandas as pd
import numpy as np
from ai.utils.data_processor import (
    load_market_data,
    estimate_distance_to_mandi,
    MANDI_COORDINATES
)

TRANSPORT_RATE_PER_QTL_KM = 0.04  # ~₹4.00 per quintal per 100 km
BASE_HANDLING_PER_QTL = 15.0      # Base loading/unloading mandi handling cost

class MarketRecommender:
    """
    Multi-criteria ranking engine for market selection.
    """
    def __init__(self, data_path=None):
        self.data_path = data_path
        self._df = None

    def _ensure_data(self):
        if self._df is None:
            self._df = load_market_data(self.data_path)

    def recommend_markets(self, crop_name, quantity_qtl=50.0, farmer_state="Punjab", farmer_district=None, top_k=5):
        """
        Rank mandis for a farmer's crop harvest.
        """
        self._ensure_data()
        df = self._df

        # Filter by crop
        crop_df = df[df["crop_name"].str.lower() == crop_name.strip().lower()]
        if crop_df.empty:
            raise ValueError(f"Crop '{crop_name}' is not recognized in market database.")

        # Get latest day records for each mandi trading this crop
        latest_date = crop_df["date"].max()
        latest_records = crop_df[crop_df["date"] == latest_date].copy()

        if latest_records.empty:
            # Fallback to the most recent record per market
            latest_records = crop_df.sort_values(by="date").groupby("market_name").last().reset_index()

        quantity_qtl = float(quantity_qtl) if quantity_qtl > 0 else 1.0

        candidates = []
        for _, row in latest_records.iterrows():
            mandi_name = row["market_name"]
            modal_price = float(row["modal_price"])
            demand_rating = str(row["demand_rating"])
            arrivals = int(row["arrivals_in_qtl"])

            # Compute estimated road distance
            distance_km = estimate_distance_to_mandi(farmer_state, farmer_district, mandi_name)

            # Transport logistics cost calculation
            transport_cost_per_qtl = round(BASE_HANDLING_PER_QTL + (distance_km * TRANSPORT_RATE_PER_QTL_KM), 2)
            net_price_per_qtl = round(modal_price - transport_cost_per_qtl, 2)

            total_gross = round(modal_price * quantity_qtl, 2)
            total_transport = round(transport_cost_per_qtl * quantity_qtl, 2)
            total_net = round(net_price_per_qtl * quantity_qtl, 2)

            candidates.append({
                "market_name": mandi_name,
                "state": row["state"],
                "district": row["district"],
                "modal_price": modal_price,
                "min_price": float(row["min_price"]),
                "max_price": float(row["max_price"]),
                "distance_km": distance_km,
                "transport_cost_per_qtl": transport_cost_per_qtl,
                "total_transport_cost": total_transport,
                "net_price_per_qtl": net_price_per_qtl,
                "total_gross_realization": total_gross,
                "total_net_realization": total_net,
                "demand_rating": demand_rating,
                "arrivals_qtl": arrivals
            })

        if not candidates:
            return {"crop_name": crop_name, "recommendations": []}

        # Multi-attribute scoring
        max_net = max(c["net_price_per_qtl"] for c in candidates)
        min_net = min(c["net_price_per_qtl"] for c in candidates)
        net_range = max(1.0, max_net - min_net)

        min_dist = min(c["distance_km"] for c in candidates)
        max_dist = max(c["distance_km"] for c in candidates)
        dist_range = max(1.0, max_dist - min_dist)

        for c in candidates:
            # Net price normalized (0 to 100, 50% weight)
            net_score = ((c["net_price_per_qtl"] - min_net) / net_range) * 50.0

            # Proximity normalized (lower distance = higher score, 30% weight)
            dist_score = (1.0 - ((c["distance_km"] - min_dist) / dist_range)) * 30.0

            # Demand score (20% weight)
            demand_bonus = 20.0 if c["demand_rating"] == "High" else (12.0 if c["demand_rating"] == "Moderate" else 5.0)

            composite_score = round(net_score + dist_score + demand_bonus, 1)
            c["match_score"] = composite_score

            # Plain english rationale
            reasons = []
            if c["net_price_per_qtl"] >= max_net * 0.98:
                reasons.append("Highest net realization after transport deductions")
            if c["distance_km"] <= 50.0:
                reasons.append("Low logistical transit risk and minimal travel time")
            if c["demand_rating"] == "High":
                reasons.append("High buyer demand & rapid lot auction clearance")
            if not reasons:
                reasons.append("Stable regional mandi pricing with steady volume absorption")

            c["recommendation_reason"] = " • ".join(reasons)

        # Sort by composite match score descending
        candidates.sort(key=lambda x: x["match_score"], reverse=True)

        for rank, c in enumerate(candidates, 1):
            c["rank"] = rank

        top_candidates = candidates[:top_k]

        best_net = max(candidates, key=lambda x: x["total_net_realization"])
        closest = min(candidates, key=lambda x: x["distance_km"])

        return {
            "crop_name": crop_name.strip().title(),
            "quantity_qtl": quantity_qtl,
            "farmer_location": {
                "state": farmer_state,
                "district": farmer_district or "Regional Zone"
            },
            "top_market_by_net_profit": {
                "market_name": best_net["market_name"],
                "total_net_realization": best_net["total_net_realization"],
                "net_price_per_qtl": best_net["net_price_per_qtl"]
            },
            "closest_local_market": {
                "market_name": closest["market_name"],
                "distance_km": closest["distance_km"],
                "modal_price": closest["modal_price"]
            },
            "recommendations": top_candidates
        }

_recommender_instance = None

def get_market_recommender():
    global _recommender_instance
    if _recommender_instance is None:
        _recommender_instance = MarketRecommender()
    return _recommender_instance

"""
AgriConnect AI - Demand Forecasting & Arrivals Trend Analysis.
Analyzes mandi arrival volumes, seasonal supply pressure, and market demand ratings
to generate structured chart data and supply-demand diagnostics.
"""

import os
import pandas as pd
import numpy as np
from ai.utils.data_processor import load_market_data

class DemandForecaster:
    """
    Forecasting and trend analytics for agricultural market demand and mandi arrivals.
    """
    def __init__(self, data_path=None):
        self.data_path = data_path
        self._df = None

    def _ensure_data(self):
        if self._df is None:
            self._df = load_market_data(self.data_path)

    def analyze_crop_demand(self, crop_name, market_name=None):
        """
        Analyze demand pressure and arrival trajectories for a specific crop.
        """
        self._ensure_data()
        df = self._df

        subset = df[df["crop_name"].str.lower() == crop_name.strip().lower()]
        if subset.empty:
            raise ValueError(f"Crop '{crop_name}' not found in market dataset.")

        if market_name:
            mandi_sub = subset[subset["market_name"].str.lower() == market_name.strip().lower()]
            if not mandi_sub.empty:
                subset = mandi_sub

        subset = subset.sort_values(by="date").reset_index(drop=True)
        recent_7 = subset.tail(7)
        recent_30 = subset.tail(30)

        current_arrivals = int(subset.iloc[-1]["arrivals_in_qtl"])
        avg_arrivals_7d = round(float(recent_7["arrivals_in_qtl"].mean()), 1)
        avg_arrivals_30d = round(float(recent_30["arrivals_in_qtl"].mean()), 1)

        arrivals_change_pct = round(
            ((current_arrivals - avg_arrivals_7d) / (avg_arrivals_7d + 1e-5)) * 100, 1
        )

        # Price momentum
        latest_price = float(subset.iloc[-1]["modal_price"])
        avg_price_7d = float(recent_7["modal_price"].mean())
        price_change_pct = round(((latest_price - avg_price_7d) / (avg_price_7d + 1e-5)) * 100, 1)

        # Demand pressure determination
        if price_change_pct > 2.0 and arrivals_change_pct < -5.0:
            demand_pressure = "High"
            demand_insight = "Strong buyer competition with constrained arrivals pushing prices upward."
        elif price_change_pct < -2.0 and arrivals_change_pct > 10.0:
            demand_pressure = "Low"
            demand_insight = "Heavy seasonal arrivals causing brief market oversupply."
        else:
            demand_pressure = "Moderate"
            demand_insight = "Balanced supply-demand dynamic with steady buyer absorption."

        # Recent daily time series for charting
        time_series = []
        for _, row in recent_7.iterrows():
            time_series.append({
                "date": str(row["date"])[:10],
                "arrivals_qtl": int(row["arrivals_in_qtl"]),
                "modal_price": float(row["modal_price"]),
                "demand_rating": row["demand_rating"]
            })

        return {
            "crop_name": crop_name.strip().title(),
            "market_name": market_name or "All Regional Mandis",
            "current_arrivals_qtl": current_arrivals,
            "avg_arrivals_7d_qtl": avg_arrivals_7d,
            "avg_arrivals_30d_qtl": avg_arrivals_30d,
            "arrivals_change_pct": arrivals_change_pct,
            "latest_modal_price": latest_price,
            "price_change_pct_7d": price_change_pct,
            "demand_pressure": demand_pressure,
            "demand_insight": demand_insight,
            "recent_series": time_series
        }

    def get_market_overview(self):
        """
        Produce a system-wide market intelligence summary across all major crops.
        """
        self._ensure_data()
        df = self._df
        latest_date = df["date"].max()
        latest_snapshot = df[df["date"] == latest_date]

        crop_summaries = []
        for crop in df["crop_name"].unique():
            c_rows = latest_snapshot[latest_snapshot["crop_name"] == crop]
            if c_rows.empty:
                c_rows = df[df["crop_name"] == crop].tail(10)

            avg_price = round(float(c_rows["modal_price"].mean()), 1)
            min_mandi = c_rows.loc[c_rows["modal_price"].idxmin()]["market_name"] if not c_rows.empty else "N/A"
            max_mandi = c_rows.loc[c_rows["modal_price"].idxmax()]["market_name"] if not c_rows.empty else "N/A"
            max_price = round(float(c_rows["modal_price"].max()), 1) if not c_rows.empty else avg_price
            min_price = round(float(c_rows["modal_price"].min()), 1) if not c_rows.empty else avg_price

            crop_summaries.append({
                "crop_name": crop,
                "category": c_rows.iloc[0]["category"] if not c_rows.empty else "General",
                "avg_price": avg_price,
                "highest_price_mandi": f"{max_mandi} (₹{max_price})",
                "lowest_price_mandi": f"{min_mandi} (₹{min_price})",
                "price_spread": round(max_price - min_price, 1),
                "total_arrivals_qtl": int(c_rows["arrivals_in_qtl"].sum()) if not c_rows.empty else 0
            })

        return {
            "snapshot_date": str(latest_date)[:10],
            "total_crops": len(crop_summaries),
            "crops": crop_summaries
        }

_forecaster_instance = None

def get_demand_forecaster():
    global _forecaster_instance
    if _forecaster_instance is None:
        _forecaster_instance = DemandForecaster()
    return _forecaster_instance

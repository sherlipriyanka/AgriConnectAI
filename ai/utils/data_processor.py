"""
AgriConnect AI - Data Processing & Feature Engineering Utilities.
Handles data ingestion, validation, calendar feature engineering,
cyclical trigonometric encodings, and rolling statistical indicators.
"""

import os
import math
import pandas as pd
import numpy as np
from datetime import datetime

DEFAULT_DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "sample_market_prices.csv")

# Mandi Geographic Coordinates for Proximity & Logistics Calculation
MANDI_COORDINATES = {
    "Khanna": {"state": "Punjab", "district": "Ludhiana", "lat": 30.7046, "lon": 76.2197},
    "Lasalgaon": {"state": "Maharashtra", "district": "Nashik", "lat": 20.1432, "lon": 74.2312},
    "Kolar": {"state": "Karnataka", "district": "Kolar", "lat": 13.1367, "lon": 78.1291},
    "Sehore": {"state": "Madhya Pradesh", "district": "Sehore", "lat": 23.2032, "lon": 77.0844},
    "Karnal": {"state": "Haryana", "district": "Karnal", "lat": 29.6857, "lon": 76.9905},
    "Rajkot": {"state": "Gujarat", "district": "Rajkot", "lat": 22.3039, "lon": 70.8022},
    "Indore": {"state": "Madhya Pradesh", "district": "Indore", "lat": 22.7196, "lon": 75.8577},
    "Agra": {"state": "Uttar Pradesh", "district": "Agra", "lat": 27.1767, "lon": 78.0081},
    "Guntur": {"state": "Andhra Pradesh", "district": "Guntur", "lat": 16.3067, "lon": 80.4365},
    "Hapur": {"state": "Uttar Pradesh", "district": "Hapur", "lat": 28.7306, "lon": 77.7759},
    "Nashik": {"state": "Maharashtra", "district": "Nashik", "lat": 19.9975, "lon": 73.7898},
    "Ludhiana": {"state": "Punjab", "district": "Ludhiana", "lat": 30.9010, "lon": 75.8573},
}

# State centroid approximations for distance estimation when farmer district is generic
STATE_CENTROIDS = {
    "Punjab": {"lat": 31.1471, "lon": 75.3412},
    "Maharashtra": {"lat": 19.7515, "lon": 75.7139},
    "Karnataka": {"lat": 15.3173, "lon": 75.7139},
    "Madhya Pradesh": {"lat": 22.9734, "lon": 78.6569},
    "Haryana": {"lat": 29.0588, "lon": 76.0856},
    "Gujarat": {"lat": 22.2587, "lon": 71.1924},
    "Uttar Pradesh": {"lat": 26.8467, "lon": 80.9462},
    "Andhra Pradesh": {"lat": 15.9129, "lon": 79.7400},
    "Rajasthan": {"lat": 27.0238, "lon": 74.2179},
    "Bihar": {"lat": 25.0961, "lon": 85.3131},
    "West Bengal": {"lat": 22.9868, "lon": 87.8550},
    "Tamil Nadu": {"lat": 11.1271, "lon": 78.6569},
    "Telangana": {"lat": 18.1124, "lon": 79.0193},
}

REQUIRED_COLUMNS = [
    "date", "crop_name", "category", "market_name", "state", "district",
    "min_price", "max_price", "modal_price", "arrivals_in_qtl", "demand_rating"
]

def load_market_data(csv_path=None):
    """
    Load and validate market price dataset.
    """
    path = csv_path or DEFAULT_DATA_PATH
    if not os.path.exists(path):
        raise FileNotFoundError(f"Market dataset file not found at: {path}")

    df = pd.read_csv(path)
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset missing required columns: {missing_cols}")

    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values(by=["crop_name", "market_name", "date"]).reset_index(drop=True)
    return df

def enrich_time_features(df):
    """
    Add calendar, cyclical trigonometric, and seasonal feature columns.
    """
    df = df.copy()
    if not np.issubdtype(df["date"].dtype, np.datetime64):
        df["date"] = pd.to_datetime(df["date"])

    df["year"] = df["date"].dt.year
    df["month"] = df["date"].dt.month
    df["day"] = df["date"].dt.day
    df["day_of_week"] = df["date"].dt.day_of_week
    df["day_of_year"] = df["date"].dt.day_of_year

    # Trigonometric cyclical seasonality encoding
    # Preserves the smooth continuum between Dec (month 12) and Jan (month 1)
    df["sin_month"] = np.sin(2 * np.pi * df["month"] / 12.0)
    df["cos_month"] = np.cos(2 * np.pi * df["month"] / 12.0)
    df["sin_day"] = np.sin(2 * np.pi * df["day_of_year"] / 365.25)
    df["cos_day"] = np.cos(2 * np.pi * df["day_of_year"] / 365.25)

    return df

def add_lag_and_rolling_features(df):
    """
    Calculate price lags and rolling statistical indicators per crop & mandi group.
    """
    df = enrich_time_features(df)
    df = df.sort_values(by=["crop_name", "market_name", "date"]).reset_index(drop=True)

    # Groupby crop and market to calculate localized series features
    groups = df.groupby(["crop_name", "market_name"], group_keys=False)

    df["lag_1"] = groups["modal_price"].shift(1)
    df["lag_7"] = groups["modal_price"].shift(7)
    df["rolling_mean_7"] = groups["modal_price"].transform(lambda x: x.rolling(window=7, min_periods=1).mean())
    df["rolling_std_7"] = groups["modal_price"].transform(lambda x: x.rolling(window=7, min_periods=1).std().fillna(0))
    df["rolling_mean_30"] = groups["modal_price"].transform(lambda x: x.rolling(window=30, min_periods=1).mean())
    df["arrivals_lag_1"] = groups["arrivals_in_qtl"].shift(1)
    df["arrivals_rolling_mean_7"] = groups["arrivals_in_qtl"].transform(lambda x: x.rolling(window=7, min_periods=1).mean())

    # Backfill/forward fill initial rows
    df["lag_1"] = df["lag_1"].bfill().ffill()
    df["lag_7"] = df["lag_7"].bfill().ffill()
    df["arrivals_lag_1"] = df["arrivals_lag_1"].bfill().ffill()

    # Price momentum ratio
    df["price_momentum_7"] = (df["modal_price"] - df["lag_7"]) / (df["lag_7"] + 1e-5)

    return df

def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Calculate the great circle distance between two geographic coordinates in kilometers.
    """
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 1)

def estimate_distance_to_mandi(farmer_state, farmer_district, mandi_name):
    """
    Estimate road distance (km) between farmer location and target mandi.
    If exact coordinates are known, computes Haversine + 1.25 winding road factor.
    """
    mandi_info = MANDI_COORDINATES.get(mandi_name)
    if not mandi_info:
        return 150.0  # Default reasonable regional distance

    # If farmer district matches mandi district
    if farmer_district and mandi_info["district"].lower() == farmer_district.lower():
        return 22.0  # Intra-district distance ~20-30km

    # If farmer state matches mandi state
    farmer_coords = STATE_CENTROIDS.get(farmer_state)
    if farmer_coords:
        straight_line = haversine_distance(
            farmer_coords["lat"], farmer_coords["lon"],
            mandi_info["lat"], mandi_info["lon"]
        )
        # Apply 1.25 road terrain multiplier
        return round(max(30.0, straight_line * 1.25), 1)

    # Inter-state fallback approximation
    return 240.0

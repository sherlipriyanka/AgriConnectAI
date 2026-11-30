"""
AgriConnect AI - Dataset Generator for Agmarknet/eNAM Market Prices.
Generates 365 days of realistic historical market price & arrivals data
for 10 crops across 12 prominent agricultural wholesale mandis.

Data Attributes conform to Agmarknet (Directorate of Marketing & Inspection,
Ministry of Agriculture and Farmers Welfare, Govt of India) standards.
"""

import os
import math
import random
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

# Seed for reproducible realistic data
random.seed(42)
np.random.seed(42)

CROPS = [
    {"name": "Wheat", "category": "Cereal", "base_price": 2275, "volatility": 0.08, "harvest_months": [3, 4, 5]},
    {"name": "Basmati Rice", "category": "Cereal", "base_price": 3850, "volatility": 0.09, "harvest_months": [10, 11, 12]},
    {"name": "Onion", "category": "Vegetable", "base_price": 1950, "volatility": 0.25, "harvest_months": [1, 2, 9, 10]},
    {"name": "Tomato", "category": "Vegetable", "base_price": 1800, "volatility": 0.35, "harvest_months": [6, 7, 8, 12]},
    {"name": "Potato", "category": "Vegetable", "base_price": 1450, "volatility": 0.18, "harvest_months": [1, 2, 3]},
    {"name": "Mustard", "category": "Oilseed", "base_price": 5450, "volatility": 0.10, "harvest_months": [2, 3, 4]},
    {"name": "Soybean", "category": "Oilseed", "base_price": 4600, "volatility": 0.12, "harvest_months": [9, 10, 11]},
    {"name": "Cotton", "category": "Cash Crop", "base_price": 7100, "volatility": 0.11, "harvest_months": [10, 11, 12, 1]},
    {"name": "Maize", "category": "Coarse Cereal", "base_price": 2090, "volatility": 0.10, "harvest_months": [9, 10, 11]},
    {"name": "Gram", "category": "Pulse", "base_price": 5350, "volatility": 0.10, "harvest_months": [2, 3, 4]},
]

MANDIS = [
    {"market_name": "Khanna", "district": "Ludhiana", "state": "Punjab", "lat": 30.70, "lon": 76.22, "crops": ["Wheat", "Basmati Rice", "Maize"]},
    {"market_name": "Lasalgaon", "district": "Nashik", "state": "Maharashtra", "lat": 20.14, "lon": 74.23, "crops": ["Onion", "Tomato", "Soybean", "Maize"]},
    {"market_name": "Kolar", "district": "Kolar", "state": "Karnataka", "lat": 13.13, "lon": 78.13, "crops": ["Tomato", "Potato", "Maize"]},
    {"market_name": "Sehore", "district": "Sehore", "state": "Madhya Pradesh", "lat": 23.20, "lon": 77.08, "crops": ["Wheat", "Soybean", "Gram"]},
    {"market_name": "Karnal", "district": "Karnal", "state": "Haryana", "lat": 29.68, "lon": 76.99, "crops": ["Wheat", "Basmati Rice", "Mustard"]},
    {"market_name": "Rajkot", "district": "Rajkot", "state": "Gujarat", "lat": 22.30, "lon": 70.80, "crops": ["Cotton", "Gram", "Mustard", "Wheat"]},
    {"market_name": "Indore", "district": "Indore", "state": "Madhya Pradesh", "lat": 22.71, "lon": 75.85, "crops": ["Soybean", "Wheat", "Potato", "Onion"]},
    {"market_name": "Agra", "district": "Agra", "state": "Uttar Pradesh", "lat": 27.18, "lon": 78.00, "crops": ["Potato", "Mustard", "Wheat"]},
    {"market_name": "Guntur", "district": "Guntur", "state": "Andhra Pradesh", "lat": 16.30, "lon": 80.43, "crops": ["Cotton", "Maize", "Basmati Rice"]},
    {"market_name": "Hapur", "district": "Hapur", "state": "Uttar Pradesh", "lat": 28.73, "lon": 77.78, "crops": ["Wheat", "Basmati Rice", "Potato", "Mustard"]},
    {"market_name": "Nashik", "district": "Nashik", "state": "Maharashtra", "lat": 19.99, "lon": 73.78, "crops": ["Onion", "Tomato", "Soybean", "Gram"]},
    {"market_name": "Ludhiana", "district": "Ludhiana", "state": "Punjab", "lat": 30.90, "lon": 75.85, "crops": ["Wheat", "Basmati Rice", "Maize", "Potato"]},
]

def generate_market_data(start_date="2025-01-01", days=365):
    start = datetime.strptime(start_date, "%Y-%m-%d")
    rows = []

    for d in range(days):
        current_date = start + timedelta(days=d)
        date_str = current_date.strftime("%Y-%m-%d")
        day_of_year = current_date.timetuple().tm_yday
        month = current_date.month

        for mandi in MANDIS:
            for crop in CROPS:
                # If mandi trades this crop or 50% chance for major general crops
                if crop["name"] not in mandi["crops"] and random.random() > 0.35:
                    continue

                # Seasonal component using sine wave
                seasonal_cycle = math.sin((2 * math.pi * day_of_year) / 365.0)
                harvest_active = month in crop["harvest_months"]

                # Price calculation:
                # During peak harvest, supply rises, modal price dips slightly (4-12%)
                # In off season, price appreciates (5-18%)
                seasonal_adj = -0.08 if harvest_active else 0.06 * seasonal_cycle
                noise = np.random.normal(0, crop["volatility"])

                # Inter-mandi regional premium (e.g. metropolitan demand / processing hub)
                mandi_premium = (hash(mandi["market_name"]) % 7 - 3) * 0.015

                modal_multiplier = 1.0 + seasonal_adj + noise + mandi_premium
                modal_price = round(crop["base_price"] * modal_multiplier, 0)
                modal_price = max(modal_price, crop["base_price"] * 0.6)  # Minimum price floor

                # Spread calculation
                spread_pct = random.uniform(0.04, 0.08)
                min_price = round(modal_price * (1.0 - spread_pct), 0)
                max_price = round(modal_price * (1.0 + spread_pct), 0)

                # Arrivals in Quintals
                base_arrivals = 1200
                if harvest_active:
                    arrivals = int(base_arrivals * random.uniform(2.5, 5.0))
                else:
                    arrivals = int(base_arrivals * random.uniform(0.3, 1.2))

                # Demand Rating based on arrivals & price momentum
                if modal_multiplier > 1.05 and arrivals < base_arrivals * 1.5:
                    demand_rating = "High"
                elif modal_multiplier < 0.95 or arrivals > base_arrivals * 3.0:
                    demand_rating = "Low"
                else:
                    demand_rating = "Moderate"

                rows.append({
                    "date": date_str,
                    "crop_name": crop["name"],
                    "category": crop["category"],
                    "market_name": mandi["market_name"],
                    "state": mandi["state"],
                    "district": mandi["district"],
                    "min_price": float(min_price),
                    "max_price": float(max_price),
                    "modal_price": float(modal_price),
                    "arrivals_in_qtl": arrivals,
                    "demand_rating": demand_rating
                })

    df = pd.DataFrame(rows)
    return df

if __name__ == "__main__":
    output_dir = os.path.dirname(os.path.abspath(__file__))
    output_file = os.path.join(output_dir, "sample_market_prices.csv")
    print("Generating 365 days of Agmarknet/eNAM market price data...")
    df = generate_market_data(start_date="2025-01-01", days=365)
    df.to_csv(output_file, index=False)
    print(f"Generated {len(df)} rows across {df['crop_name'].nunique()} crops and {df['market_name'].nunique()} mandis.")
    print(f"Dataset successfully saved to: {output_file}")

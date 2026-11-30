"""
AgriConnect AI - Machine Learning Crop Price Prediction Engine.
Leverages Scikit-Learn RandomForestRegressor and Ridge regression to forecast
multi-day future modal prices (7, 14, 30 days) with confidence intervals.
"""

import os
from datetime import datetime, timedelta
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

from ai.utils.data_processor import (
    load_market_data,
    add_lag_and_rolling_features,
    enrich_time_features,
)

FEATURE_COLS = [
    "sin_month", "cos_month", "sin_day", "cos_day",
    "day_of_week", "lag_1", "lag_7",
    "rolling_mean_7", "rolling_std_7", "rolling_mean_30",
    "arrivals_lag_1", "arrivals_rolling_mean_7", "price_momentum_7"
]

DISCLAIMER_TEXT = (
    "AI price predictions are statistical estimates based on historical Agmarknet trends "
    "and should be used as a guiding reference alongside local mandi spot conditions."
)

class CropPricePredictor:
    """
    Predictive model for agricultural crop price forecasting.
    """
    def __init__(self, data_path=None):
        self.data_path = data_path
        self._raw_df = None
        self._features_df = None
        self._trained_models = {}  # Cache key: (crop_name, market_name) -> dict

    def _ensure_data_loaded(self):
        if self._features_df is None:
            self._raw_df = load_market_data(self.data_path)
            self._features_df = add_lag_and_rolling_features(self._raw_df)

    def train_or_get_model(self, crop_name, market_name=None):
        """
        Train or retrieve cached RandomForest & Ridge models for a specific crop and market.
        """
        self._ensure_data_loaded()
        cache_key = (crop_name.strip().title(), market_name.strip().title() if market_name else "ALL")

        if cache_key in self._trained_models:
            return self._trained_models[cache_key]

        df = self._features_df
        subset = df[df["crop_name"].str.lower() == crop_name.strip().lower()]
        if subset.empty:
            raise ValueError(f"Crop '{crop_name}' not found in historical dataset.")

        if market_name:
            mandi_subset = subset[subset["market_name"].str.lower() == market_name.strip().lower()]
            if not mandi_subset.empty:
                subset = mandi_subset

        X = subset[FEATURE_COLS]
        y = subset["modal_price"]

        if len(subset) < 20:
            raise ValueError(f"Insufficient training samples ({len(subset)}) for {crop_name} in {market_name or 'All'}")

        # Chronological train-test split (80% train, 20% test)
        split_idx = int(len(subset) * 0.8)
        X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
        y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

        rf_model = RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42, n_jobs=-1)
        rf_model.fit(X_train, y_train)

        ridge_model = Ridge(alpha=1.0)
        ridge_model.fit(X_train, y_train)

        # Evaluate performance on test set
        y_pred = rf_model.predict(X_test)
        mae = float(mean_absolute_error(y_test, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        r2 = float(r2_score(y_test, y_pred))

        # Ridge baseline comparison
        ridge_pred = ridge_model.predict(X_test)
        ridge_rmse = float(np.sqrt(mean_squared_error(y_test, ridge_pred)))

        model_entry = {
            "crop_name": crop_name,
            "market_name": market_name or "All Mandis",
            "rf_model": rf_model,
            "ridge_model": ridge_model,
            "metrics": {
                "mae": round(mae, 2),
                "rmse": round(rmse, 2),
                "r2_score": round(max(0.0, r2), 4),
                "ridge_baseline_rmse": round(ridge_rmse, 2),
                "accuracy_percentage": round(float(max(0.0, min(100.0, (1 - mae / (y_test.mean() + 1e-5)) * 100))), 2)
            },
            "latest_record": subset.iloc[-1].to_dict()
        }

        self._trained_models[cache_key] = model_entry
        return model_entry

    def predict_future_prices(self, crop_name, market_name=None, days_ahead=7):
        """
        Forecast crop prices for the next 7, 14, or 30 days.
        """
        if days_ahead not in [7, 14, 30]:
            days_ahead = 7

        model_bundle = self.train_or_get_model(crop_name, market_name)
        model = model_bundle["rf_model"]
        metrics = model_bundle["metrics"]
        latest = model_bundle["latest_record"]

        current_price = float(latest["modal_price"])
        current_date = pd.to_datetime(latest["date"])
        rmse = metrics["rmse"]

        # Dynamic recursive simulation of future daily feature records
        predictions = []
        running_price = current_price
        running_lag1 = float(latest.get("lag_1", current_price))
        running_lag7 = float(latest.get("lag_7", current_price))
        rolling_mean_7 = float(latest.get("rolling_mean_7", current_price))
        rolling_mean_30 = float(latest.get("rolling_mean_30", current_price))
        rolling_std_7 = float(latest.get("rolling_std_7", 10.0))
        arrivals_lag1 = float(latest.get("arrivals_lag_1", latest.get("arrivals_in_qtl", 1000)))
        arrivals_rolling = float(latest.get("arrivals_rolling_mean_7", arrivals_lag1))

        recent_window = [current_price] * 30

        for step in range(1, days_ahead + 1):
            future_date = current_date + timedelta(days=step)
            month = future_date.month
            day_of_year = future_date.timetuple().tm_yday
            day_of_week = future_date.weekday()

            sin_month = np.sin(2 * np.pi * month / 12.0)
            cos_month = np.cos(2 * np.pi * month / 12.0)
            sin_day = np.sin(2 * np.pi * day_of_year / 365.25)
            cos_day = np.cos(2 * np.pi * day_of_year / 365.25)
            momentum_7 = (running_price - running_lag7) / (running_lag7 + 1e-5)

            feature_vector = pd.DataFrame([{
                "sin_month": sin_month,
                "cos_month": cos_month,
                "sin_day": sin_day,
                "cos_day": cos_day,
                "day_of_week": day_of_week,
                "lag_1": running_price,
                "lag_7": running_lag7,
                "rolling_mean_7": rolling_mean_7,
                "rolling_std_7": rolling_std_7,
                "rolling_mean_30": rolling_mean_30,
                "arrivals_lag_1": arrivals_lag1,
                "arrivals_rolling_mean_7": arrivals_rolling,
                "price_momentum_7": momentum_7
            }])

            pred_val = float(model.predict(feature_vector[FEATURE_COLS])[0])

            # Dampen step jumps to ensure realistic commodity trajectory
            pred_val = round(0.85 * pred_val + 0.15 * running_price, 1)

            # Prediction interval expands slightly over longer forecast horizons
            horizon_spread = rmse * (1.0 + 0.03 * step)
            lower_bound = round(max(0.0, pred_val - horizon_spread), 1)
            upper_bound = round(pred_val + horizon_spread, 1)

            predictions.append({
                "date": future_date.strftime("%Y-%m-%d"),
                "predicted_price": pred_val,
                "min_expected_price": lower_bound,
                "max_expected_price": upper_bound,
                "day_index": step
            })

            # Update rolling values for next step
            recent_window.append(pred_val)
            recent_window.pop(0)
            running_lag7 = recent_window[-7] if len(recent_window) >= 7 else running_price
            running_price = pred_val
            rolling_mean_7 = float(np.mean(recent_window[-7:]))
            rolling_std_7 = float(np.std(recent_window[-7:]))
            rolling_mean_30 = float(np.mean(recent_window))

        # Determine trend direction
        end_pred = predictions[-1]["predicted_price"]
        pct_change = round(((end_pred - current_price) / current_price) * 100, 2)
        if pct_change >= 2.5:
            trend_direction = "Bullish (Rising)"
        elif pct_change <= -2.5:
            trend_direction = "Bearish (Softening)"
        else:
            trend_direction = "Stable (Neutral)"

        return {
            "crop_name": crop_name.strip().title(),
            "market_name": model_bundle["market_name"],
            "currency": "INR",
            "unit": "Quintal (100 kg)",
            "current_price": current_price,
            "forecast_days": days_ahead,
            "projected_price_at_end": end_pred,
            "expected_change_percent": pct_change,
            "trend_direction": trend_direction,
            "metrics": metrics,
            "predictions": predictions,
            "disclaimer": DISCLAIMER_TEXT
        }

# Global singleton predictor instance
_predictor_instance = None

def get_price_predictor():
    global _predictor_instance
    if _predictor_instance is None:
        _predictor_instance = CropPricePredictor()
    return _predictor_instance

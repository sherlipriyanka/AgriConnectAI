"""Market intelligence database models for APMC mandi prices and Agmarknet/eNAM records."""

from typing import Any, Dict
from app.extensions import db
from app.models.base import BaseModel


class MandiPriceRecord(BaseModel):
    """Daily APMC mandi market price record mirroring Agmarknet/eNAM structures.

    Attributes:
        id: Auto-increment primary key (inherited from BaseModel).
        commodity: Name of crop/produce (e.g. 'Wheat', 'Onion', 'Basmati Rice').
        state: State/Province (e.g. 'Punjab', 'Maharashtra', 'Karnataka').
        district: District/Market zone.
        market_name: Specific APMC market yard (e.g. 'Lasalgaon APMC', 'Khanna Mandi').
        variety: Crop cultivar or quality variety (e.g. 'Nashik Red', 'Sharbati', 'Paddy Common').
        min_price: Minimum recorded price in INR per unit.
        max_price: Maximum recorded price in INR per unit.
        modal_price: Modal (most common/volume-weighted) trade clearing price.
        arrival_quantity: Volume of produce arriving at market today.
        unit: Unit of measurement (default: 'quintal').
        record_date: Date string of market record (YYYY-MM-DD).
        source: Benchmark data provider (default: 'Agmarknet/eNAM').
    """

    __tablename__ = "mandi_price_records"

    commodity = db.Column(db.String(100), nullable=False, index=True)
    state = db.Column(db.String(100), nullable=False, index=True)
    district = db.Column(db.String(100), nullable=False, index=True)
    market_name = db.Column(db.String(120), nullable=False)
    variety = db.Column(db.String(100), default="Standard", nullable=False)
    min_price = db.Column(db.Float, nullable=False)
    max_price = db.Column(db.Float, nullable=False)
    modal_price = db.Column(db.Float, nullable=False)
    arrival_quantity = db.Column(db.Float, default=100.0, nullable=False)
    unit = db.Column(db.String(20), default="quintal", nullable=False)
    record_date = db.Column(db.String(20), nullable=False, index=True)
    source = db.Column(db.String(50), default="Agmarknet/eNAM", nullable=False)

    def to_dict(self) -> Dict[str, Any]:
        """Convert mandi record to dictionary with rounded pricing metrics."""
        data = super().to_dict()
        data["min_price"] = round(float(self.min_price), 2)
        data["max_price"] = round(float(self.max_price), 2)
        data["modal_price"] = round(float(self.modal_price), 2)
        data["arrival_quantity"] = round(float(self.arrival_quantity), 2)
        return data

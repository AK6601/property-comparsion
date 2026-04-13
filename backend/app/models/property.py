from pydantic import BaseModel
from typing import Optional


class PropertyBase(BaseModel):
    title: str
    location: str
    folder: str  # Area grouping (e.g., "Munich", "Tokyo")
    price: float
    currency: str = "EUR"
    price_eur: float = 0.0
    size_sqm: float = 0.0
    rooms: Optional[float] = None
    age_years: Optional[int] = None
    hausgeld: Optional[float] = None  # Monthly utilities/maintenance
    hausgeld_currency: str = "EUR"
    hausgeld_eur: Optional[float] = None
    address: Optional[str] = None
    url: Optional[str] = None
    notes: Optional[str] = None
    vault_path: str = ""  # Path within the Obsidian vault


class PropertyInDB(PropertyBase):
    id: int

    model_config = {"from_attributes": True}


class PropertyComparison(BaseModel):
    property_a: PropertyInDB
    property_b: PropertyInDB
    deltas: dict


class AreaStats(BaseModel):
    folder: str
    count: int
    avg_price: float
    avg_price_per_sqm: float
    min_price: float
    max_price: float
    avg_size: float


class SavingsRequest(BaseModel):
    target_property_id: int
    time_horizon_years: int = 10
    annual_appreciation_pct: float = 2.0
    current_savings: float = 0.0
    monthly_return_pct: float = 0.5  # Monthly investment return


class SavingsResult(BaseModel):
    target_price: float
    future_price: float
    current_savings: float
    future_value_of_savings: float
    gap: float
    required_monthly_savings: float
    total_contributed: float
    total_interest_earned: float
    months: int


class IngestRequest(BaseModel):
    url: str
    folder: str = "Uncategorized"

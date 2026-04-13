from fastapi import APIRouter, HTTPException

from app.database import get_property_by_id
from app.models.property import SavingsRequest, SavingsResult
from app.services.financial_service import calculate_savings_plan

router = APIRouter(prefix="/api/savings", tags=["savings"])


@router.post("/", response_model=SavingsResult)
async def compute_savings(req: SavingsRequest):
    prop = await get_property_by_id(req.target_property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    result = calculate_savings_plan(prop["price_eur"], req)
    return result

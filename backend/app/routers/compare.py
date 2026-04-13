from fastapi import APIRouter, HTTPException

from app.database import get_property_by_id
from app.services.ai_service import compare_properties

router = APIRouter(prefix="/api/compare", tags=["compare"])


@router.get("/")
async def compare(a: int, b: int):
    prop_a = await get_property_by_id(a)
    prop_b = await get_property_by_id(b)

    if not prop_a or not prop_b:
        raise HTTPException(status_code=404, detail="One or both properties not found")

    # Calculate deltas
    deltas = {}
    for field in ["price_eur", "size_sqm", "hausgeld_eur", "age_years", "rooms"]:
        val_a = prop_a.get(field)
        val_b = prop_b.get(field)
        if val_a is not None and val_b is not None:
            diff = round(val_b - val_a, 2)
            prefix = "+" if diff > 0 else ""
            if field == "price_eur":
                deltas[field] = f"{prefix}{diff:,.0f} EUR"
            elif field == "size_sqm":
                deltas[field] = f"{prefix}{diff:.1f} m²"
            elif field == "hausgeld_eur":
                deltas[field] = f"{prefix}{diff:,.0f} EUR/mo"
            elif field == "age_years":
                deltas[field] = f"{prefix}{diff} years"
            elif field == "rooms":
                deltas[field] = f"{prefix}{diff:.1f} rooms"

    # Price per m²
    size_a = prop_a.get("size_sqm") or 0
    size_b = prop_b.get("size_sqm") or 0
    if size_a > 0 and size_b > 0:
        ppm_a = prop_a["price_eur"] / size_a
        ppm_b = prop_b["price_eur"] / size_b
        diff = round(ppm_b - ppm_a, 2)
        prefix = "+" if diff > 0 else ""
        deltas["price_per_sqm"] = f"{prefix}{diff:,.0f} EUR/m²"

    return {
        "property_a": prop_a,
        "property_b": prop_b,
        "deltas": deltas,
    }


@router.get("/ai")
async def compare_with_ai(a: int, b: int):
    prop_a = await get_property_by_id(a)
    prop_b = await get_property_by_id(b)

    if not prop_a or not prop_b:
        raise HTTPException(status_code=404, detail="One or both properties not found")

    insights = await compare_properties(prop_a, prop_b)
    return {"insights": insights}

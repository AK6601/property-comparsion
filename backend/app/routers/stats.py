from fastapi import APIRouter

from app.database import get_area_stats, get_global_stats, get_all_properties

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/areas")
async def area_statistics():
    return await get_area_stats()


@router.get("/global")
async def global_statistics():
    return await get_global_stats()


@router.get("/pricing")
async def pricing_analysis():
    """Return each property with its area average and over/under-priced flag."""
    properties = await get_all_properties()
    areas = await get_area_stats()
    area_map = {a["folder"]: a for a in areas}

    result = []
    for p in properties:
        area = area_map.get(p["folder"], {})
        avg_ppm = area.get("avg_price_per_sqm") or 0
        size = p.get("size_sqm")
        prop_ppm = (
            p["price_eur"] / size if isinstance(size, (int, float)) and size > 0 else None
        )

        status = "unknown"
        deviation_pct = None
        if prop_ppm is not None and avg_ppm > 0:
            deviation_pct = round(((prop_ppm - avg_ppm) / avg_ppm) * 100, 1)
            if deviation_pct < -10:
                status = "underpriced"
            elif deviation_pct > 10:
                status = "overpriced"
            else:
                status = "fair"

        result.append({
            **p,
            "price_per_sqm": round(prop_ppm, 2) if prop_ppm else None,
            "area_avg_price_per_sqm": avg_ppm,
            "deviation_pct": deviation_pct,
            "pricing_status": status,
        })

    return result

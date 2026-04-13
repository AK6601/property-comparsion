import os
from pathlib import Path
from fastapi import APIRouter, HTTPException

from app.database import get_all_properties, get_property_by_id, delete_property_by_vault_path
from app.models.property import PropertyInDB
from app.config import settings

router = APIRouter(prefix="/api/properties", tags=["properties"])


@router.get("/", response_model=list[PropertyInDB])
async def list_properties():
    rows = await get_all_properties()
    return rows


@router.get("/{property_id}", response_model=PropertyInDB)
async def get_property(property_id: int):
    prop = await get_property_by_id(property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop


@router.delete("/{property_id}")
async def delete_property(property_id: int):
    """Delete the property file from the vault, and ensure it is removed from DB."""
    prop = await get_property_by_id(property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    
    vault_path = prop["vault_path"]
    vault_file = Path(settings.vault_path) / vault_path
    
    try:
        # Try to delete physical file if it exists
        if vault_file.exists():
            os.remove(vault_file)
            # The background watcher will handle DB deletion, but we return OK
            return {"status": "ok", "message": f"Deleted {vault_file.name}"}
        else:
            # If file is already gone, manually trigger DB cleanup
            await delete_property_by_vault_path(vault_path)
            return {"status": "ok", "message": "File missing, removed from database"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete failed: {e}")

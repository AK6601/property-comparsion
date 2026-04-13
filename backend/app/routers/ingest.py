import os
from pathlib import Path
from fastapi import APIRouter, HTTPException

from app.models.property import IngestRequest
from app.services.scraper_service import ingest_listing
from app.services.vault_sync import sync_property
from app.config import settings

router = APIRouter(prefix="/api/ingest", tags=["ingest"])


@router.get("/folders")
async def get_folders():
    """List all subdirectories in the Properties vault."""
    vault_props = Path(settings.vault_path) / "Properties"
    if not vault_props.exists():
        return ["Uncategorized"]
    
    folders = [
        d.name for d in vault_props.iterdir() 
        if d.is_dir() and not d.name.startswith(".")
    ]
    if "Uncategorized" not in folders:
        folders.append("Uncategorized")
    return sorted(folders)


@router.post("/")
async def ingest_url(req: IngestRequest):
    try:
        file_path = await ingest_listing(req.url, req.folder)
        # Trigger sync immediately
        await sync_property(file_path)
        return {"status": "ok", "file": str(file_path)}
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {e}")

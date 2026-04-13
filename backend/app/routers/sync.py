from fastapi import APIRouter

from app.services.vault_sync import initial_sync

router = APIRouter(prefix="/api/sync", tags=["sync"])


@router.post("/trigger")
async def trigger_sync():
    """Manually trigger a full re-sync from the vault."""
    await initial_sync()
    return {"status": "ok", "message": "Sync completed"}

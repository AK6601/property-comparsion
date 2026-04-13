import asyncio
import logging

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.services.vault_sync import initial_sync, start_watcher, stop_watcher
from app.routers import properties, compare, stats, savings, ingest, sync

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    await initial_sync()
    loop = asyncio.get_running_loop()
    start_watcher(loop)
    yield
    # Shutdown
    stop_watcher()


app = FastAPI(
    title="Housing Planning Dashboard API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(properties.router)
app.include_router(compare.router)
app.include_router(stats.router)
app.include_router(savings.router)
app.include_router(ingest.router)
app.include_router(sync.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}

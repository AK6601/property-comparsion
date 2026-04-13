import asyncio
import logging
from pathlib import Path

import frontmatter
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler, FileSystemEvent

from app.config import settings
from app.database import upsert_property, delete_property_by_vault_path
from app.services.currency_service import convert_to_base

logger = logging.getLogger(__name__)


def _safe_float(val) -> float | None:
    if val is None:
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def _safe_int(val) -> int | None:
    if val is None:
        return None
    try:
        return int(float(val))
    except (TypeError, ValueError):
        return None


def parse_property_file(file_path: Path) -> dict | None:
    """Parse a markdown file with YAML frontmatter into a property dict."""
    try:
        post = frontmatter.load(str(file_path))
        meta = post.metadata

        if not meta:
            return None

        # Required fields
        title = meta.get("title") or file_path.stem
        price = meta.get("price")
        if price is None:
            return None

        try:
            price = float(price)
        except (TypeError, ValueError):
            return None
        currency = str(meta.get("currency", "EUR")).upper()
        location = str(meta.get("location", "Unknown"))
        try:
            size_sqm = float(meta.get("size", meta.get("size_sqm", 0)))
        except (TypeError, ValueError):
            size_sqm = 0.0

        # Derive folder from directory structure
        vault_root = Path(settings.vault_path) / "Properties"
        try:
            relative = file_path.parent.relative_to(vault_root)
            folder = str(relative.parts[0]) if relative.parts else "Uncategorized"
        except ValueError:
            folder = "Uncategorized"

        hausgeld = meta.get("hausgeld")
        hausgeld_currency = str(meta.get("hausgeld_currency", currency)).upper()

        vault_path = str(file_path.relative_to(Path(settings.vault_path)))

        return {
            "title": title,
            "location": location,
            "folder": folder,
            "price": price,
            "currency": currency,
            "size_sqm": size_sqm,
            "rooms": _safe_float(meta.get("rooms")),
            "age_years": _safe_int(meta.get("age_years")),
            "hausgeld": _safe_float(hausgeld),
            "hausgeld_currency": hausgeld_currency,
            "address": meta.get("address"),
            "url": meta.get("url"),
            "notes": post.content.strip() or None,
            "vault_path": vault_path,
        }
    except Exception as e:
        logger.warning(f"Failed to parse {file_path}: {e}")
        return None


async def sync_property(file_path: Path):
    """Parse and upsert a single property file."""
    data = parse_property_file(file_path)
    if data is None:
        return

    # Convert currencies
    data["price_eur"] = await convert_to_base(data["price"], data["currency"])
    if data["hausgeld"] is not None:
        data["hausgeld_eur"] = await convert_to_base(
            data["hausgeld"], data["hausgeld_currency"]
        )

    await upsert_property(data)
    logger.info(f"Synced property: {data['title']} ({data['folder']})")


async def initial_sync():
    """Scan all property files and sync them to the database."""
    vault_props = Path(settings.vault_path) / "Properties"
    if not vault_props.exists():
        logger.warning(f"Properties folder not found: {vault_props}")
        return

    md_files = list(vault_props.rglob("*.md"))
    logger.info(f"Initial sync: found {len(md_files)} property files")

    for f in md_files:
        await sync_property(f)


class VaultEventHandler(FileSystemEventHandler):
    """Watches for file changes in the Properties folder."""

    def __init__(self, loop: asyncio.AbstractEventLoop):
        self.loop = loop

    def _handle(self, event: FileSystemEvent):
        if event.is_directory:
            return
        path = Path(event.src_path)
        if path.suffix != ".md":
            return
        asyncio.run_coroutine_threadsafe(sync_property(path), self.loop)

    def on_created(self, event):
        self._handle(event)

    def on_modified(self, event):
        self._handle(event)

    def on_deleted(self, event):
        if event.is_directory:
            return
        path = Path(event.src_path)
        if path.suffix != ".md":
            return
        vault_path = str(path.relative_to(Path(settings.vault_path)))
        asyncio.run_coroutine_threadsafe(
            delete_property_by_vault_path(vault_path), self.loop
        )


_observer: Observer | None = None


def start_watcher(loop: asyncio.AbstractEventLoop):
    """Start the filesystem watcher for the Properties folder."""
    global _observer
    watch_path = Path(settings.vault_path) / "Properties"
    if not watch_path.exists():
        watch_path.mkdir(parents=True, exist_ok=True)

    handler = VaultEventHandler(loop)
    _observer = Observer()
    _observer.schedule(handler, str(watch_path), recursive=True)
    _observer.start()
    logger.info(f"Watching for changes in: {watch_path}")


def stop_watcher():
    global _observer
    if _observer:
        _observer.stop()
        _observer.join()
        _observer = None

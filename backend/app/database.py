import aiosqlite
import asyncio
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "properties.db"

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS properties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    location TEXT NOT NULL,
    folder TEXT NOT NULL,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'EUR',
    price_eur REAL DEFAULT 0.0,
    size_sqm REAL DEFAULT 0.0,
    rooms REAL,
    age_years INTEGER,
    hausgeld REAL,
    hausgeld_currency TEXT DEFAULT 'EUR',
    hausgeld_eur REAL,
    address TEXT,
    url TEXT,
    notes TEXT,
    vault_path TEXT UNIQUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

_db_lock = asyncio.Lock()


async def get_db() -> aiosqlite.Connection:
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    return db


async def init_db():
    async with _db_lock:
        db = await get_db()
        await db.execute(CREATE_TABLE)
        await db.commit()
        await db.close()


async def upsert_property(data: dict):
    async with _db_lock:
        db = await get_db()
        try:
            columns = list(data.keys())
            placeholders = ", ".join(["?"] * len(columns))
            col_names = ", ".join(columns)
            update_clause = ", ".join(
                [f"{c} = excluded.{c}" for c in columns if c != "vault_path"]
            )

            sql = f"""
                INSERT INTO properties ({col_names})
                VALUES ({placeholders})
                ON CONFLICT(vault_path) DO UPDATE SET
                {update_clause},
                updated_at = CURRENT_TIMESTAMP
            """
            await db.execute(sql, list(data.values()))
            await db.commit()
        finally:
            await db.close()


async def get_all_properties() -> list[dict]:
    db = await get_db()
    try:
        cursor = await db.execute(
            "SELECT * FROM properties ORDER BY folder, title"
        )
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        await db.close()


async def get_property_by_id(property_id: int) -> dict | None:
    db = await get_db()
    try:
        cursor = await db.execute(
            "SELECT * FROM properties WHERE id = ?", (property_id,)
        )
        row = await cursor.fetchone()
        return dict(row) if row else None
    finally:
        await db.close()


async def get_area_stats() -> list[dict]:
    db = await get_db()
    try:
        cursor = await db.execute("""
            SELECT
                folder,
                COUNT(*) as count,
                ROUND(AVG(price_eur), 2) as avg_price,
                ROUND(AVG(CASE WHEN size_sqm > 0 THEN price_eur / size_sqm ELSE NULL END), 2) as avg_price_per_sqm,
                ROUND(MIN(price_eur), 2) as min_price,
                ROUND(MAX(price_eur), 2) as max_price,
                ROUND(AVG(size_sqm), 2) as avg_size
            FROM properties
            GROUP BY folder
            ORDER BY folder
        """)
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        await db.close()


async def get_global_stats() -> dict:
    db = await get_db()
    try:
        cursor = await db.execute("""
            SELECT
                COUNT(*) as total_properties,
                ROUND(AVG(price_eur), 2) as global_avg_price,
                ROUND(AVG(CASE WHEN size_sqm > 0 THEN price_eur / size_sqm ELSE NULL END), 2) as global_avg_price_per_sqm,
                COUNT(DISTINCT folder) as total_areas
            FROM properties
        """)
        row = await cursor.fetchone()
        return dict(row) if row else {}
    finally:
        await db.close()


async def delete_property_by_vault_path(vault_path: str):
    async with _db_lock:
        db = await get_db()
        try:
            await db.execute(
                "DELETE FROM properties WHERE vault_path = ?", (vault_path,)
            )
            await db.commit()
        finally:
            await db.close()

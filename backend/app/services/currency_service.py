import httpx
import asyncio
from datetime import datetime, timedelta, timezone

from app.config import settings

# In-memory cache for exchange rates
_rate_cache: dict[str, float] = {}
_cache_expiry: datetime | None = None
_cache_lock = asyncio.Lock()

# Fallback rates (approximate, used when API is unavailable)
FALLBACK_RATES = {
    "EUR": 1.0,
    "USD": 0.92,
    "GBP": 1.17,
    "JPY": 0.0061,
    "CHF": 1.04,
    "CZK": 0.041,
    "PLN": 0.23,
    "SEK": 0.088,
    "DKK": 0.134,
    "NOK": 0.086,
}


async def get_exchange_rates() -> dict[str, float]:
    """Fetch exchange rates with caching (refreshes every 6 hours)."""
    global _rate_cache, _cache_expiry

    async with _cache_lock:
        now = datetime.now(timezone.utc)
        if _rate_cache and _cache_expiry and now < _cache_expiry:
            return _rate_cache

        base = settings.base_currency
        api_key = settings.exchange_rate_api_key

        if not api_key:
            _rate_cache = FALLBACK_RATES
            _cache_expiry = now + timedelta(hours=24)
            return _rate_cache

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(
                    f"https://v6.exchangerate-api.com/v6/{api_key}/latest/{base}"
                )
                resp.raise_for_status()
                data = resp.json()

            if data.get("result") == "success":
                # API returns rates FROM base currency, we need TO base currency
                raw_rates = data["conversion_rates"]
                _rate_cache = {
                    code: 1.0 / rate if rate > 0 else 0.0
                    for code, rate in raw_rates.items()
                }
                _rate_cache[base] = 1.0
                _cache_expiry = now + timedelta(hours=6)
            else:
                _rate_cache = FALLBACK_RATES
                _cache_expiry = now + timedelta(hours=1)
        except Exception:
            _rate_cache = FALLBACK_RATES
            _cache_expiry = now + timedelta(hours=1)

        return _rate_cache


async def convert_to_base(amount: float, currency: str) -> float:
    """Convert an amount from the given currency to the base currency (EUR)."""
    if currency == settings.base_currency:
        return amount

    rates = await get_exchange_rates()
    rate = rates.get(currency)

    if rate is None:
        # Unknown currency, return as-is
        return amount

    return round(amount * rate, 2)

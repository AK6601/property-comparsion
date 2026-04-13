"""
AI Service — toggleable between Gemini and Ollama via config.

Provides:
  - compare_properties: AI-driven trade-off analysis
  - clean_scraped_data: Convert raw scraped text into structured YAML
"""

import asyncio
import json
import logging
import httpx

from app.config import settings

logger = logging.getLogger(__name__)


COMPARE_PROMPT = r"""You are a professional real estate analyst. Compare these two properties and provide a clean, elegant analysis.

**Property A:**
```json
{property_a}
```

**Property B:**
```json
{property_b}
```

Instructions for your response:
1. Use a clean Markdown structure.
2. Use H3 (###) for main section titles.
3. Use bullet points for key features.
4. Avoid excessive bolding or repetitive symbols.
5. Provide a summary section at the end.
6. Focus on: Price/Value, Location, Condition, and Monthly Costs.

Keep the tone professional and the formatting "airy" and readable. Max 300 words."""


CLEAN_SCRAPED_PROMPT = r"""Extract real estate property data from the following scraped content and return ONLY valid YAML frontmatter.

Required fields (use null if not found):
- title: Property title
- price: Numeric price (no currency symbols)
- currency: Currency code (EUR, JPY, USD, etc.)
- size: Size in square meters (numeric)
- rooms: Number of rooms (numeric)
- age_years: Building age in years (numeric, calculate from build year if given)
- hausgeld: Monthly maintenance/utility cost (numeric)
- hausgeld_currency: Currency of hausgeld
- location: City or area name
- address: Full address if available
- url: The source URL

Scraped content:
{content}

Source URL: {url}

Respond with ONLY the YAML block (no ``` markers), nothing else."""


async def _call_gemini(prompt: str) -> str:
    """Call Gemini API (runs sync SDK in thread to avoid blocking event loop)."""
    try:
        from google import genai

        def _sync_call():
            client = genai.Client(api_key=settings.gemini_api_key)
            response = client.models.generate_content(
                model="gemini-2.0-flash", contents=prompt
            )
            return response.text

        return await asyncio.to_thread(_sync_call)
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return f"AI analysis unavailable: {e}"


async def _call_ollama(prompt: str) -> str:
    """Call local Ollama instance."""
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            url = f"{settings.ollama_base_url}/api/generate"
            payload = {
                "model": settings.ollama_model,
                "prompt": prompt,
                "stream": False,
            }
            logger.info(f"Ollama Request: {url} | Model: {payload['model']}")
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            return resp.json().get("response", "No response from model")
    except Exception as e:
        logger.error(f"Ollama API error: {e}")
        return f"AI analysis unavailable: {e}"


async def _call_ai(prompt: str) -> str:
    if settings.ai_provider == "gemini":
        return await _call_gemini(prompt)
    return await _call_ollama(prompt)


async def compare_properties(prop_a: dict, prop_b: dict) -> str:
    """Generate AI comparison insights for two properties."""
    prompt = COMPARE_PROMPT.format(
        property_a=json.dumps(prop_a, indent=2, default=str),
        property_b=json.dumps(prop_b, indent=2, default=str),
    )
    return await _call_ai(prompt)


async def clean_scraped_data(raw_content: str, url: str) -> str:
    """Use AI to extract structured YAML from scraped content."""
    prompt = CLEAN_SCRAPED_PROMPT.format(content=raw_content[:15000], url=url)
    return await _call_ai(prompt)

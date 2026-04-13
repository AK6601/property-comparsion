"""
Scraper service for extracting real estate listings.
Supports ImmoScout24, Suumo, and generic pages via Playwright + Stealth.
"""

import logging
import re
import asyncio
from pathlib import Path

import yaml
import httpx

from app.config import settings
from app.services.ai_service import clean_scraped_data

logger = logging.getLogger(__name__)


async def scrape_url(url: str) -> str:
    """Scrape a URL using a high-stealth browser configuration."""
    try:
        from playwright.async_api import async_playwright
        from playwright_stealth import Stealth

        async with async_playwright() as p:
            # Launch with specific arguments to reduce bot footprint
            browser = await p.chromium.launch(
                headless=True,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--no-sandbox",
                ]
            )
            
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
                viewport={"width": 1920, "height": 1080},
                device_scale_factor=1,
            )
            
            page = await context.new_page()
            
            # Apply stealth
            stealth_applier = Stealth()
            await stealth_applier.apply_stealth_async(page)
            
            logger.info(f"Scraping with Ultimate Stealth: {url}")
            
            # Navigate with a generous timeout and wait for the page to settle
            await page.goto(url, wait_until="domcontentloaded", timeout=60000)
            await asyncio.sleep(3) # Wait for JS execution
            
            # Simulate a human scroll to trigger lazy-loaded prices/details
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight / 3)")
            await asyncio.sleep(1)
            
            content = await page.content()
            await browser.close()
            
            # Extract text
            text = re.sub(r"<script[^>]*>.*?</script>", " ", content, flags=re.DOTALL)
            text = re.sub(r"<style[^>]*>.*?</style>", " ", text, flags=re.DOTALL)
            text = re.sub(r"<[^>]+>", " ", text)
            text = re.sub(r"\s+", " ", text).strip()
            
            # Diagnostic: Save the last scrape to a file for manual inspection
            try:
                with open("last_scrape.txt", "w", encoding="utf-8") as f:
                    f.write(f"URL: {url}\n\n{text[:20000]}")
            except:
                pass
                
            return text[:15000]
            
    except Exception as e:
        logger.error(f"Ultimate Stealth scraping failed: {e}")
        # Fallback to simple fetch
        try:
            async with httpx.AsyncClient(
                timeout=30,
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36"},
                follow_redirects=True,
            ) as client:
                resp = await client.get(url)
                resp.raise_for_status()
                text = re.sub(r"<[^>]+>", " ", resp.text)
                text = re.sub(r"\s+", " ", text).strip()
                return text[:15000]
        except Exception as fe:
            logger.error(f"Fallback fetch failed: {fe}")
            raise ValueError(f"Could not scrape URL: {e}")


async def ingest_listing(url: str, folder: str) -> Path:
    """
    Scrape a listing URL, use AI to extract YAML data,
    and save as a new .md file in the vault.
    """
    # 1. Scrape
    raw_content = await scrape_url(url)
    
    # Check if we are obviously blocked
    if "roboter" in raw_content.lower() or "security check" in raw_content.lower() or len(raw_content) < 1000:
        logger.warning(f"Bot detection suspected. Content length: {len(raw_content)}")

    # 2. AI cleanup -> YAML
    yaml_text = await clean_scraped_data(raw_content, url)

    # Clean code fences
    yaml_text = yaml_text.strip()
    yaml_text = re.sub(r"^```ya?ml?\s*", "", yaml_text)
    yaml_text = re.sub(r"\s*```$", "", yaml_text)

    # 3. Parse and validate
    try:
        data = yaml.safe_load(yaml_text)
    except yaml.YAMLError as e:
        raise ValueError(f"AI returned invalid YAML: {e}")

    if not isinstance(data, dict) or "title" not in data or data.get("title") == "None" or data.get("price") is None:
        logger.warning(f"AI failed to extract valid data. Raw response was: {yaml_text}")
        raise ValueError("AI could not extract property data from the page (likely bot-blocked)")

    # Ensure URL is preserved
    data["url"] = url

    # 4. Create filename from title
    title = str(data.get("title", "Untitled"))
    safe_title = re.sub(r"[^\w\s-]", "", title)[:80].strip().replace(" ", "-")
    filename = f"{safe_title}.md"

    # 5. Write to vault
    target_dir = Path(settings.vault_path) / "Properties" / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / filename

    # Build frontmatter + content
    frontmatter_str = yaml.dump(data, default_flow_style=False, allow_unicode=True)
    content = f"---\n{frontmatter_str}---\n\n# {title}\n\nIngested from: {url}\n"

    target_path.write_text(content, encoding="utf-8")
    logger.info(f"Ingested listing to: {target_path}")

    return target_path

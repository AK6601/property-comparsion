# 🏠 Housing Planning Dashboard

A full-stack application designed to help you track, analyze, and compare property listings. It uniquely integrates a local knowledge base (like an Obsidian vault) with web scraping and AI-powered insights.

## ✨ Features

- **Smart Ingestion**: Scrape property data directly from URLs using a high-stealth Playwright browser to bypass bot detection.
- **AI-Powered Analysis**: Extract structured YAML from listings and generate elegant, airy Markdown comparisons using local **Ollama** models or **Google Gemini**.
- **Obsidian Integration**: Synchronizes real-time with Markdown files in your vault. Your vault is the single source of truth.
- **Financial Simulation**: Tools to simulate savings and compare property affordability.
- **Dynamic Categories**: Create and manage property folders (e.g., Osaka, Berlin, Ingolstadt) directly from the UI.
- **Clean UI**: A modern Next.js interface with dark mode support and beautiful typography for AI reports.

## 🚀 Quick Start

From the project root, simply run the provided shell script:

\`\`\`bash
chmod +x run.sh
./run.sh
\`\`\`

This script will:
1. Initialize a Python virtual environment.
2. Install all backend and frontend dependencies.
3. Perform health checks for AI services.
4. Start both the FastAPI backend (:8000) and Next.js frontend (:3000).

## ⚙️ Configuration

Copy the example environment file and fill in your keys:

\`\`\`bash
cp .env.example backend/.env
\`\`\`

Key settings in \`backend/.env\`:
- \`AI_PROVIDER\`: "ollama" or "gemini"
- \`OLLAMA_MODEL\`: e.g., "qwen3:8b"
- \`EXCHANGE_RATE_API_KEY\`: For real-time currency conversion.

## 🛠 Tech Stack

- **Frontend**: Next.js 15+, Tailwind CSS 4, React Markdown, Recharts.
- **Backend**: FastAPI, Pydantic v2, SQLite (aiosqlite).
- **Automation**: Playwright + Stealth, Watchdog (file sync).
- **AI**: Ollama (local) or Google Generative AI.

## 📁 Project Structure

- \`frontend/\`: Next.js application.
- \`backend/\`: FastAPI service.
- \`backend/sample_vault/Properties/\`: Where your property Markdown files live.
- \`run.sh\`: Unified startup script.

---
*Created for efficient housing search and planning.*

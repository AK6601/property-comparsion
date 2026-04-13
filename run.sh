#!/usr/bin/env bash
set -e

echo "=== Housing Planning Dashboard ==="

# Start backend
echo "[1/2] Starting FastAPI backend on :8000..."

# Quick health check for local AI
if grep -q "AI_PROVIDER=ollama" backend/.env 2>/dev/null; then
  if ! curl -s http://localhost:11434/api/tags > /dev/null; then
    echo "⚠ Warning: Ollama is not running! AI features will fail."
    echo "  Run 'ollama serve' in another terminal to fix this."
  fi
fi

cd backend
if [ ! -d .venv ]; then
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt
else
  source .venv/bin/activate
fi
uvicorn app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
cd ..

# Start frontend
echo "[2/2] Starting Next.js frontend on :3000..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "Dashboard: http://localhost:3000"
echo "API Docs:  http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait

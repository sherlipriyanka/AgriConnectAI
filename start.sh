#!/usr/bin/env bash

# AgriConnect AI - One-Click Demonstration Startup Script

echo "============================================================"
echo "🌾 Starting AgriConnect AI Direct Trading Platform..."
echo "============================================================"

# Kill any existing processes on ports 5000, 4000, 5173 to prevent conflicts
lsof -ti :5000 | xargs kill -9 2>/dev/null
lsof -ti :4000 | xargs kill -9 2>/dev/null
lsof -ti :5173 | xargs kill -9 2>/dev/null

# 1. Start Python Flask Backend (Port 5000)
echo "🚀 [1/3] Starting Flask API Backend (Port 5000)..."
(cd backend && .venv/bin/python run.py) > backend.log 2>&1 &
BACKEND_PID=$!

# 2. Start Node Real-Time Socket Server (Port 4000)
echo "⚡ [2/3] Starting Real-Time Bidding Socket Server (Port 4000)..."
node server/index.js > server.log 2>&1 &
SERVER_PID=$!

# Wait 2 seconds for backends to initialize
sleep 2

# 3. Start Vite React Frontend (Port 5173)
echo "✨ [3/3] Starting Vite Frontend on http://localhost:5173..."
echo ""
echo "============================================================"
echo "✅ ALL SERVICES ACTIVE & READY FOR DEMO:"
echo "   🌐 Frontend UI:     http://localhost:5173"
echo "   🔌 Flask API:       http://127.0.0.1:5000"
echo "   ⚡ Socket Server:   http://localhost:4000"
echo "------------------------------------------------------------"
echo "🔑 ONE-CLICK EVALUATOR CREDENTIALS:"
echo "   🌾 Farmer: balwinder.singh@agriconnect.in / Password@123"
echo "   🛒 Buyer:  procurement@bigbasket.com    / Password@123"
echo "============================================================"
echo "Press Ctrl+C to stop all servers."

# Trap Ctrl+C to kill background processes gracefully
cleanup() {
    echo ""
    echo "🛑 Stopping all AgriConnect AI services..."
    kill $BACKEND_PID 2>/dev/null
    kill $SERVER_PID 2>/dev/null
    exit 0
}
trap cleanup SIGINT SIGTERM

npm run dev

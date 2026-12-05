#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# Hermes Cyber Suite — Start both local APIs
#
# Run this ONCE on your Kali machine before opening the dashboard.
# Keep this terminal open while using Hermes.
#
# Usage:
#   chmod +x start-apis.sh
#   ./start-apis.sh
# ─────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GREEN='\033[0;32m'
CYAN='\033[0;36m'
ORANGE='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║      HERMES CYBER SUITE — API STARTUP            ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════╝${NC}"
echo ""

# ── Check Node.js ────────────────────────────────────────────
if ! command -v node &>/dev/null; then
  echo -e "${RED}[✗] Node.js not found. Install it:${NC}"
  echo "    sudo apt update && sudo apt install -y nodejs npm"
  exit 1
fi
echo -e "${GREEN}[✓] Node.js: $(node --version)${NC}"

# ── Check Docker ─────────────────────────────────────────────
if command -v docker &>/dev/null; then
  echo -e "${GREEN}[✓] Docker: $(docker --version | cut -d' ' -f3 | tr -d ',')${NC}"
else
  echo -e "${ORANGE}[!] Docker not found — Sandbox tab will be unavailable${NC}"
  echo "    Install: sudo apt install -y docker.io && sudo systemctl start docker"
fi

# ── Kill any old instances ───────────────────────────────────
echo ""
echo -e "${CYAN}[*] Stopping any old API processes...${NC}"
pkill -f "sandbox-api.js" 2>/dev/null && echo "    Stopped old sandbox-api" || true
pkill -f "local-check-api.js" 2>/dev/null && echo "    Stopped old local-check-api" || true
sleep 1

# ── Start Sandbox API (port 7788) ────────────────────────────
echo ""
echo -e "${CYAN}[*] Starting Sandbox API on port 7788...${NC}"
node "${SCRIPT_DIR}/sandbox/sandbox-api.js" &
SANDBOX_PID=$!
sleep 1

if kill -0 $SANDBOX_PID 2>/dev/null; then
  echo -e "${GREEN}[✓] Sandbox API started (PID $SANDBOX_PID)${NC}"
else
  echo -e "${RED}[✗] Sandbox API failed to start${NC}"
fi

# ── Start Local Check API (port 7789) ────────────────────────
echo -e "${CYAN}[*] Starting Local Check API on port 7789...${NC}"
node "${SCRIPT_DIR}/sandbox/local-check-api.js" &
CHECK_PID=$!
sleep 1

if kill -0 $CHECK_PID 2>/dev/null; then
  echo -e "${GREEN}[✓] Local Check API started (PID $CHECK_PID)${NC}"
else
  echo -e "${RED}[✗] Local Check API failed to start${NC}"
fi

# ── Start Setup API (port 7790) — requires sudo for install steps ─
echo -e "${CYAN}[*] Starting Setup API on port 7790...${NC}"
# Run as root if available (needed for apt-get, systemctl, etc.)
if [ "$(id -u)" -eq 0 ]; then
  node "${SCRIPT_DIR}/sandbox/setup-api.js" &
  SETUP_PID=$!
else
  sudo node "${SCRIPT_DIR}/sandbox/setup-api.js" &
  SETUP_PID=$!
fi
sleep 1

if kill -0 $SETUP_PID 2>/dev/null; then
  echo -e "${GREEN}[✓] Setup API started (PID $SETUP_PID)${NC}"
else
  echo -e "${ORANGE}[!] Setup API not started (needs sudo) — install buttons will show copy mode${NC}"
  SETUP_PID=""
fi

# ── Start Dashboard (port 3000) ──────────────────────────────
echo -e "${CYAN}[*] Starting Dashboard on port 3000...${NC}"
DASHBOARD_DIR="${SCRIPT_DIR}/dashboard"
DASHBOARD_PID=""

if [ -d "$DASHBOARD_DIR/node_modules" ]; then
  cd "$DASHBOARD_DIR"
  BROWSER=none npm start &>/tmp/hermes-dashboard.log &
  DASHBOARD_PID=$!
  cd "$SCRIPT_DIR"
  sleep 3
  if kill -0 $DASHBOARD_PID 2>/dev/null; then
    echo -e "${GREEN}[✓] Dashboard started (PID $DASHBOARD_PID)${NC}"
  else
    echo -e "${ORANGE}[!] Dashboard failed — run: cd dashboard && npm start${NC}"
    DASHBOARD_PID=""
  fi
else
  echo -e "${ORANGE}[!] Dashboard not installed — run: cd dashboard && npm install${NC}"
fi

# ── Summary ──────────────────────────────────────────────────
echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║      HERMES CYBER SUITE — ALL SERVICES UP        ║${NC}"
echo -e "${CYAN}╠══════════════════════════════════════════════════╣${NC}"
echo -e "${CYAN}║${NC}  🌐 Dashboard    →  http://localhost:3000        ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}  🐳 Sandbox API  →  http://127.0.0.1:7788       ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}  🔍 Check API    →  http://127.0.0.1:7789       ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}  🔧 Setup API    →  http://127.0.0.1:7790       ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}                                                  ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}  ${GREEN}Open browser → http://localhost:3000${NC}           ${CYAN}║${NC}"
echo -e "${CYAN}║${NC}  Press Ctrl+C to stop everything                 ${CYAN}║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════╝${NC}"
echo ""

# ── Wait and handle Ctrl+C ───────────────────────────────────
trap "echo ''; echo -e '${ORANGE}[*] Stopping all services...${NC}'; kill $SANDBOX_PID $CHECK_PID ${SETUP_PID} ${DASHBOARD_PID} 2>/dev/null; echo -e '${GREEN}[✓] Done${NC}'; exit 0" INT TERM

wait $SANDBOX_PID $CHECK_PID

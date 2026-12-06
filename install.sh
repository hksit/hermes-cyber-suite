#!/bin/bash
# ============================================================
#  Hermes Cyber Suite — Student Setup Script
#  Usage: bash install.sh
#
#  What this does:
#    1. Checks/installs Node.js (minimum requirement)
#    2. Installs dashboard dependencies (npm install)
#    3. Builds the React app (npm run build)
#    4. Starts the app on port 3000
#    5. Opens browser → everything else happens inside the app
#
#  Student flow:
#    git clone https://github.com/hksit/hermes-cyber-suite.git
#    cd hermes-cyber-suite
#    bash install.sh
# ============================================================

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m'

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DASHBOARD_DIR="$REPO_DIR/dashboard"
PORT=3000

echo ""
echo -e "${CYAN}${BOLD}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}${BOLD}║       HERMES CYBER SUITE — SETUP         ║${NC}"
echo -e "${CYAN}${BOLD}╚══════════════════════════════════════════╝${NC}"
echo ""

# ── Helper functions ──────────────────────────────────────────
ok()   { echo -e "  ${GREEN}✅  $1${NC}"; }
info() { echo -e "  ${CYAN}→   $1${NC}"; }
warn() { echo -e "  ${YELLOW}⚠   $1${NC}"; }
fail() { echo -e "  ${RED}❌  $1${NC}"; }
step() { echo -e "\n${BOLD}┌─ $1${NC}"; }

# ── STEP 1: Check Node.js ─────────────────────────────────────
step "STEP 1 — Node.js"

NODE_OK=false
if command -v node &>/dev/null; then
  NODE_VER=$(node --version 2>/dev/null | sed 's/v//')
  NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
  if [ "$NODE_MAJOR" -ge 16 ] 2>/dev/null; then
    ok "Node.js v$NODE_VER already installed"
    NODE_OK=true
  else
    warn "Node.js v$NODE_VER is too old (need v16+) — upgrading..."
  fi
fi

if [ "$NODE_OK" = false ]; then
  info "Installing Node.js..."
  if command -v apt-get &>/dev/null; then
    sudo apt-get update -qq
    sudo apt-get install -y nodejs npm 2>&1 | tail -3
    ok "Node.js installed via apt"
  elif command -v brew &>/dev/null; then
    brew install node 2>&1 | tail -3
    ok "Node.js installed via Homebrew"
  else
    fail "Cannot auto-install Node.js. Please install Node.js v16+ manually:"
    echo "    https://nodejs.org/en/download"
    exit 1
  fi
fi

# ── STEP 2: Check npm ─────────────────────────────────────────
if ! command -v npm &>/dev/null; then
  info "Installing npm..."
  sudo apt-get install -y npm 2>&1 | tail -2
fi
ok "npm $(npm --version) ready"

# ── STEP 3: Install dashboard dependencies ───────────────────
step "STEP 2 — Dashboard dependencies"

if [ ! -d "$DASHBOARD_DIR" ]; then
  fail "Dashboard directory not found at $DASHBOARD_DIR"
  fail "Make sure you cloned the full repository."
  exit 1
fi

cd "$DASHBOARD_DIR"

if [ ! -d "node_modules" ] || [ ! -f "node_modules/.package-lock.json" ]; then
  info "Running npm install (first time — may take a minute)..."
  npm install --silent 2>&1 | tail -3
  ok "Dependencies installed"
else
  ok "Dependencies already installed"
fi

# ── STEP 4: Build the React app ───────────────────────────────
step "STEP 3 — Building app"

info "Building dashboard (React → production build)..."
npm run build 2>&1 | grep -E "(error|warning|compiled|failed)" | head -10 || true

if [ ! -d "build" ] || [ ! -f "build/index.html" ]; then
  fail "Build failed — no build/index.html found"
  fail "Try: cd dashboard && npm install && npm run build"
  exit 1
fi
ok "Dashboard built successfully"

# ── STEP 5: Install serve if needed ──────────────────────────
step "STEP 4 — Web server"

if ! command -v serve &>/dev/null && ! npx serve --version &>/dev/null 2>&1; then
  info "Installing serve..."
  sudo npm install -g serve --silent 2>&1 | tail -2
fi
ok "serve is ready"

# ── STEP 6: Kill any old process on port 3000 ────────────────
OLD_PID=$(lsof -ti:$PORT 2>/dev/null || true)
if [ -n "$OLD_PID" ]; then
  info "Stopping old process on port $PORT..."
  kill "$OLD_PID" 2>/dev/null || true
  sleep 1
fi

# ── STEP 7: Start the app ─────────────────────────────────────
step "STEP 5 — Starting Hermes"

cd "$DASHBOARD_DIR"
nohup npx serve -s build -l $PORT > /tmp/hermes-dashboard.log 2>&1 &
SERVE_PID=$!
echo "$SERVE_PID" > /tmp/hermes-dashboard.pid

# Wait for it to come up
info "Waiting for app to start on port $PORT..."
for i in {1..15}; do
  if curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT" 2>/dev/null | grep -q "200"; then
    break
  fi
  sleep 1
done

if ! kill -0 "$SERVE_PID" 2>/dev/null; then
  fail "App failed to start. Check /tmp/hermes-dashboard.log"
  cat /tmp/hermes-dashboard.log
  exit 1
fi

ok "Hermes running on http://localhost:$PORT (PID $SERVE_PID)"

# ── STEP 8: Open browser ──────────────────────────────────────
step "STEP 6 — Opening browser"

URL="http://localhost:$PORT"

if command -v xdg-open &>/dev/null; then
  xdg-open "$URL" 2>/dev/null &
  ok "Browser opened → $URL"
elif command -v firefox &>/dev/null; then
  firefox "$URL" &>/dev/null &
  ok "Firefox opened → $URL"
elif command -v chromium &>/dev/null; then
  chromium "$URL" &>/dev/null &
  ok "Chromium opened → $URL"
else
  warn "Could not auto-open browser"
  echo -e "  ${BOLD}👉  Open manually: $URL${NC}"
fi

# ── Done ──────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║          ✅  HERMES IS READY!            ║${NC}"
echo -e "${GREEN}${BOLD}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}App URL:${NC}  http://localhost:$PORT"
echo -e "  ${BOLD}Log:${NC}      /tmp/hermes-dashboard.log"
echo -e "  ${BOLD}Stop:${NC}     kill \$(cat /tmp/hermes-dashboard.pid)"
echo ""
echo -e "  ${CYAN}The app will guide you through the rest of the setup.${NC}"
echo -e "  ${CYAN}Follow the wizard inside the browser — no more terminal needed!${NC}"
echo ""

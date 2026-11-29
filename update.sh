#!/bin/bash
# ============================================================
#  Hermes Cyber Suite — Auto Updater (Linux / macOS / WSL2)
#  Double-click or run:  bash update.sh
# ============================================================

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${CYAN}${BOLD}╔══════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}${BOLD}║   HERMES CYBER SUITE — AUTO UPDATER          ║${NC}"
echo -e "${CYAN}${BOLD}╚══════════════════════════════════════════════╝${NC}"
echo ""

# ── 1. Check we are inside the repo ──────────────────────────
if [ ! -f "package.json" ] && [ ! -d "dashboard" ]; then
  echo -e "${RED}✗ Run this script from inside the hermes-cyber-suite folder${NC}"
  exit 1
fi

# ── 2. Check git is available ────────────────────────────────
if ! command -v git &> /dev/null; then
  echo -e "${RED}✗ git not found. Install git first: https://git-scm.com${NC}"
  exit 1
fi

# ── 3. Fetch latest from GitHub ──────────────────────────────
echo -e "${CYAN}[1/4] Checking for updates from GitHub...${NC}"
git fetch origin main --quiet

LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" = "$REMOTE" ]; then
  echo -e "${GREEN}✓ Already up to date! (${LOCAL:0:7})${NC}"
  echo ""
else
  BEHIND=$(git rev-list HEAD..origin/main --count)
  echo -e "${YELLOW}↑ $BEHIND new update(s) available — pulling...${NC}"
  echo ""

  # ── 4. Pull changes ────────────────────────────────────────
  echo -e "${CYAN}[2/4] Downloading updates...${NC}"
  git pull origin main
  echo -e "${GREEN}✓ Code updated to $(git rev-parse --short HEAD)${NC}"
  echo ""

  # ── 5. Install any new dependencies ───────────────────────
  echo -e "${CYAN}[3/4] Installing dependencies...${NC}"
  if [ -d "dashboard" ]; then
    cd dashboard && npm install --silent && cd ..
  else
    npm install --silent
  fi
  echo -e "${GREEN}✓ Dependencies installed${NC}"
  echo ""
fi

# ── 6. Start the dashboard ────────────────────────────────────
echo -e "${CYAN}[4/4] Starting Hermes Cyber Suite...${NC}"
echo ""
echo -e "${GREEN}${BOLD}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║   Dashboard → http://localhost:3000           ║${NC}"
echo -e "${GREEN}${BOLD}╚══════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop the dashboard${NC}"
echo ""

if [ -d "dashboard" ]; then
  cd dashboard && npm start
else
  npm start
fi

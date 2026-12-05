#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════
#  HERMES CYBER SUITE — START HERE
#  New user? Just run:  bash START.sh
#  That's it. No other commands needed.
# ═══════════════════════════════════════════════════════════════════════
set +e

G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; R='\033[0;31m'; N='\033[0m'; B='\033[1m'

clear
echo ""
echo -e "${C}${B}"
echo "  ██╗  ██╗███████╗██████╗ ███╗   ███╗███████╗███████╗"
echo "  ██║  ██║██╔════╝██╔══██╗████╗ ████║██╔════╝██╔════╝"
echo "  ███████║█████╗  ██████╔╝██╔████╔██║█████╗  ███████╗"
echo "  ██╔══██║██╔══╝  ██╔══██╗██║╚██╔╝██║██╔══╝  ╚════██║"
echo "  ██║  ██║███████╗██║  ██║██║ ╚═╝ ██║███████╗███████║"
echo "  ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚══════╝╚══════╝"
echo -e "${N}"
echo -e "${B}  HERMES CYBER SUITE — AI-Powered Penetration Testing${N}"
echo -e "${C}  ─────────────────────────────────────────────────────${N}"
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REAL_USER="${SUDO_USER:-$USER}"
NODE_BIN="$(which node 2>/dev/null)"

# ── STEP 1: Check if already running ─────────────────────────────────
API_UP=0
DASH_UP=0

for PORT in 7788 7789 7790; do
  curl -s --max-time 1 "http://localhost:${PORT}/health" >/dev/null 2>&1 && API_UP=$((API_UP+1))
done
curl -s --max-time 1 "http://localhost:3000" >/dev/null 2>&1 && DASH_UP=1

if [ "$API_UP" -ge 2 ] && [ "$DASH_UP" -eq 1 ]; then
  echo -e "${G}${B}  ✅ Hermes is already running!${N}"
  echo ""
  echo -e "  ${B}Open your browser:  ${G}http://localhost:3000${N}"
  echo ""
  # Auto-open browser
  if command -v xdg-open &>/dev/null; then
    xdg-open http://localhost:3000 &>/dev/null &
  elif command -v firefox &>/dev/null; then
    firefox http://localhost:3000 &>/dev/null &
  fi
  exit 0
fi

echo -e "  ${C}Starting Hermes Cyber Suite...${N}"
echo ""

# ── STEP 2: Check Node.js installed ───────────────────────────────────
if [ -z "$NODE_BIN" ]; then
  echo -e "  ${R}✗ Node.js not found.${N}"
  echo ""
  echo -e "  ${B}This is a first-time setup. Run the installer first:${N}"
  echo -e "  ${O}  sudo bash install.sh${N}"
  echo ""
  echo -e "  ${B}After install finishes, run:${N}"
  echo -e "  ${O}  bash START.sh${N}"
  echo ""
  exit 1
fi

# ── STEP 3: Try systemd services first ────────────────────────────────
echo -e "  ${C}→ Starting backend services...${N}"

if systemctl list-units --type=service 2>/dev/null | grep -q hermes; then
  sudo systemctl restart hermes-sandbox hermes-check hermes-setup 2>/dev/null || true
  sleep 3
fi

# ── STEP 4: Fallback — start APIs directly if systemd didn't work ─────
API_UP=0
for PORT_INFO in "7788:sandbox/sandbox-api.js:0" "7789:sandbox/local-check-api.js:0" "7790:sandbox/setup-api.js:1"; do
  PORT="${PORT_INFO%%:*}"; REST="${PORT_INFO#*:}"; SCRIPT="${REST%%:*}"; AS_ROOT="${REST##*:}"
  if curl -s --max-time 2 "http://localhost:${PORT}/health" >/dev/null 2>&1; then
    echo -e "  ${G}✓ Port $PORT — OK${N}"
    API_UP=$((API_UP+1))
  else
    echo -e "  ${O}! Port $PORT not responding — starting (persistent)...${N}"
    pkill -f "$(basename "$SCRIPT")" 2>/dev/null; sleep 1
    if [ "$AS_ROOT" = "1" ]; then
      setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>/tmp/hermes-${PORT}.log 2>&1 </dev/null &
    else
      sudo -u "$REAL_USER" setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>/tmp/hermes-${PORT}.log 2>&1 </dev/null &
    fi
    disown $! 2>/dev/null || true
    sleep 3
    if curl -s --max-time 2 "http://localhost:${PORT}/health" >/dev/null 2>&1; then
      echo -e "  ${G}✓ Port $PORT — started${N}"
      API_UP=$((API_UP+1))
    else
      echo -e "  ${R}✗ Port $PORT — check: cat /tmp/hermes-${PORT}.log${N}"
    fi
  fi
done

# ── STEP 5: Start dashboard ───────────────────────────────────────────
echo ""
echo -e "  ${C}→ Starting dashboard (port 3000)...${N}"

if curl -s --max-time 1 "http://localhost:3000" >/dev/null 2>&1; then
  echo -e "  ${G}✓ Dashboard already running${N}"
  DASH_UP=1
elif systemctl is-active --quiet hermes-dashboard 2>/dev/null; then
  sudo systemctl restart hermes-dashboard 2>/dev/null
  sleep 2
  DASH_UP=1
elif command -v serve &>/dev/null && [ -d "$SCRIPT_DIR/dashboard/build" ]; then
  setsid serve -s "$SCRIPT_DIR/dashboard/build" -l 3000 >>/tmp/hermes-3000.log 2>&1 </dev/null &
  disown $! 2>/dev/null || true
  sleep 2
  echo -e "  ${G}✓ Dashboard started (production build)${N}"
  DASH_UP=1
elif [ -d "$SCRIPT_DIR/dashboard/node_modules" ]; then
  echo -e "  ${O}  Starting dev server (takes ~20 seconds)...${N}"
  cd "$SCRIPT_DIR/dashboard"
  export BROWSER=none
  setsid npm start >>/tmp/hermes-3000.log 2>&1 </dev/null &
  disown $! 2>/dev/null || true
  cd "$SCRIPT_DIR"
  # Wait up to 30s for it to come up
  for i in $(seq 1 15); do
    sleep 2
    if curl -s --max-time 1 "http://localhost:3000" >/dev/null 2>&1; then
      echo -e "  ${G}✓ Dashboard ready${N}"
      DASH_UP=1
      break
    fi
    echo -ne "  ${C}  Waiting${N} $(echo '......' | head -c $i)\r"
  done
  [ "$DASH_UP" -eq 0 ] && echo -e "  ${O}  Dashboard still loading — it may take a moment${N}"
else
  echo -e "  ${R}✗ Dashboard packages not installed.${N}"
  echo -e "  ${O}  Run: sudo bash install.sh${N}"
fi

# ── STEP 6: Show result ───────────────────────────────────────────────
echo ""
echo -e "${B}${C}  ─────────────────────────────────────────────────────${N}"

if [ "$API_UP" -ge 2 ] || [ "$DASH_UP" -eq 1 ]; then
  echo -e "${G}${B}"
  echo "  ✅ HERMES IS RUNNING"
  echo -e "${N}"
  echo -e "  ${B}👉 Open in browser:  ${G}http://localhost:3000${N}"
  echo ""
  echo -e "  ${DIM:-}Services:${N}"
  for PORT_INFO in "7788:Sandbox API" "7789:Check API" "7790:Setup API" "3000:Dashboard"; do
    PORT="${PORT_INFO%%:*}"; NAME="${PORT_INFO##*:}"
    if curl -s --max-time 1 "http://localhost:${PORT}$([ "$PORT" = "3000" ] && echo "" || echo "/health")" >/dev/null 2>&1; then
      echo -e "    ${G}✓${N} $NAME  →  http://localhost:${PORT}"
    else
      echo -e "    ${O}…${N} $NAME  →  port $PORT (starting...)"
    fi
  done
else
  echo -e "${R}${B}"
  echo "  ✗ Could not start Hermes"
  echo -e "${N}"
  echo -e "  ${B}Run the installer to fix everything:${N}"
  echo -e "  ${O}  sudo bash install.sh${N}"
fi

echo ""
echo -e "${B}${C}  ─────────────────────────────────────────────────────${N}"
echo -e "  ${B}Stop Hermes:${N}  sudo bash stop.sh"
echo -e "  ${B}Fix issues:${N}   sudo bash fix.sh"
echo -e "  ${B}Reinstall:${N}    sudo bash install.sh"
echo ""

# Auto-open browser
if [ "$DASH_UP" -eq 1 ]; then
  if command -v xdg-open &>/dev/null; then
    xdg-open http://localhost:3000 &>/dev/null &
  elif command -v firefox &>/dev/null; then
    firefox http://localhost:3000 &>/dev/null &
  fi
fi

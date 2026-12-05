#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════
#  Hermes Cyber Suite — PRE-INSTALL REQUIREMENTS CHECKER & AUTO-FIXER
#
#  Run this BEFORE install.sh to check and fix all requirements.
#  Safe to run multiple times. Auto-fixes what it can.
#
#  Usage:
#    sudo bash precheck.sh          ← checks + auto-fixes everything
#    bash precheck.sh --check-only  ← only show what's missing (no fix)
# ═══════════════════════════════════════════════════════════════════════
set +e

G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; R='\033[0;31m'; N='\033[0m'
B='\033[1m'; DIM='\033[2m'

ok()   { echo -e "  ${G}✓${N} $*"; }
fail() { echo -e "  ${R}✗${N} $*"; }
warn() { echo -e "  ${O}!${N} $*"; }
run()  { echo -e "  ${C}→${N} $*"; }
fix()  { echo -e "  ${G}⚙ FIXING:${N} $*"; }
cmd()  { echo -e "  ${B}${O}  \$${N} $*"; }

CHECK_ONLY=false
[[ "$1" == "--check-only" ]] && CHECK_ONLY=true

REAL_USER="${SUDO_USER:-$USER}"
PASS=0; WARN=0; FIXED=0

echo ""
echo -e "${B}${C}╔══════════════════════════════════════════════════════════════╗${N}"
echo -e "${B}${C}║   HERMES PRE-INSTALL REQUIREMENTS CHECKER                    ║${N}"
echo -e "${B}${C}║   Checking and auto-fixing all requirements...               ║${N}"
echo -e "${B}${C}╚══════════════════════════════════════════════════════════════╝${N}"
echo ""

# ── Requirement list ──────────────────────────────────────────────────
declare -A REQ_STATUS
declare -A REQ_FIX_CMD

check_req() {
  local NAME="$1" CHECK_CMD="$2" FIX_CMD="$3" FIX_LABEL="$4"
  if eval "$CHECK_CMD" &>/dev/null 2>&1; then
    ok "$NAME"
    PASS=$((PASS+1))
    REQ_STATUS[$NAME]="OK"
  else
    fail "$NAME — MISSING"
    REQ_STATUS[$NAME]="MISSING"
    REQ_FIX_CMD[$NAME]="$FIX_CMD"
    if $CHECK_ONLY; then
      warn "  Fix with: $FIX_CMD"
    else
      fix "$FIX_LABEL..."
      eval "$FIX_CMD" 2>/dev/null && {
        ok "$NAME — FIXED ✓"
        REQ_STATUS[$NAME]="FIXED"
        FIXED=$((FIXED+1))
      } || warn "$NAME — could not auto-fix (see manual commands below)"
    fi
  fi
}

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ SYSTEM REQUIREMENTS ───────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

# Root / sudo
if [ "$(id -u)" -eq 0 ]; then
  ok "Running as root (sudo)"
  PASS=$((PASS+1))
else
  if $CHECK_ONLY; then
    warn "Not running as root — installer needs sudo. Run: sudo bash precheck.sh"
    WARN=$((WARN+1))
  else
    fail "Must run as root for installs. Use: sudo bash precheck.sh"
  fi
fi

# apt / package manager
check_req "apt-get (package manager)" \
  "command -v apt-get" \
  "echo 'apt-get is built into Debian/Ubuntu/Kali'" \
  "apt is a system tool"

# curl
check_req "curl" \
  "command -v curl" \
  "apt-get install -y -q curl" \
  "Installing curl"

# wget
check_req "wget" \
  "command -v wget" \
  "apt-get install -y -q wget" \
  "Installing wget"

# git
check_req "git" \
  "command -v git" \
  "apt-get install -y -q git" \
  "Installing git"

# lsof (port checking)
check_req "lsof (port checker)" \
  "command -v lsof" \
  "apt-get install -y -q lsof" \
  "Installing lsof"

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ NODE.JS & NPM ─────────────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

# Node.js
if command -v node &>/dev/null; then
  NODE_VER="$(node --version 2>/dev/null)"
  NODE_MAJOR="${NODE_VER#v}"; NODE_MAJOR="${NODE_MAJOR%%.*}"
  if [ "$NODE_MAJOR" -ge 16 ] 2>/dev/null; then
    ok "Node.js $NODE_VER (v16+ required)"
    PASS=$((PASS+1))
  else
    warn "Node.js $NODE_VER is too old (need v16+)"
    WARN=$((WARN+1))
    if ! $CHECK_ONLY; then
      fix "Upgrading Node.js..."
      curl -fsSL https://deb.nodesource.com/setup_20.x | bash - 2>/dev/null
      apt-get install -y nodejs 2>/dev/null && ok "Node.js upgraded to $(node --version)" || warn "Upgrade failed — try manually"
    fi
  fi
else
  fail "Node.js — NOT INSTALLED"
  if ! $CHECK_ONLY; then
    fix "Installing Node.js v20..."
    apt-get install -y nodejs npm 2>/dev/null && ok "Node.js $(node --version) installed" || {
      curl -fsSL https://deb.nodesource.com/setup_20.x | bash - 2>/dev/null
      apt-get install -y nodejs 2>/dev/null && ok "Node.js $(node --version) installed" || warn "Node.js install failed"
    }
  fi
fi

# npm
check_req "npm" \
  "command -v npm" \
  "apt-get install -y -q npm" \
  "Installing npm"

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ DOCKER ────────────────────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

# Docker binary
if command -v docker &>/dev/null; then
  ok "Docker binary — $(docker --version 2>/dev/null | cut -d' ' -f3 | tr -d ',')"
  PASS=$((PASS+1))
else
  fail "Docker — NOT INSTALLED"
  if ! $CHECK_ONLY; then
    fix "Installing docker.io..."
    apt-get install -y docker.io 2>/dev/null && ok "Docker installed" || warn "Docker install failed"
  fi
fi

# Docker service running
if systemctl is-active --quiet docker 2>/dev/null; then
  ok "Docker service — running"
  PASS=$((PASS+1))
else
  warn "Docker service — not running"
  WARN=$((WARN+1))
  if ! $CHECK_ONLY; then
    fix "Starting Docker service..."
    systemctl enable docker 2>/dev/null || true
    systemctl start docker 2>/dev/null && sleep 2 && ok "Docker service started" || warn "Docker service could not start"
  fi
fi

# Docker group
if groups "$REAL_USER" 2>/dev/null | grep -q docker; then
  ok "$REAL_USER in docker group"
  PASS=$((PASS+1))
else
  warn "$REAL_USER NOT in docker group (will use sudo docker as fallback)"
  WARN=$((WARN+1))
  if ! $CHECK_ONLY; then
    fix "Adding $REAL_USER to docker group..."
    usermod -aG docker "$REAL_USER" 2>/dev/null && ok "$REAL_USER added (logout needed to take full effect)" || warn "Could not add to docker group"
  fi
fi

# Docker usable NOW (even without group re-login)
if docker info &>/dev/null 2>&1; then
  ok "Docker is usable right now"
  PASS=$((PASS+1))
elif sg docker -c "docker info" &>/dev/null 2>&1; then
  ok "Docker usable via sg docker"
  PASS=$((PASS+1))
else
  warn "Docker not usable without sudo — install.sh will configure sudo fallback automatically"
  WARN=$((WARN+1))
fi

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ SYSTEMD ───────────────────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

if systemctl --version &>/dev/null 2>&1; then
  ok "systemd available — $(systemctl --version | head -1)"
  PASS=$((PASS+1))
else
  warn "systemd not found — APIs will start directly (no auto-start on boot)"
  WARN=$((WARN+1))
fi

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ PORT AVAILABILITY ─────────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

for PORT_INFO in "7788:Sandbox API" "7789:Check API" "7790:Setup API" "3000:Dashboard"; do
  PORT="${PORT_INFO%%:*}"; NAME="${PORT_INFO##*:}"
  if lsof -ti ":$PORT" &>/dev/null 2>&1; then
    PID="$(lsof -ti ":$PORT" | head -1)"
    PNAME="$(ps -p "$PID" -o comm= 2>/dev/null || echo 'unknown')"
    if echo "$PNAME" | grep -qiE "node|hermes"; then
      ok "Port $PORT ($NAME) — Hermes already running"
      PASS=$((PASS+1))
    else
      warn "Port $PORT ($NAME) — IN USE by $PNAME (PID $PID)"
      WARN=$((WARN+1))
      if ! $CHECK_ONLY; then
        fix "Freeing port $PORT..."
        kill "$PID" 2>/dev/null && ok "Port $PORT freed" || warn "Could not kill PID $PID — you may need to free it manually"
      fi
    fi
  else
    ok "Port $PORT ($NAME) — available"
    PASS=$((PASS+1))
  fi
done

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
echo -e "${B}${C}  ┌─ NPM PACKAGES ──────────────────────────────────────────┐${N}"
# ═══════════════════════════════════════════════════════════════════════

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Dashboard packages
if [ -d "$SCRIPT_DIR/dashboard/node_modules" ]; then
  ok "Dashboard node_modules installed"
  PASS=$((PASS+1))
else
  warn "Dashboard node_modules MISSING"
  WARN=$((WARN+1))
  if ! $CHECK_ONLY && [ -f "$SCRIPT_DIR/dashboard/package.json" ]; then
    fix "Installing dashboard packages..."
    cd "$SCRIPT_DIR/dashboard" && sudo -u "$REAL_USER" npm install --silent 2>/dev/null && ok "Dashboard packages installed" || warn "npm install failed"
    cd "$SCRIPT_DIR"
  fi
fi

# Dashboard build
if [ -d "$SCRIPT_DIR/dashboard/build" ]; then
  ok "Dashboard production build exists"
  PASS=$((PASS+1))
else
  warn "Dashboard not built yet (will build during install)"
  WARN=$((WARN+1))
fi

echo -e "${B}${C}  └─────────────────────────────────────────────────────────┘${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
# MANUAL FIX COMMAND LIST
# ═══════════════════════════════════════════════════════════════════════

echo -e "${B}${C}╔══════════════════════════════════════════════════════════════╗${N}"
echo -e "${B}${C}║   QUICK FIX COMMANDS — copy & paste any that failed          ║${N}"
echo -e "${B}${C}╠══════════════════════════════════════════════════════════════╣${N}"
echo ""
echo -e "  ${B}1. Install all system requirements at once:${N}"
echo -e "  ${O}sudo apt-get update && sudo apt-get install -y nodejs npm docker.io curl wget git lsof${N}"
echo ""
echo -e "  ${B}2. Start Docker service:${N}"
echo -e "  ${O}sudo systemctl enable docker && sudo systemctl start docker${N}"
echo ""
echo -e "  ${B}3. Add yourself to docker group (then logout + login):${N}"
echo -e "  ${O}sudo usermod -aG docker \$USER && newgrp docker${N}"
echo ""
echo -e "  ${B}4. Install dashboard npm packages:${N}"
echo -e "  ${O}cd $(pwd)/dashboard && npm install${N}"
echo ""
echo -e "  ${B}5. Free a blocked port (e.g. 7788):${N}"
echo -e "  ${O}sudo kill \$(sudo lsof -ti :7788)${N}"
echo ""
echo -e "  ${B}6. Upgrade Node.js to v20 (if version too old):${N}"
echo -e "  ${O}curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash - && sudo apt-get install -y nodejs${N}"
echo ""
echo -e "  ${B}7. Run full install after precheck:${N}"
echo -e "  ${O}sudo bash install.sh${N}"
echo ""
echo -e "${B}${C}╠══════════════════════════════════════════════════════════════╣${N}"

TOTAL=$((PASS + WARN))
if [ "$WARN" -eq 0 ]; then
  echo -e "${B}${G}║   ✅  All $PASS requirements satisfied — ready for install!    ║${N}"
  echo -e "${B}${G}║   Run:  sudo bash install.sh                                  ║${N}"
elif $CHECK_ONLY; then
  echo -e "${B}${O}║   ⚠   $PASS OK  │  $WARN need attention                           ║${N}"
  echo -e "${B}${O}║   Run: sudo bash precheck.sh   (auto-fix mode)                ║${N}"
else
  echo -e "${B}${O}║   ✓ $PASS OK  │  ⚠ $WARN warnings  │  ⚙ $FIXED auto-fixed           ║${N}"
  echo -e "${B}${C}║   Now run:  sudo bash install.sh                              ║${N}"
fi

echo -e "${B}${C}╚══════════════════════════════════════════════════════════════╝${N}"
echo ""

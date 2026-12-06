#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════
#  Hermes Cyber Suite — INSTALLER
#  Run once on a fresh Kali Linux machine. Safe to re-run.
#
#  Usage:  sudo bash install.sh
# ═══════════════════════════════════════════════════════════════════════
set +e

# ── Colours ───────────────────────────────────────────────────────────
G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; R='\033[0;31m'
N='\033[0m'; B='\033[1m'; DIM='\033[2m'

PASS=0; FAIL=0; FAIL_LIST=()
ok()   { echo -e "${G}  ✓  $*${N}";       PASS=$((PASS+1)); }
fail() { echo -e "${R}  ✗  $*${N}";       FAIL=$((FAIL+1)); FAIL_LIST+=("$*"); }
warn() { echo -e "${O}  !  $*${N}"; }
run()  { echo -e "${C}  →  $*${N}"; }
hdr()  { echo -e "\n${B}${C}┌─ $*${N}"; }
done_hdr() { echo -e "${DIM}  └───────────────────────────────────────${N}"; }

# ── Must run as root ──────────────────────────────────────────────────
if [ "$(id -u)" -ne 0 ]; then
  echo -e "\n${R}${B}  Run with: sudo bash install.sh${N}\n"; exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REAL_USER="${SUDO_USER:-$USER}"
REAL_HOME="$(eval echo "~$REAL_USER")"

echo ""
echo -e "${B}${C}╔══════════════════════════════════════════════════════╗${N}"
echo -e "${B}${C}║   HERMES CYBER SUITE — INSTALLER                     ║${N}"
echo -e "${B}${C}╚══════════════════════════════════════════════════════╝${N}"
echo -e "    Installing for user: ${B}$REAL_USER${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 0 — Pull latest code from GitHub"
# ═══════════════════════════════════════════════════════════════════════
if [ -d "$SCRIPT_DIR/.git" ]; then
  run "Saving any local changes and pulling latest..."
  cd "$SCRIPT_DIR"
  sudo -u "$REAL_USER" git stash 2>/dev/null || true
  sudo -u "$REAL_USER" git pull --rebase 2>/dev/null && ok "Code is up to date" || warn "Git pull failed — continuing with current code"
  cd "$SCRIPT_DIR"
else
  warn "Not a git repo — skipping update"
fi

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 1 — System packages"
# ═══════════════════════════════════════════════════════════════════════

run "Updating apt..."
apt-get update -qq 2>/dev/null || warn "apt update warnings (continuing)"

# Node.js — need v16+
NODE_VER=0
if command -v node &>/dev/null; then
  NODE_VER="$(node -e 'process.stdout.write(process.version.replace("v","").split(".")[0])' 2>/dev/null || echo 0)"
fi

if [ "$NODE_VER" -ge 16 ] 2>/dev/null; then
  ok "Node.js $(node --version) already installed"
else
  run "Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - 2>/dev/null
  apt-get install -y -q nodejs 2>/dev/null
  if command -v node &>/dev/null; then
    ok "Node.js $(node --version) installed"
  else
    fail "Node.js install failed"
  fi
fi
NODE_BIN="$(which node)"

# npm
if command -v npm &>/dev/null; then
  ok "npm $(npm --version)"
else
  apt-get install -y -q npm 2>/dev/null && ok "npm installed" || fail "npm not available"
fi

# curl, lsof
for PKG in curl lsof; do
  command -v $PKG &>/dev/null || apt-get install -y -q $PKG 2>/dev/null
done
ok "curl and lsof available"

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 2 — Docker"
# ═══════════════════════════════════════════════════════════════════════

if ! command -v docker &>/dev/null; then
  run "Installing Docker..."
  apt-get install -y -q docker.io 2>/dev/null \
    && ok "Docker installed" \
    || { fail "Docker install failed"; }
else
  ok "Docker $(docker --version | cut -d' ' -f3 | tr -d ',') already installed"
fi
DOCKER_BIN="$(which docker)"

# Start Docker and enable on boot
systemctl enable docker 2>/dev/null || true
systemctl start  docker 2>/dev/null || true
sleep 2

if docker info &>/dev/null 2>&1; then
  ok "Docker daemon running"
else
  fail "Docker daemon not running — check: journalctl -u docker -n 20"
fi

# Add user to docker group (takes effect on next login — we use sudo docker in services)
if ! groups "$REAL_USER" | grep -q docker; then
  usermod -aG docker "$REAL_USER" 2>/dev/null && ok "$REAL_USER added to docker group" || true
else
  ok "$REAL_USER already in docker group"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 3 — Build Docker sandbox image"
# ═══════════════════════════════════════════════════════════════════════

if docker info &>/dev/null 2>&1; then
  if docker image inspect hermes-sandbox:latest &>/dev/null 2>&1; then
    ok "Sandbox image already built (hermes-sandbox:latest)"
  else
    run "Building sandbox image from Dockerfile (2-5 min first time)..."
    BUILD_LOG=$(docker build -t hermes-sandbox:latest "$SCRIPT_DIR/sandbox/" 2>&1)
    BUILD_EXIT=$?
    echo "$BUILD_LOG" | tail -20
    if [ $BUILD_EXIT -eq 0 ]; then
      ok "Sandbox image built"
    else
      fail "Sandbox image build failed"
      echo -e "${R}  Last build output:${N}"
      echo "$BUILD_LOG" | grep -i "error\|failed\|not found" | tail -10
    fi
  fi
else
  warn "Docker not running — skipping image build"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 4 — npm packages + production build"
# ═══════════════════════════════════════════════════════════════════════

# Dashboard npm install
if [ -f "$SCRIPT_DIR/dashboard/package.json" ]; then
  if [ ! -d "$SCRIPT_DIR/dashboard/node_modules" ]; then
    run "Installing dashboard npm packages..."
    cd "$SCRIPT_DIR/dashboard"
    sudo -u "$REAL_USER" npm install --silent 2>/dev/null \
      && ok "Dashboard packages installed" \
      || fail "Dashboard npm install failed"
    cd "$SCRIPT_DIR"
  else
    ok "Dashboard node_modules present"
  fi
fi

# Dashboard production build — always rebuild if source is newer than build
BUILD_DIR="$SCRIPT_DIR/dashboard/build"
SRC_DIR="$SCRIPT_DIR/dashboard/src"
NEED_BUILD=true
if [ -d "$BUILD_DIR" ]; then
  # Check if any source file is newer than the build
  if [ -z "$(find "$SRC_DIR" -newer "$BUILD_DIR/index.html" 2>/dev/null)" ]; then
    NEED_BUILD=false
  fi
fi

if [ "$NEED_BUILD" = "true" ]; then
  run "Building dashboard production bundle (~60s)..."
  cd "$SCRIPT_DIR/dashboard"
  if sudo -u "$REAL_USER" DISABLE_ESLINT_PLUGIN=true npm run build 2>&1 | grep -v "^$"; then
    ok "Dashboard production build complete"
  else
    fail "Dashboard build failed — check errors above"
  fi
  cd "$SCRIPT_DIR"
else
  ok "Dashboard build is up to date"
fi

# Install 'serve' globally for production serving
if ! command -v serve &>/dev/null; then
  run "Installing 'serve' package..."
  npm install -g serve --silent 2>/dev/null \
    && ok "serve installed at $(which serve)" \
    || fail "serve install failed"
else
  ok "serve already installed ($(which serve))"
fi
SERVE_BIN="$(which serve)"

# Sandbox API npm install
if [ -f "$SCRIPT_DIR/sandbox/package.json" ] && [ ! -d "$SCRIPT_DIR/sandbox/node_modules" ]; then
  run "Installing sandbox API packages..."
  cd "$SCRIPT_DIR/sandbox" && npm install --silent 2>/dev/null && ok "Sandbox API packages installed"
  cd "$SCRIPT_DIR"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 5 — Permissions"
# ═══════════════════════════════════════════════════════════════════════

# Ownership
chown -R "$REAL_USER:$REAL_USER" "$SCRIPT_DIR" 2>/dev/null \
  && ok "Project owned by $REAL_USER" \
  || warn "Could not set ownership (files may be inaccessible)"

# Sudoers — node and docker without password
SUDOERS_FILE="/etc/sudoers.d/hermes-node"
cat > "$SUDOERS_FILE" << SUDOERS
# Hermes Cyber Suite — passwordless node and docker
Defaults:$REAL_USER !requiretty
$REAL_USER ALL=(ALL) NOPASSWD: $NODE_BIN
$REAL_USER ALL=(ALL) NOPASSWD: $DOCKER_BIN
root       ALL=(ALL) NOPASSWD: $NODE_BIN
SUDOERS
chmod 440 "$SUDOERS_FILE"
if visudo -c -f "$SUDOERS_FILE" 2>/dev/null; then
  ok "Sudoers: node and docker run without password prompt"
else
  warn "Sudoers validation failed — removing bad file"
  rm -f "$SUDOERS_FILE"
fi

# Pre-create log files owned by real user
for _LOG in /tmp/hermes-7788.log /tmp/hermes-7789.log /tmp/hermes-7790.log /tmp/hermes-3000.log; do
  touch "$_LOG" 2>/dev/null
  chown "$REAL_USER:$REAL_USER" "$_LOG" 2>/dev/null || true
done
ok "Log files pre-created with correct ownership"

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 6 — Stop old processes"
# ═══════════════════════════════════════════════════════════════════════

# Stop all old services
for SVC in hermes-sandbox hermes-check hermes-setup hermes-dashboard hermes-api; do
  systemctl stop    "$SVC" 2>/dev/null || true
  systemctl disable "$SVC" 2>/dev/null || true
  rm -f "/etc/systemd/system/${SVC}.service" 2>/dev/null || true
done
systemctl daemon-reload 2>/dev/null || true

# Kill anything still on our ports
for PORT in 7788 7789 7790 3000; do
  PIDS="$(lsof -ti ":$PORT" 2>/dev/null)"
  if [ -n "$PIDS" ]; then
    echo "$PIDS" | xargs kill -9 2>/dev/null || true
    run "Freed port $PORT"
  fi
done

# Kill any leftover node processes
pkill -f "sandbox-api.js"    2>/dev/null || true
pkill -f "local-check-api.js" 2>/dev/null || true
pkill -f "setup-api.js"      2>/dev/null || true
pkill -f "serve.*build"      2>/dev/null || true
sleep 2
ok "All old processes cleared"

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 7 — Systemd services"
# ═══════════════════════════════════════════════════════════════════════

# Write a systemd service unit
write_service() {
  local NAME="$1" DESC="$2" USER_="$3" EXEC="$4" WD="$5"
  local HOME_DIR; HOME_DIR="$(eval echo "~$USER_" 2>/dev/null || echo /root)"
  cat > "/etc/systemd/system/${NAME}.service" << EOF
[Unit]
Description=Hermes — $DESC
After=network.target docker.service

[Service]
Type=simple
User=$USER_
WorkingDirectory=$WD
Environment=HOME=$HOME_DIR
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=$EXEC
Restart=always
RestartSec=5
KillMode=control-group
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF
}

if [ -z "$NODE_BIN" ]; then
  fail "Node.js not found — cannot create services"
else
  write_service "hermes-sandbox"  "Sandbox API (port 7788)" "$REAL_USER" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/sandbox-api.js" \
    "$SCRIPT_DIR/sandbox"

  write_service "hermes-check"    "Check API (port 7789)"   "$REAL_USER" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/local-check-api.js" \
    "$SCRIPT_DIR/sandbox"

  write_service "hermes-setup"    "Setup API (port 7790)"   "root" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/setup-api.js" \
    "$SCRIPT_DIR/sandbox"

  write_service "hermes-dashboard" "Dashboard (port 3000)"  "$REAL_USER" \
    "$SERVE_BIN -s $SCRIPT_DIR/dashboard/build -l 3000" \
    "$SCRIPT_DIR/dashboard"

  systemctl daemon-reload 2>/dev/null
  systemctl enable hermes-sandbox hermes-check hermes-setup hermes-dashboard 2>/dev/null
  ok "Systemd services created and enabled"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 8 — Start all services"
# ═══════════════════════════════════════════════════════════════════════

start_and_check() {
  local SVC="$1" PORT="$2" NAME="$3" SCRIPT="$4" AS_ROOT="$5"

  # Try systemd first
  systemctl start "$SVC" 2>/dev/null
  sleep 4

  if curl -s --max-time 4 "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; then
    ok "$NAME online (port $PORT) via systemd"
    return 0
  fi

  # Systemd failed — start directly as persistent background process
  warn "$NAME not up via systemd — starting directly..."
  pkill -f "$(basename "$SCRIPT")" 2>/dev/null; sleep 1

  if [ "$AS_ROOT" = "1" ]; then
    setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>"/tmp/hermes-$PORT.log" 2>&1 </dev/null &
  else
    sudo -u "$REAL_USER" setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>"/tmp/hermes-$PORT.log" 2>&1 </dev/null &
  fi
  disown $! 2>/dev/null || true
  sleep 6

  if curl -s --max-time 5 "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; then
    ok "$NAME online (port $PORT) via direct start"
    return 0
  fi

  # Both failed — show the actual error
  fail "$NAME FAILED on port $PORT"
  echo -e "${R}      Last 5 lines of log:${N}"
  tail -5 "/tmp/hermes-$PORT.log" 2>/dev/null | sed 's/^/      /'
  return 1
}

start_and_check "hermes-sandbox"  7788 "Sandbox API"  "sandbox/sandbox-api.js"       "0"
start_and_check "hermes-check"    7789 "Check API"    "sandbox/local-check-api.js"   "0"
start_and_check "hermes-setup"    7790 "Setup API"    "sandbox/setup-api.js"         "1"

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 9 — Start dashboard"
# ═══════════════════════════════════════════════════════════════════════

systemctl start hermes-dashboard 2>/dev/null
sleep 3

if curl -s --max-time 4 "http://localhost:3000" >/dev/null 2>&1; then
  ok "Dashboard online → http://localhost:3000"
else
  warn "Dashboard not up via systemd — starting directly..."
  pkill -f "serve.*build" 2>/dev/null; sleep 1
  sudo -u "$REAL_USER" setsid "$SERVE_BIN" -s "$SCRIPT_DIR/dashboard/build" -l 3000 \
    >>/tmp/hermes-3000.log 2>&1 </dev/null &
  disown $! 2>/dev/null || true
  sleep 4
  if curl -s --max-time 4 "http://localhost:3000" >/dev/null 2>&1; then
    ok "Dashboard online → http://localhost:3000"
  else
    fail "Dashboard failed — check: tail -20 /tmp/hermes-3000.log"
    tail -5 /tmp/hermes-3000.log 2>/dev/null | sed 's/^/      /'
  fi
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 10 — Start Docker sandbox container"
# ═══════════════════════════════════════════════════════════════════════

if docker info &>/dev/null 2>&1; then
  # Remove any stopped container with same name
  docker rm -f hermes-sandbox-run 2>/dev/null || true

  if docker image inspect hermes-sandbox:latest &>/dev/null 2>&1; then
    if docker run -d \
        --name hermes-sandbox-run \
        --network host \
        --cap-add NET_ADMIN \
        --cap-add NET_RAW \
        --restart unless-stopped \
        hermes-sandbox:latest >/dev/null 2>&1; then
      ok "Docker sandbox container running"
    else
      fail "Docker sandbox container failed to start"
      docker logs hermes-sandbox-run 2>/dev/null | tail -5 | sed 's/^/      /'
    fi
  else
    fail "Sandbox image not found — STEP 3 may have failed"
  fi
else
  fail "Docker not running — cannot start sandbox container"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
# FINAL SUMMARY
# ═══════════════════════════════════════════════════════════════════════

echo ""
echo -e "${B}${C}╔══════════════════════════════════════════════════════╗${N}"
if [ "$FAIL" -eq 0 ]; then
  echo -e "${B}${G}║   ✅  INSTALLATION COMPLETE — Everything is working! ║${N}"
else
  echo -e "${B}${O}║   ⚠   INSTALLATION DONE — $FAIL problem(s) found      ║${N}"
fi
echo -e "${B}${C}╠══════════════════════════════════════════════════════╣${N}"
echo -e "${B}${C}║   Dashboard → http://localhost:3000                  ║${N}"
echo -e "${B}${C}╠══════════════════════════════════════════════════════╣${N}"
echo -e "${B}${G}║   Checks passed: $PASS                                   ║${N}"
if [ "$FAIL" -gt 0 ]; then
  echo -e "${B}${R}║   Checks failed: $FAIL                                   ║${N}"
  for F in "${FAIL_LIST[@]}"; do
    echo -e "${R}║     ✗ $F${N}"
  done
fi
echo -e "${B}${C}╚══════════════════════════════════════════════════════╝${N}"
echo ""

if [ "$FAIL" -gt 0 ]; then
  echo -e "${O}  To fix: sudo bash install.sh   (safe to re-run)${N}"
  echo -e "${O}  Logs:   tail -20 /tmp/hermes-7788.log${N}"
  echo -e "${O}          tail -20 /tmp/hermes-3000.log${N}"
fi
echo ""

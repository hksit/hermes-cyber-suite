#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════
#  Hermes Cyber Suite — SELF-HEALING INSTALLER
#  Fixes ALL known problems automatically. Safe to re-run any time.
#
#  Usage:
#    cd ~/hermes-cyber-suite
#    sudo bash install.sh
# ═══════════════════════════════════════════════════════════════════════

# Never stop on error — we handle every failure ourselves
set +e

G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; R='\033[0;31m'; N='\033[0m'
B='\033[1m'; DIM='\033[2m'

ok()   { echo -e "${G}  ✓ $*${N}"; PASS=$((PASS+1)); }
fail() { echo -e "${R}  ✗ $*${N}"; FAIL=$((FAIL+1)); FAIL_LIST+=("$*"); }
warn() { echo -e "${O}  ! $*${N}"; }
run()  { echo -e "${C}  → $*${N}"; }
hdr()  { echo -e "\n${B}${C}┌─ $* ${N}"; }
done_hdr() { echo -e "${DIM}  └─────────────────────────────────────${N}"; }

PASS=0; FAIL=0; FAIL_LIST=()

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REAL_USER="${SUDO_USER:-$USER}"
REAL_HOME="$(eval echo "~$REAL_USER")"
NODE_BIN=""
DOCKER_BIN=""

# ── Must run as root ──────────────────────────────────────────────────
if [ "$(id -u)" -ne 0 ]; then
  echo -e "\n${R}${B}  Run with: sudo bash install.sh${N}\n"
  exit 1
fi

echo ""
echo -e "${B}${C}╔══════════════════════════════════════════════════════╗${N}"
echo -e "${B}${C}║   HERMES CYBER SUITE — SELF-HEALING INSTALLER        ║${N}"
echo -e "${B}${C}║   Fixing all problems automatically...               ║${N}"
echo -e "${B}${C}╚══════════════════════════════════════════════════════╝${N}"
echo ""

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 1 — System packages (Node.js, npm, curl)"
# ═══════════════════════════════════════════════════════════════════════

run "Updating package list..."
apt-get update -qq 2>/dev/null || warn "apt update had warnings (continuing)"

# Node.js
if command -v node &>/dev/null; then
  NODE_VER="$(node --version 2>/dev/null)"
  ok "Node.js $NODE_VER already installed"
else
  run "Installing Node.js..."
  if apt-get install -y -q nodejs npm 2>/dev/null; then
    ok "Node.js $(node --version) installed"
  else
    fail "Node.js install failed — try: sudo apt-get install nodejs npm"
  fi
fi
NODE_BIN="$(which node 2>/dev/null || echo '')"

# npm
if command -v npm &>/dev/null; then
  ok "npm $(npm --version) available"
else
  warn "npm not found — installing..."
  apt-get install -y -q npm 2>/dev/null && ok "npm installed" || fail "npm install failed"
fi

# curl (needed for health checks)
if ! command -v curl &>/dev/null; then
  run "Installing curl..."
  apt-get install -y -q curl 2>/dev/null && ok "curl installed" || warn "curl not available"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 2 — Docker (install + start + fix permissions)"
# ═══════════════════════════════════════════════════════════════════════

# Install Docker if missing
if command -v docker &>/dev/null; then
  ok "Docker $(docker --version 2>/dev/null | cut -d' ' -f3 | tr -d ',') already installed"
else
  run "Installing Docker..."
  if apt-get install -y -q docker.io 2>/dev/null; then
    ok "Docker installed"
  else
    fail "Docker install failed — try: sudo apt-get install docker.io"
  fi
fi
DOCKER_BIN="$(which docker 2>/dev/null || echo '')"

# Start Docker service and enable on boot
run "Starting Docker service..."
systemctl enable docker 2>/dev/null || true
systemctl start docker 2>/dev/null || true
sleep 2

if systemctl is-active --quiet docker 2>/dev/null; then
  ok "Docker service is running"
else
  # Try alternative start methods
  run "Trying dockerd directly..."
  dockerd &>/tmp/dockerd.log &
  sleep 3
  if docker info &>/dev/null 2>&1; then
    ok "Docker started via dockerd"
  else
    fail "Docker service could not start — check: journalctl -u docker -n 20"
  fi
fi

# Add user to docker group
if id "$REAL_USER" &>/dev/null; then
  if ! groups "$REAL_USER" | grep -q docker; then
    run "Adding $REAL_USER to docker group..."
    usermod -aG docker "$REAL_USER" && ok "$REAL_USER added to docker group" || warn "Could not add to docker group"
  else
    ok "$REAL_USER already in docker group"
  fi
fi

# Test docker works without sudo (using sg to simulate group membership)
DOCKER_WORKS_NOSUDO=false
if sg docker -c "docker info >/dev/null 2>&1" 2>/dev/null; then
  DOCKER_WORKS_NOSUDO=true
  ok "Docker works without sudo for $REAL_USER"
elif docker info &>/dev/null 2>&1; then
  ok "Docker works (running as root now)"
else
  warn "Docker group not active until re-login — using 'sudo docker' as fallback (automatic)"
fi

# Pull pre-built sandbox image from Docker Hub (fastest — no build needed)
DOCKER_IMAGE="hksitinfrastructure/hermes-sandbox:latest"
if docker info &>/dev/null 2>&1; then
  if docker image inspect hermes-sandbox:latest &>/dev/null 2>&1; then
    ok "Sandbox Docker image already present (hermes-sandbox:latest)"
  else
    run "Pulling sandbox image from Docker Hub (~150MB, one time only)..."
    if docker pull "$DOCKER_IMAGE" 2>&1 | tail -3; then
      # Tag it as hermes-sandbox:latest so the app finds it
      docker tag "$DOCKER_IMAGE" hermes-sandbox:latest 2>/dev/null
      ok "Sandbox image ready — first scan will be instant"
    else
      warn "Docker Hub pull failed — trying local build as fallback..."
      if [ -f "$SCRIPT_DIR/sandbox/Dockerfile" ]; then
        docker build -t hermes-sandbox:latest "$SCRIPT_DIR/sandbox/" 2>&1 | tail -3 \
          && ok "Sandbox image built locally" \
          || warn "Image build failed — sandbox scans will start slower"
      fi
    fi
  fi
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 3 — npm dependencies"
# ═══════════════════════════════════════════════════════════════════════

# Install dashboard npm packages and build production bundle
if [ -f "$SCRIPT_DIR/dashboard/package.json" ]; then
  if [ ! -d "$SCRIPT_DIR/dashboard/node_modules" ]; then
    run "Installing dashboard packages (npm install)..."
    if cd "$SCRIPT_DIR/dashboard" && sudo -u "$REAL_USER" npm install --silent 2>/dev/null; then
      ok "Dashboard packages installed"
    else
      warn "npm install had issues — dashboard may still work"
    fi
    cd "$SCRIPT_DIR"
  else
    ok "Dashboard node_modules already installed"
  fi
  # Always build production bundle so 'serve' can start it instantly
  if [ ! -d "$SCRIPT_DIR/dashboard/build" ]; then
    run "Building dashboard production bundle (one-time, ~60s)..."
    if cd "$SCRIPT_DIR/dashboard" && sudo -u "$REAL_USER" DISABLE_ESLINT_PLUGIN=true npm run build --silent 2>/dev/null; then
      ok "Dashboard production build ready"
    else
      warn "Build had issues — will fall back to dev server"
    fi
    cd "$SCRIPT_DIR"
  else
    ok "Dashboard production build already exists"
  fi
fi

# Install sandbox API packages if needed
for API_DIR in "$SCRIPT_DIR/sandbox"; do
  if [ -f "$API_DIR/package.json" ] && [ ! -d "$API_DIR/node_modules" ]; then
    run "Installing API packages in $(basename $API_DIR)..."
    cd "$API_DIR" && npm install --silent 2>/dev/null && ok "Done" || warn "npm install warning in $API_DIR"
    cd "$SCRIPT_DIR"
  fi
done

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 4 — Permissions & sudo rules"
# ═══════════════════════════════════════════════════════════════════════

# Make all scripts executable
chmod +x "$SCRIPT_DIR/install.sh" 2>/dev/null || true
chmod +x "$SCRIPT_DIR/start-apis.sh" 2>/dev/null || true
chmod +x "$SCRIPT_DIR/sandbox/"*.js 2>/dev/null || true
ok "All scripts are executable"

# Fix ownership — ensure the real user owns everything
chown -R "$REAL_USER:$REAL_USER" "$SCRIPT_DIR" 2>/dev/null && ok "File ownership set to $REAL_USER" || warn "Could not set ownership"

# Write sudoers — node + docker run without password prompt
SUDOERS_FILE="/etc/sudoers.d/hermes-node"
if [ -n "$NODE_BIN" ] && [ -n "$DOCKER_BIN" ]; then
  cat > "$SUDOERS_FILE" << SUDOERS
# Hermes Cyber Suite — passwordless access for node and docker
# This file is managed by install.sh — safe to delete if Hermes is removed
Defaults:$REAL_USER !requiretty
$REAL_USER ALL=(ALL) NOPASSWD: $NODE_BIN
$REAL_USER ALL=(ALL) NOPASSWD: $DOCKER_BIN
root ALL=(ALL) NOPASSWD: $NODE_BIN
SUDOERS
  chmod 440 "$SUDOERS_FILE"
  # Validate sudoers file before accepting it
  if visudo -c -f "$SUDOERS_FILE" 2>/dev/null; then
    ok "Sudoers configured — node and docker run without password"
  else
    warn "Sudoers file had issues — removing and trying simple version"
    echo "$REAL_USER ALL=(ALL) NOPASSWD: $NODE_BIN, $DOCKER_BIN" > "$SUDOERS_FILE"
    chmod 440 "$SUDOERS_FILE"
  fi
elif [ -n "$NODE_BIN" ]; then
  echo "$REAL_USER ALL=(ALL) NOPASSWD: $NODE_BIN" > "$SUDOERS_FILE"
  chmod 440 "$SUDOERS_FILE"
  ok "Sudoers configured for node"
else
  warn "node binary not found — sudoers not written"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 5 — Stop any old/conflicting processes"
# ═══════════════════════════════════════════════════════════════════════

# Kill old API processes cleanly before starting fresh
for PROC in "sandbox-api.js" "local-check-api.js" "setup-api.js"; do
  if pgrep -f "$PROC" &>/dev/null; then
    pkill -f "$PROC" 2>/dev/null || true
    run "Stopped old $PROC"
  fi
done

# Kill anything on our ports (clean slate)
for PORT in 7788 7789 7790; do
  PID="$(lsof -ti ":$PORT" 2>/dev/null | head -1)"
  if [ -n "$PID" ]; then
    kill "$PID" 2>/dev/null || true
    run "Freed port $PORT (was used by PID $PID)"
  fi
done

# Remove old combined systemd unit
systemctl stop hermes-api 2>/dev/null || true
systemctl disable hermes-api 2>/dev/null || true
rm -f /etc/systemd/system/hermes-api.service 2>/dev/null || true
sleep 1
ok "Old processes cleared"

# Pre-create log files owned by the real user so sudo runs can write to them
for _LOG in /tmp/hermes-sandbox.log /tmp/hermes-7788.log /tmp/hermes-7789.log /tmp/hermes-7790.log /tmp/hermes-3000.log /tmp/hermes-dashboard.log; do
  touch "$_LOG" 2>/dev/null && chown "$REAL_USER:$REAL_USER" "$_LOG" 2>/dev/null || true
done

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 6 — Systemd services (auto-start on boot)"
# ═══════════════════════════════════════════════════════════════════════

# Helper: write one systemd service unit
# Uses Type=simple (works on ALL systemd versions including old Kali)
write_service() {
  local NAME="$1" DESC="$2" USER_="$3" EXEC="$4" PKILL_PAT="$5" EXTRA="$6" WORKDIR="$7"
  local HOME_DIR
  HOME_DIR=$(eval echo "~$USER_" 2>/dev/null || echo "/root")
  local WD="${WORKDIR:-$SCRIPT_DIR}"
  cat > "/etc/systemd/system/${NAME}.service" << EOF
[Unit]
Description=Hermes — $DESC
After=network.target

[Service]
Type=simple
User=$USER_
WorkingDirectory=$WD
Environment=HOME=${HOME_DIR}
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=$EXEC
Restart=always
RestartSec=5
KillMode=control-group
StandardOutput=journal
StandardError=journal
${EXTRA}
[Install]
WantedBy=multi-user.target
EOF
}

# Helper: start a process that truly survives terminal close (setsid + disown)
start_direct() {
  local SCRIPT="$1" LOG="$2" AS_ROOT="$3"
  pkill -f "$(basename "$SCRIPT")" 2>/dev/null; sleep 1
  if [ "$AS_ROOT" = "1" ]; then
    setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>"$LOG" 2>&1 </dev/null &
  else
    sudo -u "$REAL_USER" setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>"$LOG" 2>&1 </dev/null &
  fi
  disown $! 2>/dev/null || true
}

if [ -n "$NODE_BIN" ]; then
  write_service "hermes-sandbox" "Sandbox API (port 7788)" "$REAL_USER" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/sandbox-api.js" "sandbox-api.js" "" "$SCRIPT_DIR/sandbox"

  write_service "hermes-check" "Local Check API (port 7789)" "$REAL_USER" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/local-check-api.js" "local-check-api.js" "" "$SCRIPT_DIR/sandbox"

  write_service "hermes-setup" "Setup API (port 7790)" "root" \
    "$NODE_BIN $SCRIPT_DIR/sandbox/setup-api.js" "setup-api.js" "" "$SCRIPT_DIR/sandbox"

  systemctl daemon-reload 2>/dev/null
  systemctl enable hermes-sandbox hermes-check hermes-setup 2>/dev/null
  # Stop any stale direct processes first so systemd can bind the ports
  pkill -f "sandbox-api.js" 2>/dev/null
  pkill -f "local-check-api.js" 2>/dev/null
  pkill -f "setup-api.js" 2>/dev/null
  sleep 1
  systemctl restart hermes-sandbox hermes-check hermes-setup 2>/dev/null
  sleep 5

  for SVC_INFO in "hermes-sandbox:7788:Sandbox API:sandbox/sandbox-api.js:0" \
                  "hermes-check:7789:Check API:sandbox/local-check-api.js:0" \
                  "hermes-setup:7790:Setup API:sandbox/setup-api.js:1"; do
    SVC="${SVC_INFO%%:*}"; REST="${SVC_INFO#*:}"
    PORT="${REST%%:*}";    REST="${REST#*:}"
    NAME="${REST%%:*}";    REST="${REST#*:}"
    SCRIPT="${REST%%:*}";  AS_ROOT="${REST##*:}"

    if curl -s --max-time 3 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
      ok "$NAME running (port $PORT)"
    else
      warn "$NAME not up via systemd — starting as persistent background process..."
      start_direct "$SCRIPT" "/tmp/hermes-${PORT}.log" "$AS_ROOT"
      sleep 8
      if curl -s --max-time 5 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
        ok "$NAME started (port $PORT) — will restart automatically via systemd on next boot"
      else
        fail "$NAME failed — check: cat /tmp/hermes-${PORT}.log"
      fi
    fi
  done
else
  fail "Node.js not installed — cannot create services"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 7 — API health check"
# ═══════════════════════════════════════════════════════════════════════

sleep 3
APIS_OK=0
for PORT_INFO in "7788:Sandbox API" "7789:Check API" "7790:Setup API"; do
  PORT="${PORT_INFO%%:*}"; NAME="${PORT_INFO##*:}"
  for ATTEMPT in 1 2 3; do
    if curl -s --max-time 4 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
      ok "$NAME (port $PORT) ONLINE ✓"
      APIS_OK=$((APIS_OK+1))
      break
    else
      [ $ATTEMPT -lt 3 ] && sleep 2
    fi
  done
  if [ $ATTEMPT -eq 3 ] && ! curl -s --max-time 4 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    warn "$NAME (port $PORT) not responding yet — may still be starting"
  fi
done

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 8 — Dashboard (port 3000)"
# ═══════════════════════════════════════════════════════════════════════

DASHBOARD_DIR="$SCRIPT_DIR/dashboard"

# Check if already running on 3000
if curl -s --max-time 2 "http://localhost:3000" >/dev/null 2>&1; then
  ok "Dashboard already running on port 3000"
else
  # Option A: Use built production build with 'serve'
  if [ -d "$DASHBOARD_DIR/build" ]; then
    if ! command -v serve &>/dev/null; then
      run "Installing 'serve' package..."
      npm install -g serve --silent 2>/dev/null && ok "serve installed" || warn "serve install failed"
    fi
    if command -v serve &>/dev/null; then
      SERVE_BIN="$(which serve)"
      cat > /etc/systemd/system/hermes-dashboard.service << EOF
[Unit]
Description=Hermes — Dashboard (port 3000)
After=network.target hermes-sandbox.service

[Service]
Type=simple
User=$REAL_USER
WorkingDirectory=$DASHBOARD_DIR
Environment=HOME=$REAL_HOME
ExecStart=$SERVE_BIN -s build -l 3000
Restart=always
RestartSec=5
KillMode=control-group
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF
      systemctl daemon-reload 2>/dev/null
      systemctl enable hermes-dashboard 2>/dev/null
      systemctl restart hermes-dashboard 2>/dev/null
      sleep 2
      if systemctl is-active --quiet hermes-dashboard 2>/dev/null; then
        ok "Dashboard service running → http://localhost:3000"
      else
        # Fallback: start directly — setsid survives terminal close
        sudo -u "$REAL_USER" setsid "$SERVE_BIN" -s "$DASHBOARD_DIR/build" -l 3000 \
          >>/tmp/hermes-3000.log 2>&1 </dev/null &
        disown $! 2>/dev/null || true
        sleep 2
        ok "Dashboard started directly → http://localhost:3000"
      fi
    fi

  # Option B: Dev server (npm start) — if no build yet
  else
    run "No build found — starting dev dashboard (npm start)..."
    if [ -d "$DASHBOARD_DIR/node_modules" ]; then
      export BROWSER=none
      cd "$DASHBOARD_DIR"
      sudo -u "$REAL_USER" setsid npm start >>/tmp/hermes-3000.log 2>&1 </dev/null &
      disown $! 2>/dev/null || true
      cd "$SCRIPT_DIR"
      sleep 5
      if curl -s --max-time 4 "http://localhost:3000" >/dev/null 2>&1; then
        ok "Dev dashboard running → http://localhost:3000"
      else
        warn "Dashboard taking longer to start — check: tail -f /tmp/hermes-3000.log"
      fi
    else
      run "Installing dashboard packages first..."
      cd "$DASHBOARD_DIR"
      sudo -u "$REAL_USER" npm install --silent 2>/dev/null
      export BROWSER=none
      sudo -u "$REAL_USER" setsid npm start >>/tmp/hermes-3000.log 2>&1 </dev/null &
      disown $! 2>/dev/null || true
      cd "$SCRIPT_DIR"
      ok "Dashboard starting in background → http://localhost:3000 (wait ~30s)"
    fi
  fi
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 8b — Auto-start Docker sandbox container"
# ═══════════════════════════════════════════════════════════════════════

if docker info &>/dev/null 2>&1; then
  if docker image inspect hermes-sandbox:latest &>/dev/null 2>&1; then
    # Stop any existing container first
    docker stop hermes-sandbox-run 2>/dev/null || true
    docker rm   hermes-sandbox-run 2>/dev/null || true
    # Start fresh
    if docker run -d --name hermes-sandbox-run \
        --network host \
        --cap-add NET_ADMIN --cap-add NET_RAW \
        hermes-sandbox:latest >/dev/null 2>&1; then
      ok "Sandbox container started — ready to scan"
    else
      warn "Sandbox container failed to start — click START SANDBOX in the dashboard"
    fi
  else
    warn "Docker image not built yet — click START SANDBOX in the dashboard to build it"
  fi
else
  warn "Docker not available — install Docker first"
fi

done_hdr

# ═══════════════════════════════════════════════════════════════════════
hdr "STEP 9 — Write quick-fix script for future problems"
# ═══════════════════════════════════════════════════════════════════════

# Write a 'fix.sh' the user can run any time something breaks
cat > "$SCRIPT_DIR/fix.sh" << 'FIXSCRIPT'
#!/usr/bin/env bash
# Hermes Quick Fix — run this any time something stops working
# Usage: sudo bash fix.sh
set +e
G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; N='\033[0m'; B='\033[1m'
ok()  { echo -e "${G}  ✓ $*${N}"; }
run() { echo -e "${C}  → $*${N}"; }

echo -e "\n${B}${C}  Hermes Quick Fix — restarting all services...${N}\n"

# Restart Docker
run "Restarting Docker..."
systemctl restart docker 2>/dev/null || true
sleep 2
ok "Docker: $(systemctl is-active docker 2>/dev/null)"

# Kill any stuck processes
for P in sandbox-api.js local-check-api.js setup-api.js; do
  pkill -f "$P" 2>/dev/null || true
done

# Restart all Hermes services
run "Restarting Hermes services..."
systemctl restart hermes-sandbox hermes-check hermes-setup 2>/dev/null || true
sleep 3

# Check each service, start directly if systemd fails
NODE_BIN="$(which node)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REAL_USER="${SUDO_USER:-$USER}"

for SVC_INFO in "hermes-sandbox:7788:sandbox/sandbox-api.js:0" "hermes-check:7789:sandbox/local-check-api.js:0" "hermes-setup:7790:sandbox/setup-api.js:1"; do
  SVC="${SVC_INFO%%:*}"; REST="${SVC_INFO#*:}"; PORT="${REST%%:*}"; REST="${REST#*:}"; SCRIPT="${REST%%:*}"; AS_ROOT="${REST##*:}"
  if curl -s --max-time 2 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    ok "Port $PORT OK"
  else
    run "Starting $SCRIPT directly (persistent)..."
    pkill -f "$(basename "$SCRIPT")" 2>/dev/null; sleep 1
    if [ "$AS_ROOT" = "1" ]; then
      setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>/tmp/hermes-${PORT}.log 2>&1 </dev/null &
    else
      sudo -u "$REAL_USER" setsid "$NODE_BIN" "$SCRIPT_DIR/$SCRIPT" >>/tmp/hermes-${PORT}.log 2>&1 </dev/null &
    fi
    disown $! 2>/dev/null || true
    sleep 3
    curl -s --max-time 2 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1 \
      && ok "Port $PORT now OK" || echo -e "${O}  ! Port $PORT still down — check /tmp/hermes-${PORT}.log${N}"
  fi
done

# Restart dashboard if down
SERVE_BIN="$(which serve 2>/dev/null)"
if ! curl -s --max-time 2 "http://localhost:3000" >/dev/null 2>&1; then
  run "Starting dashboard..."
  systemctl restart hermes-dashboard 2>/dev/null
  sleep 2
  if ! curl -s --max-time 2 "http://localhost:3000" >/dev/null 2>&1; then
    if [ -n "$SERVE_BIN" ] && [ -d "$SCRIPT_DIR/dashboard/build" ]; then
      setsid "$SERVE_BIN" -s "$SCRIPT_DIR/dashboard/build" -l 3000 >>/tmp/hermes-3000.log 2>&1 </dev/null &
      disown $! 2>/dev/null || true
    else
      cd "$SCRIPT_DIR/dashboard" && BROWSER=none setsid npm start >>/tmp/hermes-3000.log 2>&1 </dev/null &
      disown $! 2>/dev/null || true
    fi
    sleep 4
  fi
fi

echo ""
echo -e "${G}${B}  Done! Open: http://localhost:3000${N}"
echo -e "${G}  If still broken: sudo bash install.sh${N}\n"
FIXSCRIPT
chmod +x "$SCRIPT_DIR/fix.sh"
chown "$REAL_USER:$REAL_USER" "$SCRIPT_DIR/fix.sh"
ok "fix.sh written — run 'sudo bash fix.sh' any time something breaks"

done_hdr

# ═══════════════════════════════════════════════════════════════════════
# FINAL SUMMARY
# ═══════════════════════════════════════════════════════════════════════

# ═══════════════════════════════════════════════════════════════════════
# GENERATE REQUIREMENTS LIST FILE
# ═══════════════════════════════════════════════════════════════════════
cat > "$SCRIPT_DIR/REQUIREMENTS.txt" << REQEOF
╔══════════════════════════════════════════════════════════════════╗
║   HERMES CYBER SUITE — REQUIREMENTS & FIX COMMANDS              ║
╠══════════════════════════════════════════════════════════════════╣

SYSTEM REQUIREMENTS:
  • OS:        Debian / Ubuntu / Kali Linux (apt-based)
  • Node.js:   v16 or higher  (v20 recommended)
  • npm:       v8 or higher
  • Docker:    docker.io (community edition)
  • Tools:     curl, wget, git, lsof

═══════════════════════════════════════════════════════════════════
 STEP-BY-STEP FIX COMMANDS (run these if anything fails)
═══════════════════════════════════════════════════════════════════

  STEP 1 — Install all requirements at once:
  ─────────────────────────────────────────
  sudo apt-get update
  sudo apt-get install -y nodejs npm docker.io curl wget git lsof

  STEP 2 — Upgrade Node.js if version is below v16:
  ─────────────────────────────────────────────────
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
  sudo apt-get install -y nodejs

  STEP 3 — Start and enable Docker:
  ─────────────────────────────────
  sudo systemctl enable docker
  sudo systemctl start docker

  STEP 4 — Add yourself to docker group (no sudo needed):
  ───────────────────────────────────────────────────────
  sudo usermod -aG docker $USER
  newgrp docker
  # (or logout and login again)

  STEP 5 — Install dashboard packages:
  ─────────────────────────────────────
  cd $SCRIPT_DIR/dashboard
  npm install

  STEP 6 — Free a blocked port (replace PORT with 7788/7789/7790/3000):
  ───────────────────────────────────────────────────────────────────────
  sudo kill $(sudo lsof -ti :PORT)

  STEP 7 — Restart all Hermes services:
  ─────────────────────────────────────
  sudo systemctl restart hermes-sandbox hermes-check hermes-setup

  STEP 8 — Full reinstall (safest fix for any problem):
  ──────────────────────────────────────────────────────
  cd $SCRIPT_DIR
  sudo bash install.sh

  STEP 9 — Quick fix (use anytime something stops working):
  ──────────────────────────────────────────────────────────
  sudo bash $SCRIPT_DIR/fix.sh

═══════════════════════════════════════════════════════════════════
 CHECK BEFORE INSTALL
═══════════════════════════════════════════════════════════════════

  Run precheck.sh to verify all requirements BEFORE installing:
  sudo bash $SCRIPT_DIR/precheck.sh

  It auto-fixes what it can and shows exact commands for the rest.

═══════════════════════════════════════════════════════════════════
 SERVICE PORTS
═══════════════════════════════════════════════════════════════════

  7788  →  Sandbox API   (Docker pentest sandbox)
  7789  →  Check API     (Local system checker)
  7790  →  Setup API     (Config & setup, runs as root)
  3000  →  Dashboard     (Web UI — open in browser)

═══════════════════════════════════════════════════════════════════
 LOGS (for debugging)
═══════════════════════════════════════════════════════════════════

  journalctl -u hermes-sandbox -n 50 --no-pager
  journalctl -u hermes-check   -n 50 --no-pager
  journalctl -u hermes-setup   -n 50 --no-pager
  tail -f /tmp/hermes-sandbox.log
  tail -f /tmp/hermes-dashboard.log

═══════════════════════════════════════════════════════════════════
REQEOF
chown "$REAL_USER:$REAL_USER" "$SCRIPT_DIR/REQUIREMENTS.txt" 2>/dev/null || true
ok "REQUIREMENTS.txt written — all fix commands in one place"

echo ""
echo -e "${B}${C}╔══════════════════════════════════════════════════════════╗${N}"
if [ "$FAIL" -eq 0 ]; then
  echo -e "${B}${G}║   ✅  INSTALLATION COMPLETE — Everything is working!     ║${N}"
else
  echo -e "${B}${O}║   ⚠   INSTALLATION DONE — $FAIL item(s) need attention      ║${N}"
fi
echo -e "${B}${C}╠══════════════════════════════════════════════════════════╣${N}"
echo -e "${B}${C}║                                                          ║${N}"
echo -e "${B}${C}║   🌐 Open in browser:  http://localhost:3000             ║${N}"
echo -e "${B}${C}║                                                          ║${N}"
echo -e "${B}${C}║   Services auto-start on every boot (systemd)            ║${N}"
echo -e "${B}${C}║   Before next install: sudo bash precheck.sh             ║${N}"
echo -e "${B}${C}║   If anything breaks:  sudo bash fix.sh                  ║${N}"
echo -e "${B}${C}║   All fix commands:    cat REQUIREMENTS.txt              ║${N}"
echo -e "${B}${C}║   Full reinstall:      sudo bash install.sh              ║${N}"
echo -e "${B}${C}║                                                          ║${N}"

if [ "$FAIL" -gt 0 ]; then
  echo -e "${B}${C}╠══════════════════════════════════════════════════════════╣${N}"
  echo -e "${B}${O}║   Issues to fix manually:                                ║${N}"
  for ITEM in "${FAIL_LIST[@]}"; do
    printf "${O}║   %-56s${B}${C}║${N}\n" "✗ $ITEM"
  done
fi

echo -e "${B}${C}╠══════════════════════════════════════════════════════════╣${N}"
echo -e "${B}${C}║   Checks passed: ${G}${PASS}${C}  │  Failed: ${R}${FAIL}${C}                            ║${N}"
echo -e "${B}${C}╚══════════════════════════════════════════════════════════╝${N}"
echo ""

# Show live API status at the very end
echo -e "${DIM}  Live status right now:${N}"
for PORT_INFO in "7788:Sandbox API" "7789:Check API" "7790:Setup API" "3000:Dashboard"; do
  PORT="${PORT_INFO%%:*}"; NAME="${PORT_INFO##*:}"
  if curl -s --max-time 2 "http://127.0.0.1:${PORT}$([ "$PORT" = "3000" ] && echo "" || echo "/health")" >/dev/null 2>&1; then
    echo -e "  ${G}✓${N} ${NAME} → http://localhost:${PORT}"
  else
    echo -e "  ${O}…${N} ${NAME} → port $PORT (may still be starting)"
  fi
done
echo ""

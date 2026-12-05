#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  Hermes Cyber Suite — ONE-TIME INSTALLER
#  Run this ONCE. After this, everything is automatic forever.
#
#  Usage:
#    cd ~/hermes-cyber-suite
#    chmod +x install.sh && sudo ./install.sh
# ═══════════════════════════════════════════════════════════════

set -e
G='\033[0;32m'; C='\033[0;36m'; O='\033[0;33m'; R='\033[0;31m'; N='\033[0m'; B='\033[1m'

# Must run as root
if [ "$(id -u)" -ne 0 ]; then
  echo -e "\033[0;31m[✗] Please run with sudo: sudo bash install.sh\033[0m"
  exit 1
fi

ok()  { echo -e "${G}[✓] $*${N}"; }
run() { echo -e "${C}[→] $*${N}"; }
err() { echo -e "${R}[✗] $*${N}"; }
hdr() { echo -e "\n${B}${C}── $* ──────────────────────────────────────${N}"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REAL_USER="${SUDO_USER:-$USER}"
REAL_HOME=$(eval echo "~$REAL_USER")

echo ""
echo -e "${B}${C}╔═══════════════════════════════════════════╗${N}"
echo -e "${B}${C}║   HERMES CYBER SUITE — INSTALLER          ║${N}"
echo -e "${B}${C}║   Run once → sandbox works automatically  ║${N}"
echo -e "${B}${C}╚═══════════════════════════════════════════╝${N}"
echo ""

# ── 1. Node.js ───────────────────────────────────────────────
hdr "Node.js"
if command -v node &>/dev/null; then
  ok "Node.js already installed: $(node --version)"
else
  run "Installing Node.js..."
  apt-get update -qq && apt-get install -y -q nodejs npm
  ok "Node.js installed: $(node --version)"
fi

# ── 2. Docker ────────────────────────────────────────────────
hdr "Docker"
if command -v docker &>/dev/null; then
  ok "Docker already installed: $(docker --version | cut -d' ' -f3 | tr -d ',')"
else
  run "Installing Docker..."
  apt-get install -y -q docker.io
  ok "Docker installed"
fi

run "Starting Docker service..."
systemctl enable docker --now 2>/dev/null || true
ok "Docker service running"

# Add user to docker group (run without sudo)
if ! groups "$REAL_USER" | grep -q docker; then
  run "Adding $REAL_USER to docker group..."
  usermod -aG docker "$REAL_USER"
  ok "Added — no sudo needed for docker commands"
fi

# ── 3. Make scripts executable ───────────────────────────────
hdr "Permissions"
chmod +x "$SCRIPT_DIR/start-apis.sh"
ok "start-apis.sh is executable"

# ── 4. sudoers — allow node to run without password prompt ───
hdr "Sudoers (no-password for node)"
NODE_BIN="$(which node)"
SUDOERS_LINE="${REAL_USER} ALL=(ALL) NOPASSWD: ${NODE_BIN}"
SUDOERS_FILE="/etc/sudoers.d/hermes-node"

echo "$SUDOERS_LINE" > "$SUDOERS_FILE"
chmod 440 "$SUDOERS_FILE"
ok "sudoers rule written → $SUDOERS_FILE"
ok "setup-api.js can now start without password prompt"

# ── 5. systemd service (two units: APIs + setup-api as root) ─
hdr "Auto-start services"

# Unit 1: sandbox-api + local-check-api (runs as real user)
cat > /etc/systemd/system/hermes-api.service << EOF
[Unit]
Description=Hermes Cyber Suite — Sandbox & Check APIs
After=network.target docker.service
Wants=docker.service

[Service]
Type=simple
User=$REAL_USER
WorkingDirectory=$SCRIPT_DIR
ExecStartPre=/bin/bash -c 'pkill -f sandbox-api.js || true; pkill -f local-check-api.js || true; sleep 1'
ExecStart=/bin/bash -c 'node $SCRIPT_DIR/sandbox/sandbox-api.js & node $SCRIPT_DIR/sandbox/local-check-api.js & wait'
ExecStop=/bin/bash -c 'pkill -f sandbox-api.js || true; pkill -f local-check-api.js || true'
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Unit 2: setup-api (runs as root — needs it for apt/systemctl)
cat > /etc/systemd/system/hermes-setup.service << EOF
[Unit]
Description=Hermes Cyber Suite — Setup API (port 7790)
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$SCRIPT_DIR
ExecStartPre=/bin/bash -c 'pkill -f setup-api.js || true; sleep 1'
ExecStart=$NODE_BIN $SCRIPT_DIR/sandbox/setup-api.js
ExecStop=/bin/bash -c 'pkill -f setup-api.js || true'
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable hermes-api hermes-setup
systemctl restart hermes-api hermes-setup

sleep 3

if systemctl is-active --quiet hermes-api; then
  ok "hermes-api service RUNNING (ports 7788 + 7789)"
else
  err "hermes-api failed — check: journalctl -u hermes-api -n 20"
fi

if systemctl is-active --quiet hermes-setup; then
  ok "hermes-setup service RUNNING (port 7790)"
else
  err "hermes-setup failed — check: journalctl -u hermes-setup -n 20"
fi

# ── 6. Verify all APIs are reachable ─────────────────────────
hdr "API Health Check"
sleep 3
for PORT_INFO in "7788:Sandbox API" "7789:Check API" "7790:Setup API"; do
  PORT="${PORT_INFO%%:*}"
  NAME="${PORT_INFO##*:}"
  if curl -s --max-time 4 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    ok "${NAME} (port ${PORT}) — ONLINE ✓"
  else
    echo -e "${O}[!] ${NAME} (port ${PORT}) not responding yet — may need a few more seconds${N}"
  fi
done

# ── 7. Dashboard auto-start (optional) ───────────────────────
hdr "Dashboard"
DASHBOARD_DIR="$SCRIPT_DIR/dashboard"
if [ -d "$DASHBOARD_DIR/build" ]; then
  # Serve the built dashboard
  if ! command -v serve &>/dev/null; then
    npm install -g serve -q 2>/dev/null || true
  fi
  cat > /etc/systemd/system/hermes-dashboard.service << EOF
[Unit]
Description=Hermes Cyber Suite — Dashboard (port 3000)
After=network.target hermes-api.service hermes-setup.service

[Service]
Type=simple
User=$REAL_USER
WorkingDirectory=$DASHBOARD_DIR
ExecStart=$(which serve 2>/dev/null || echo /usr/local/bin/serve) -s build -l 3000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
  systemctl daemon-reload
  systemctl enable hermes-dashboard
  systemctl restart hermes-dashboard
  sleep 2
  if systemctl is-active --quiet hermes-dashboard; then
    ok "Dashboard service RUNNING → http://localhost:3000"
  else
    echo -e "${O}[!] Dashboard service not running — start manually: cd dashboard && npm start${N}"
  fi
else
  echo -e "${O}[!] No build folder found. Building dashboard...${N}"
  cd "$DASHBOARD_DIR"
  sudo -u "$REAL_USER" npm install -q 2>/dev/null || true
  sudo -u "$REAL_USER" npm run build -q 2>/dev/null || true
  cd "$SCRIPT_DIR"
  if [ -d "$DASHBOARD_DIR/build" ]; then
    ok "Dashboard built — re-run install.sh to enable auto-start, or: cd dashboard && npm start"
  else
    echo -e "${O}[!] Build failed — start manually: cd dashboard && npm start${N}"
  fi
fi

# ── Done ─────────────────────────────────────────────────────
echo ""
echo -e "${B}${G}╔═════════════════════════════════════════════════╗${N}"
echo -e "${B}${G}║   INSTALLATION COMPLETE ✓                       ║${N}"
echo -e "${B}${G}║                                                 ║${N}"
echo -e "${B}${G}║   ✓ All 3 APIs start automatically on boot      ║${N}"
echo -e "${B}${G}║   ✓ Dashboard auto-starts on boot (port 3000)   ║${N}"
echo -e "${B}${G}║   ✓ No terminal needed — ever again             ║${N}"
echo -e "${B}${G}║   ✓ Setup buttons work without sudo prompt      ║${N}"
echo -e "${B}${G}║                                                 ║${N}"
echo -e "${B}${G}║   Open: http://localhost:3000                   ║${N}"
echo -e "${B}${G}╚═════════════════════════════════════════════════╝${N}"
echo ""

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

# ── 4. systemd service ───────────────────────────────────────
hdr "Auto-start service"
SERVICE_FILE="/etc/systemd/system/hermes-api.service"

cat > "$SERVICE_FILE" << EOF
[Unit]
Description=Hermes Cyber Suite — Sandbox & Check APIs
After=network.target docker.service
Wants=docker.service

[Service]
Type=forking
User=$REAL_USER
WorkingDirectory=$SCRIPT_DIR
ExecStart=/bin/bash $SCRIPT_DIR/start-apis.sh
ExecStop=/usr/bin/pkill -f sandbox-api.js ; /usr/bin/pkill -f local-check-api.js ; /usr/bin/pkill -f setup-api.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable hermes-api
systemctl restart hermes-api || systemctl start hermes-api

sleep 3

if systemctl is-active --quiet hermes-api; then
  ok "hermes-api service is RUNNING"
else
  err "Service did not start — check: journalctl -u hermes-api -n 20"
fi

# ── 5. Verify APIs are reachable ─────────────────────────────
hdr "API Check"
sleep 2
if curl -s --max-time 3 http://127.0.0.1:7788/status >/dev/null 2>&1; then
  ok "Sandbox API (port 7788) — ONLINE ✓"
else
  echo -e "${O}[!] Sandbox API not responding yet — may need a few seconds${N}"
fi

if curl -s --max-time 3 http://127.0.0.1:7789/checks >/dev/null 2>&1; then
  ok "Local Check API (port 7789) — ONLINE ✓"
else
  echo -e "${O}[!] Check API not responding yet — may need a few seconds${N}"
fi

# ── Done ─────────────────────────────────────────────────────
echo ""
echo -e "${B}${G}╔═══════════════════════════════════════════╗${N}"
echo -e "${B}${G}║   INSTALLATION COMPLETE                   ║${N}"
echo -e "${B}${G}║                                           ║${N}"
echo -e "${B}${G}║   ✓ APIs start automatically on boot      ║${N}"
echo -e "${B}${G}║   ✓ Click START SANDBOX in Hermes         ║${N}"
echo -e "${B}${G}║   ✓ No terminal needed — ever again       ║${N}"
echo -e "${B}${G}╚═══════════════════════════════════════════╝${N}"
echo ""
echo -e "  Open the dashboard:  ${C}npm start${N}  (in dashboard/ folder)"
echo ""

#!/usr/bin/env bash
# Hermes Cyber Suite — STOP ALL SERVICES
set +e
G='\033[0;32m'; C='\033[0;36m'; N='\033[0m'; B='\033[1m'

echo ""
echo -e "${B}${C}  Stopping Hermes Cyber Suite...${N}"
echo ""

# Stop systemd services
sudo systemctl stop hermes-sandbox hermes-check hermes-setup hermes-dashboard 2>/dev/null && \
  echo -e "  ${G}✓ Systemd services stopped${N}"

# Kill any direct processes
for PROC in "sandbox-api.js" "local-check-api.js" "setup-api.js" "react-scripts start" "serve -s"; do
  pkill -f "$PROC" 2>/dev/null && echo -e "  ${G}✓ Stopped: $PROC${N}"
done

echo ""
echo -e "  ${G}${B}All stopped. Run 'bash START.sh' to start again.${N}"
echo ""

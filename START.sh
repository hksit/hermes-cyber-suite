#!/bin/bash
# =====================================================
#  HERMES AGENT — Cybersecurity Suite Launcher
#  USB-portable · Cloud-ready · Self-improving AI
# =====================================================

clear
echo ""
echo "  ██╗  ██╗███████╗██████╗ ███╗   ███╗███████╗███████╗"
echo "  ██║  ██║██╔════╝██╔══██╗████╗ ████║██╔════╝██╔════╝"
echo "  ███████║█████╗  ██████╔╝██╔████╔██║█████╗  ███████╗"
echo "  ██╔══██║██╔══╝  ██╔══██╗██║╚██╔╝██║██╔══╝  ╚════██║"
echo "  ██║  ██║███████╗██║  ██║██║ ╚═╝ ██║███████╗███████║"
echo "  ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚══════╝╚══════╝"
echo ""
echo "  CYBERSECURITY CONTROL CENTER v1.0"
echo "  Powered by Hermes Agent · Nous Research"
echo ""
echo "======================================================"

# Detect OS
OS="unknown"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then OS="macos"
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" ]]; then OS="windows"
fi
echo "  OS Detected: $OS"

# Load cloud config
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLOUD_CONF="$SCRIPT_DIR/config/cloud.conf"
if [ -f "$CLOUD_CONF" ]; then
  source "$CLOUD_CONF"
  echo "  Cloud config: loaded ($CLOUD_PROVIDER)"
else
  CLOUD_PROVIDER="local"
  echo "  Cloud config: not found — running local"
fi

# Check/install Node.js
if ! command -v node &>/dev/null; then
  echo ""
  echo "  Node.js not found — installing..."
  if [ "$OS" = "linux" ]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - &>/dev/null
    sudo apt-get install -y nodejs &>/dev/null
  elif [ "$OS" = "macos" ]; then
    if command -v brew &>/dev/null; then
      brew install node &>/dev/null
    else
      echo "  Please install Node.js from https://nodejs.org"
      exit 1
    fi
  fi
  echo "  Node.js installed: $(node -v)"
else
  echo "  Node.js: $(node -v) ✓"
fi

echo ""

# Cloud deploy or local
if [ "$CLOUD_PROVIDER" != "local" ] && [ "$CLOUD_PROVIDER" != "" ]; then
  echo "  Deploying to: $CLOUD_PROVIDER"
  DEPLOY_SCRIPT="$SCRIPT_DIR/cloud-connectors/deploy-$CLOUD_PROVIDER.sh"
  if [ -f "$DEPLOY_SCRIPT" ]; then
    chmod +x "$DEPLOY_SCRIPT"
    bash "$DEPLOY_SCRIPT"
  else
    echo "  Deploy script not found: $DEPLOY_SCRIPT"
  fi
else
  # Local dashboard
  DASH_DIR="$SCRIPT_DIR/dashboard"
  cd "$DASH_DIR"
  if [ ! -d "node_modules" ]; then
    echo "  First run — installing packages (1-2 min)..."
    npm install --silent
    echo "  Packages installed ✓"
  fi
  echo "  Starting dashboard..."
  echo ""
  echo "  → Open: http://localhost:3000"
  echo "  → Press Ctrl+C to stop"
  echo ""

  # Auto-open browser
  sleep 2
  if [ "$OS" = "linux" ]; then
    xdg-open http://localhost:3000 &>/dev/null &
  elif [ "$OS" = "macos" ]; then
    open http://localhost:3000 &
  fi

  npm start
fi

#!/usr/bin/env bash
# ============================================================
#  Hermes Auto-Update Scheduler
#  Run once to install daily cron job
#  Usage: bash auto-update/schedule.sh [install|remove|status|run-now]
# ============================================================

SUITE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
UPDATE_SCRIPT="$SUITE_DIR/auto-update/update.sh"
CRON_TAG="# hermes-cyber-suite-autoupdate"

case "${1:-install}" in

  install)
    chmod +x "$UPDATE_SCRIPT"
    # Remove any old entry first
    crontab -l 2>/dev/null | grep -v "$CRON_TAG" | crontab - 2>/dev/null || true
    # Add: run at 06:00 every day
    (crontab -l 2>/dev/null; echo "0 6 * * * bash '$UPDATE_SCRIPT' >> '$SUITE_DIR/auto-update/update.log' 2>&1 $CRON_TAG") | crontab -
    echo "✅ Auto-update scheduled — runs daily at 06:00"
    echo "   Log: $SUITE_DIR/auto-update/update.log"
    echo "   Data: $SUITE_DIR/auto-update/data/"
    ;;

  remove)
    crontab -l 2>/dev/null | grep -v "$CRON_TAG" | crontab -
    echo "✅ Auto-update cron job removed"
    ;;

  status)
    if crontab -l 2>/dev/null | grep -q "$CRON_TAG"; then
      echo "✅ Auto-update is ACTIVE"
      crontab -l | grep "$CRON_TAG"
    else
      echo "❌ Auto-update is NOT scheduled"
    fi
    # Show last update time if available
    SUMMARY="$SUITE_DIR/auto-update/data/summary.json"
    if [ -f "$SUMMARY" ]; then
      python3 -I -c "
import json
d = json.load(open('$SUMMARY'))
print(f\"   Last update: {d.get('last_updated','unknown')}\")
print(f\"   CVEs: {d.get('cve_count',0)} critical  |  MITRE: {d.get('mitre_techniques',0)} techniques  |  CISA KEV: {d.get('cisa_kev_total',0)} exploited\")
"
    fi
    ;;

  run-now)
    echo "🔄 Running update now..."
    bash "$UPDATE_SCRIPT"
    ;;

  *)
    echo "Usage: $0 [install|remove|status|run-now]"
    exit 1
    ;;
esac

#!/usr/bin/env bash
# ============================================================
#  Hermes Cyber Suite — Auto-Update Engine
#  Runs daily via cron or manually: bash auto-update/update.sh
#  Updates: CVE feed · MITRE ATT&CK · tool versions · threat intel
# ============================================================

set -euo pipefail

SUITE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="$SUITE_DIR/auto-update/data"
LOG_FILE="$SUITE_DIR/auto-update/update.log"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

mkdir -p "$DATA_DIR"

log() { echo "[$TIMESTAMP] $*" | tee -a "$LOG_FILE"; }

log "=============================="
log "Hermes Auto-Update Starting..."
log "=============================="

# ── 1. Latest CVEs (NVD API — free, no key needed) ────────────
log "📡 Fetching latest CVEs from NVD..."
CVE_URL="https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=20&cvssV3Severity=CRITICAL"
if curl -sf --max-time 15 "$CVE_URL" -o "$DATA_DIR/cves_raw.json" 2>/dev/null; then
  # Parse to clean summary JSON
  python3 -I - <<'PYEOF' "$DATA_DIR/cves_raw.json" "$DATA_DIR/cves.json"
import json, sys
raw = json.load(open(sys.argv[1]))
out = []
for item in raw.get("vulnerabilities", [])[:10]:
    cve = item.get("cve", {})
    desc = cve.get("descriptions", [{}])
    desc_text = next((d["value"] for d in desc if d.get("lang") == "en"), "")
    metrics = cve.get("metrics", {})
    cvss = ""
    for key in ["cvssMetricV31", "cvssMetricV30", "cvssMetricV2"]:
        if key in metrics:
            cvss = metrics[key][0].get("cvssData", {}).get("baseScore", "")
            break
    out.append({
        "id": cve.get("id", ""),
        "published": cve.get("published", "")[:10],
        "score": cvss,
        "description": desc_text[:200]
    })
json.dump({"updated": sys.argv[2].split("/")[-1], "cves": out}, open(sys.argv[2], "w"), indent=2)
print(f"  ✓ {len(out)} critical CVEs saved")
PYEOF
  log "✓ CVE feed updated ($(python3 -I -c "import json; d=json.load(open('$DATA_DIR/cves.json')); print(len(d['cves']))" 2>/dev/null || echo '?') entries)"
else
  log "⚠ CVE fetch failed — using cached data"
fi

# ── 2. MITRE ATT&CK technique count ───────────────────────────
log "🗡️  Checking MITRE ATT&CK updates..."
MITRE_URL="https://raw.githubusercontent.com/mitre/cti/master/enterprise-attack/enterprise-attack.json"
if curl -sf --max-time 20 "$MITRE_URL" -o "$DATA_DIR/mitre_raw.json" 2>/dev/null; then
  python3 -I - <<'PYEOF' "$DATA_DIR/mitre_raw.json" "$DATA_DIR/mitre.json"
import json, sys
raw = json.load(open(sys.argv[1]))
techniques = [o for o in raw.get("objects", []) if o.get("type") == "attack-pattern" and not o.get("revoked", False)]
tactics = list({t.get("shortname","") for o in techniques for t in o.get("kill_chain_phases", []) if t.get("kill_chain_name") == "mitre-attack"})
json.dump({
    "total_techniques": len(techniques),
    "total_tactics": len(tactics),
    "tactics": sorted(tactics),
    "last_updated": sys.argv[2]
}, open(sys.argv[2], "w"), indent=2)
print(f"  ✓ {len(techniques)} techniques across {len(tactics)} tactics")
PYEOF
  log "✓ MITRE ATT&CK data updated"
else
  log "⚠ MITRE fetch failed — using cached data"
fi

# ── 3. Installed tool versions ─────────────────────────────────
log "🔧 Checking installed tool versions..."
python3 -I - <<'PYEOF' "$DATA_DIR/tools.json"
import subprocess, json, sys, shutil
from datetime import datetime

TOOLS = {
    "nmap":       ["nmap", "--version"],
    "wireshark":  ["wireshark", "--version"],
    "tshark":     ["tshark", "--version"],
    "metasploit": ["msfconsole", "--version"],
    "sqlmap":     ["sqlmap", "--version"],
    "hydra":      ["hydra", "--version"],
    "aircrack":   ["aircrack-ng", "--version"],
    "john":       ["john", "--version"],
    "whatweb":    ["whatweb", "--version"],
    "subfinder":  ["subfinder", "-version"],
}

results = {}
for name, cmd in TOOLS.items():
    if shutil.which(cmd[0]):
        try:
            out = subprocess.check_output(cmd, stderr=subprocess.STDOUT, timeout=5).decode().strip().split("\n")[0]
            results[name] = {"installed": True, "version": out[:80]}
        except Exception as e:
            results[name] = {"installed": True, "version": "installed"}
    else:
        results[name] = {"installed": False, "version": None}

installed = sum(1 for v in results.values() if v["installed"])
json.dump({"checked": datetime.now().strftime("%Y-%m-%d"), "tools": results, "installed_count": installed}, open(sys.argv[1], "w"), indent=2)
print(f"  ✓ {installed}/{len(TOOLS)} tools found")
PYEOF
log "✓ Tool versions checked"

# ── 4. Threat intel — CISA known exploited vulnerabilities ────
log "🛡️  Fetching CISA Known Exploited Vulnerabilities..."
CISA_URL="https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
if curl -sf --max-time 20 "$CISA_URL" -o "$DATA_DIR/cisa_raw.json" 2>/dev/null; then
  python3 -I - <<'PYEOF' "$DATA_DIR/cisa_raw.json" "$DATA_DIR/cisa.json"
import json, sys
raw = json.load(open(sys.argv[1]))
vulns = raw.get("vulnerabilities", [])
# Latest 15 by dateAdded
latest = sorted(vulns, key=lambda x: x.get("dateAdded",""), reverse=True)[:15]
out = [{
    "cveID": v.get("cveID",""),
    "vendorProject": v.get("vendorProject",""),
    "product": v.get("product",""),
    "vulnerabilityName": v.get("vulnerabilityName",""),
    "dateAdded": v.get("dateAdded",""),
    "shortDescription": v.get("shortDescription","")[:150],
    "requiredAction": v.get("requiredAction","")[:100],
    "dueDate": v.get("dueDate","")
} for v in latest]
json.dump({"total": len(vulns), "latest": out, "catalogVersion": raw.get("catalogVersion","")}, open(sys.argv[2], "w"), indent=2)
print(f"  ✓ {len(vulns)} CISA KEV entries, {len(out)} latest saved")
PYEOF
  log "✓ CISA KEV feed updated"
else
  log "⚠ CISA fetch failed — using cached data"
fi

# ── 5. Write combined update summary ──────────────────────────
log "📝 Writing update summary..."
python3 -I - <<'PYEOF' "$DATA_DIR"
import json, os, sys
from datetime import datetime

data_dir = sys.argv[1]

def load(name):
    p = os.path.join(data_dir, name)
    return json.load(open(p)) if os.path.exists(p) else {}

cves   = load("cves.json")
mitre  = load("mitre.json")
tools  = load("tools.json")
cisa   = load("cisa.json")

summary = {
    "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    "cve_count": len(cves.get("cves", [])),
    "mitre_techniques": mitre.get("total_techniques", 0),
    "mitre_tactics": mitre.get("total_tactics", 0),
    "tools_installed": tools.get("installed_count", 0),
    "cisa_kev_total": cisa.get("total", 0),
    "cisa_latest": cisa.get("latest", [])[:5],
    "critical_cves": cves.get("cves", [])[:5],
}
json.dump(summary, open(os.path.join(data_dir, "summary.json"), "w"), indent=2)
print(f"  ✓ Summary written — {summary['last_updated']}")
PYEOF

log "=============================="
log "✅ Auto-update complete!"
log "   CVEs:  $(python3 -I -c "import json; print(len(json.load(open('$DATA_DIR/cves.json'))['cves']))" 2>/dev/null || echo '?') critical"
log "   MITRE: $(python3 -I -c "import json; print(json.load(open('$DATA_DIR/mitre.json'))['total_techniques'])" 2>/dev/null || echo '?') techniques"
log "   CISA:  $(python3 -I -c "import json; print(json.load(open('$DATA_DIR/cisa.json'))['total'])" 2>/dev/null || echo '?') known exploited"
log "=============================="

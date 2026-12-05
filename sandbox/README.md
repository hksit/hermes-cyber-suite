# Hermes Sandbox — Isolated Scan Environment

Run ALL security tools safely inside Docker.
Your host PC (Windows / Mac / Linux) is NEVER touched by scans.

## How it works

```
Your PC
  └─ Hermes Dashboard (browser)
       └─ Sandbox API (Node.js, localhost:7788)
            └─ Docker Container (Kali Linux)
                 ├─ nmap
                 ├─ subfinder
                 ├─ whatweb
                 ├─ nikto
                 └─ /scans/ ← results come back here only
```

Even if a scan downloads malware or hits a honeypot — it is **trapped inside the container**.
Stop the container → everything inside is destroyed.

## Requirements

| Platform | Install |
|---|---|
| Windows | [Docker Desktop for Windows](https://docs.docker.com/desktop/windows/) |
| Mac | [Docker Desktop for Mac](https://docs.docker.com/desktop/mac/) |
| Kali/Linux | `sudo apt install docker.io && sudo systemctl start docker` |

## Quick Start

```bash
# 1. Start the sandbox API (keep this terminal open)
node sandbox/sandbox-api.js

# 2. In another terminal — build and start the Docker container
cd sandbox
docker-compose up -d

# 3. Open the Hermes Dashboard
# Click the 🐳 SANDBOX button in the topbar
```

## Security Design

| Feature | Detail |
|---|---|
| Network isolation | Container uses bridge network — cannot reach host services |
| No host filesystem | Only /scans output folder is mounted |
| Non-root user | Tools run as `sandboxuser` — not root |
| Capability drop | Only NET_RAW + NET_ADMIN + NET_BIND_SERVICE |
| Resource limits | Max 1 CPU core, 512MB RAM |
| Command whitelist | Only approved tools: nmap, subfinder, whatweb, nikto, masscan, dnsrecon, amass, curl |
| Shell injection blocked | Metacharacters ;&|`$() blocked in API |
| Timeout | 5 minutes max per scan — auto-killed |

## For TAFE Students

This sandbox is designed for the **22603VIC Certificate IV in Cyber Security** curriculum.
It lets you safely practice:
- Reconnaissance (nmap, subfinder)
- Web fingerprinting (whatweb, nikto)
- DNS enumeration (dnsrecon)

**Always scan only systems you own or have written permission to test.**

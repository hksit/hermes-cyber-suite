# ⚡ Hermes Agent — Cybersecurity Control Center

> USB-portable, cloud-deployable AI pentesting dashboard powered by [Hermes Agent](https://github.com/NousResearch/hermes-agent) by Nous Research.

![License](https://img.shields.io/badge/license-MIT-green) ![Platform](https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20WSL2-blue) ![Tools](https://img.shields.io/badge/tools-15-cyan) ![MITRE Skills](https://img.shields.io/badge/MITRE%20skills-754-orange)

📖 **[View Full Interactive Manual with Screenshots](https://hksit.github.io/hermes-cyber-suite/manual.html)**

---

## 📸 Screenshots

### Main Dashboard — 15 Security Tools at a Glance
![Hermes Cyber Suite Dashboard](docs/screenshots/dashboard.svg)

### Pentest Report Generator
![Report Generator Panel](docs/screenshots/report-panel.svg)

### Professional HTML Report Output
![Report Output](docs/screenshots/report-output.svg)

---

## ✨ Features

- 🧠 **Hermes Agent** — self-improving AI agent with persistent memory across sessions
- 🖥️ **React Dashboard** — real-time control center to install, start, stop and monitor all tools
- 📡 **Wireshark Panel** — live packet capture monitor with color-coded traffic
- 🔌 **USB Portable** — plug into any Linux/macOS/WSL2 machine, no pre-install needed
- ☁️ **Cloud Connectors** — one-command deploy to Vercel, Netlify, AWS or DigitalOcean
- ⚔️ **754 MITRE ATT&CK Skills** — 26 security domains mapped to MITRE framework

---

## 🛠️ Tools Included

| Tool | Category | Purpose |
|------|----------|---------|
| 🧠 Hermes Agent | Core | Self-improving AI pentesting agent |
| 🐳 Docker | Core | Sandboxed execution backend |
| 🔍 Nmap | Recon | Network scanner & port mapper |
| 📡 Wireshark | Monitor | Live packet capture & analysis |
| 💣 Metasploit | Exploit | Full exploitation framework |
| 🗄️ SQLMap | Exploit | Automated SQL injection |
| 🌐 Subfinder | Recon | Subdomain discovery |
| 🕵️ WhatWeb | Recon | Web tech fingerprinting |
| 🔓 Hydra | Exploit | Password brute-force |
| 🔥 Burp Suite | Web | Web app security proxy |
| 📶 Aircrack-ng | Wireless | WiFi security auditing |
| 🔨 John the Ripper | Exploit | Password cracking |
| ⚔️ Cyber Skills Pack | Skills | 754 MITRE ATT&CK skills |
| 🕸️ Web Pentest Skill | Skills | Automated web pentesting |
| 🔬 Code Audit Skill | Skills | SAST scanning & auto-patching |

---

## 🚀 Quick Start

### USB Portable (Recommended)

```bash
# 1. Extract ZIP to USB drive
unzip hermes-usb-suite.zip -d /media/YOUR_USB/

# 2. Plug into any Linux/macOS machine and launch
cd /media/YOUR_USB/hermes-usb
chmod +x START.sh && ./START.sh
# → Dashboard opens at http://localhost:3000
```

### Local from Source

```bash
git clone https://github.com/hksit/hermes-cyber-suite
cd hermes-cyber-suite/dashboard
npm install && npm start
```

### Docker

```bash
docker build -t hermes-dashboard .
docker run -p 3000:3000 hermes-dashboard
```

---

## ☁️ Cloud Deployment

Edit `config/cloud.conf` and run `START.sh`:

```bash
# config/cloud.conf
CLOUD_PROVIDER="vercel"       # vercel | netlify | aws | digitalocean | local
VERCEL_TOKEN="your_token"
```

| Provider | Cost | Deploy Time |
|----------|------|-------------|
| Vercel | Free tier | ~1 min |
| Netlify | Free tier | ~1 min |
| AWS EC2 | ~$5/mo | ~3 min |
| DigitalOcean | ~$5/mo | ~3 min |

---

## 📁 File Structure

```
hermes-cyber-suite/
├── START.sh                    ← USB launcher (auto-detects OS)
├── README.md
├── .gitignore
├── config/
│   ├── cloud.conf.example      ← template (copy → cloud.conf, add your keys)
│   └── .gitignore              ← protects cloud.conf from being committed
├── dashboard/
│   ├── package.json
│   ├── public/index.html
│   └── src/
│       ├── index.js
│       └── App.js              ← main dashboard component
└── cloud-connectors/
    ├── deploy-vercel.sh
    ├── deploy-netlify.sh
    ├── deploy-aws.sh
    └── deploy-digitalocean.sh
```

---

## ⚙️ System Requirements

| Item | Minimum | Recommended |
|------|---------|-------------|
| OS | Linux / macOS / WSL2 | Ubuntu 22.04+ |
| RAM | 4 GB | 8 GB+ |
| Disk | 2 GB | 10 GB |
| Node.js | v20+ | v22 (auto-installed) |
| USB | 4 GB | 16 GB USB 3.0 |

---

## 🔐 Hermes Skills

```bash
# Install 754-skill MITRE ATT&CK pack
hermes skills install github:mukul975/Anthropic-Cybersecurity-Skills

# Install web pentest skill
hermes skills install security-web-pentest

# Install code audit skill
hermes skills install security-code-audit

# Browse all skills
hermes skills browse
```

**26 Security Domains:** Reconnaissance · OSINT · Web App Testing · API Security · Exploitation · Privilege Escalation · Lateral Movement · Active Directory · Cloud Security · Container Security · CI/CD Security · Wireless · Mobile · Forensics · Malware Analysis · Threat Intel · Incident Response · Cryptography · Reverse Engineering · Social Engineering · AI Security · Compliance · Report Generation · and more.

---

## 📡 Wireshark Monitor

Click **📡 START WIRESHARK** in the dashboard header. Color-coded live traffic:

- 🔵 **Cyan** — Normal packets
- 🟡 **Yellow** — Suspicious / unusual traffic  
- ⚫ **Dim** — System info messages

CLI usage:
```bash
tshark -i eth0                    # capture on eth0
tshark -i eth0 -Y "http"          # filter HTTP only
tshark -i eth0 -w capture.pcap    # save to file
```

---

## 🐙 GitHub Setup

```bash
# 1. Init and add files
git init
git add .

# 2. Protect credentials
echo "config/cloud.conf" >> .gitignore
echo "*.pem" >> .gitignore

# 3. Push
git commit -m "Initial commit — Hermes Cybersecurity Suite"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/hermes-cyber-suite
git push -u origin main
```

> ⚠️ **Never commit `config/cloud.conf`** — it contains your API keys. It is excluded by `.gitignore` by default.

---

## ⚖️ Legal & Ethics

> **Authorized use only.** This suite is for penetration testing on systems you **own** or have **explicit written authorization** to test. Unauthorized pentesting is illegal in most jurisdictions including Australia (Criminal Code Act 1995), USA (CFAA), UK (Computer Misuse Act 1990), and India (IT Act 2000 §43/66).

- ✅ Always get written authorization before testing
- ✅ Only test within the agreed scope
- ✅ Document all testing activity
- ❌ Never test production systems without explicit consent
- ❌ Never expand scope beyond what was authorized

---

## 📄 License

MIT License — built on [Hermes Agent](https://github.com/NousResearch/hermes-agent) by Nous Research.

---

*Dashboard UI built with React 18 · Dark theme · Real-time monitoring*

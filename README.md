# ⚡ Hermes Agent — Cybersecurity Control Center

> USB-portable, cloud-deployable AI pentesting dashboard for **TAFE Certificate IV Cyber Security** students and security professionals.
> Built on [Hermes Agent](https://github.com/NousResearch/hermes-agent) by Nous Research.

![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20WSL2-blue)
![Tools](https://img.shields.io/badge/tools-15-cyan)
![MITRE Skills](https://img.shields.io/badge/MITRE%20skills-754-orange)
![TAFE](https://img.shields.io/badge/TAFE-Cert%20IV%20Cyber%20Security-purple)

📖 **[Interactive Manual](https://hksit.github.io/hermes-cyber-suite/manual.html)** &nbsp;|&nbsp; 🎓 **[Student Lab Guide](STUDENT-GUIDE.md)** &nbsp;|&nbsp; ⚠️ **Authorised use only**

---

## 📸 Screenshots

### Main Dashboard — 15 Security Tools at a Glance
![Hermes Cyber Suite Dashboard](docs/screenshots/dashboard.svg)

### Pentest Report Generator
![Report Generator Panel](docs/screenshots/report-panel.svg)

### Professional HTML Report Output
![Report Output](docs/screenshots/report-output.svg)

### AI Assistant + Provider Settings (Groq, Gemini, Ollama, Claude, Custom MCP)
![AI Assistant and Provider Settings](docs/screenshots/ai-assistant.svg)

---

## 🧠 AI Assistant — Plug in Any AI

Hermes includes an **open AI plugin system** — bring your own API key and the AI Assistant activates instantly. No vendor lock-in.

| Provider | Cost | Best For |
|----------|------|---------|
| ⚡ **Groq** (Recommended for students) | **FREE** — 14,400 req/day | Fast llama3, great for lab help |
| ✨ **Google Gemini** | **FREE** — 1M tokens/day | CVE summaries, threat analysis |
| 🤖 **OpenAI GPT-4** | Paid (affordable) | Complex pentest reasoning |
| 🧡 **Anthropic Claude** | Paid (affordable) | Security analysis, report writing |
| 🦙 **Ollama (Local)** | **FREE** — runs offline | Air-gapped labs, full privacy |
| 🔌 **Custom MCP Server** | FREE | Shodan, VirusTotal, any tool |

**How it works:** Click **⚙ AI** in the dashboard header → paste your API key → click ACTIVATE. Keys are stored only in your browser's localStorage — never committed to GitHub.

The AI Assistant guides students through:
- Running and interpreting Nmap, Metasploit, SQLMap output
- TAFE Cert IV lab exercises step-by-step
- Writing professional pentest findings
- Understanding CVEs and MITRE ATT&CK techniques

---

## ⚠️ Ethical & Legal Use

> **Always test only on systems you own or have written authorisation to test.**
> Unauthorised penetration testing is illegal under the *Australian Cybercrime Act 2001* and
> the *Criminal Code Act 1995 (Cth)*. All student labs use `localhost` and isolated lab VMs only.

---

## 🎓 For TAFE Students

This suite covers **Certificate IV in Cyber Security (22603VIC)** practical units:

| TAFE Unit | Tools Covered |
|-----------|--------------|
| VU23215 — Penetration Testing | Nmap, Metasploit, Hydra, SQLMap |
| VU23222 — Web Application Security | Burp Suite, WhatWeb, SQLMap |
| VU23221 — Incident Response | Wireshark, System Log |
| VU23217 — Network Security | Nmap, Wireshark, Subfinder |
| BSBINS401 — Report Writing | Built-in Report Generator |

👉 **[Open the Student Lab Guide](STUDENT-GUIDE.md)** — 6 hands-on labs, unit mapping, and assessment checklist.

---

## ✨ Features

- 🧠 **Hermes Agent** — self-improving AI security agent with 754 MITRE ATT&CK skills
- 🖥️ **React Dashboard** — real-time control center to install, start, stop and monitor tools
- 📡 **Wireshark Panel** — live packet capture with colour-coded protocol analysis
- 📋 **Report Generator** — professional PTES-standard pentest report (downloadable HTML/PDF)
- 🔌 **USB Portable** — plug into any Linux/macOS/WSL2 machine, no pre-install needed
- ☁️ **Cloud Connectors** — one-command deploy to Vercel, Netlify, AWS or DigitalOcean
- 💬 **Help & Feedback** — in-app bug reports & feature requests submitted directly to GitHub Issues, with screenshot upload

---

## 🛠️ 15 Security Tools

| Tool | Category | TAFE Relevance |
|------|----------|---------------|
| 🧠 Hermes Agent | Core | AI-assisted pentesting |
| 🐳 Docker | Core | Sandboxed lab environments |
| 🔍 Nmap | Recon | Port scanning — VU23215, VU23217 |
| 📡 Wireshark | Monitor | Packet analysis — VU23221, VU23216 |
| 💣 Metasploit | Exploit | Exploitation framework — VU23215 |
| 🗄️ SQLMap | Exploit | SQL injection — VU23222 |
| 🌐 Subfinder | Recon | Subdomain discovery |
| 🕵️ WhatWeb | Recon | Web fingerprinting — VU23222 |
| 🔓 Hydra | Exploit | Password auditing — VU23215 |
| 🔥 Burp Suite | Web | Web proxy — VU23222 |
| 📶 Aircrack-ng | Wireless | WiFi security |
| 🔨 John the Ripper | Exploit | Password cracking — VU23215 |
| ⚔️ Cyber Skills Pack | Skills | 754 MITRE ATT&CK skills |
| 🕸️ Web Pentest Skill | Skills | Automated web testing |
| 🔬 Code Audit Skill | Skills | SAST code scanning |

---

## 🚀 Quick Start

### 🪟 Windows (WSL2) — Recommended for Windows Users

**Step 1 — Enable WSL2** (one-time, requires restart)
```powershell
# Run in PowerShell as Administrator
wsl --install
# Restart your computer when prompted
```

**Step 2 — Open Ubuntu** (from Start Menu after restart)
```bash
# WSL2 Ubuntu terminal — run these commands:

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git

# Clone and launch Hermes
git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite/dashboard
npm install
npm start
# → Open http://localhost:3000 in your Windows browser (Chrome/Edge)
```

> 💡 **TAFE Lab tip:** WSL2 is already installed on most Windows 10/11 lab machines. Just open **Ubuntu** from the Start Menu and go from Step 2.

---

### 🐧 Linux — Native (Best Performance)
```bash
# Install Node.js (if not already installed)
sudo apt install nodejs npm git   # Ubuntu/Debian
# or
sudo dnf install nodejs npm git   # Fedora/RHEL

# Clone and launch
git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite/dashboard
npm install
npm start
# → Dashboard opens at http://localhost:3000
```

---

### 🍎 macOS
```bash
# Install Homebrew if needed: https://brew.sh
brew install node git

git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite/dashboard
npm install
npm start
# → Dashboard opens at http://localhost:3000
```

---

### 💾 USB Portable (Plug into any lab machine)
```bash
# Extract to USB drive, then:
cd /media/YOUR_USB/hermes-cyber-suite
chmod +x START.sh && ./START.sh
# → Dashboard opens automatically
```

### 🐳 Docker
```bash
docker build -t hermes-dashboard .
docker run -p 3000:3000 hermes-dashboard
```

---

## 📋 Pentest Report Generator

Click **📋 GENERATE REPORT** in the dashboard header to open the report panel:

1. Fill in **Engagement Details** (target, client, dates, scope, authorisation)
2. **Add Findings** with severity (Critical / High / Medium / Low), CVSS score, CVE, and MITRE ATT&CK technique
3. The dashboard auto-calculates your **Overall Risk Rating**
4. Click **⬇ DOWNLOAD REPORT** — saves a professional HTML file
5. Open in browser → **Print → Save as PDF** for assessment submission

> Reports follow the **PTES** (Penetration Testing Execution Standard) — the same format used in real industry engagements.

---

## ☁️ Cloud Deployment

| Provider | Cost | Setup |
|----------|------|-------|
| Vercel | Free | `vercel deploy` |
| Netlify | Free | `netlify deploy` |
| AWS EC2 | ~$5/mo | `./cloud-connectors/deploy-aws.sh` |
| DigitalOcean | ~$5/mo | `./cloud-connectors/deploy-digitalocean.sh` |

> ⚠️ **Never commit `config/cloud.conf`** — it contains API keys. Already excluded by `.gitignore`.

---

## 📁 Project Structure

```
hermes-cyber-suite/
├── START.sh                     ← USB/lab launcher
├── README.md                    ← This file
├── STUDENT-GUIDE.md             ← 🎓 Lab exercises for TAFE students
├── config/
│   └── cloud.conf.example       ← Copy → cloud.conf (never commit)
├── dashboard/
│   └── src/
│       ├── App.js               ← Main dashboard component
│       └── ReportGenerator.js   ← Pentest report builder
├── docs/
│   ├── manual.html              ← Interactive manual (GitHub Pages)
│   ├── index.html               ← Redirect to manual
│   └── screenshots/             ← Dashboard screenshots
└── cloud-connectors/            ← Deploy scripts
```

---

## ⚙️ System Requirements

| Item | Minimum | Recommended |
|------|---------|-------------|
| OS | Linux / macOS / WSL2 | Ubuntu 22.04+ / Kali Linux |
| RAM | 4 GB | 8 GB+ |
| Disk | 2 GB free | 10 GB |
| Node.js | v20+ | v22 |
| Browser | Any modern browser | Chrome / Firefox |

---

## 🔗 Resources for Students

| Resource | Link |
|---------|------|
| 🎓 Student Lab Guide | [STUDENT-GUIDE.md](STUDENT-GUIDE.md) |
| 📖 Interactive Manual | [hksit.github.io/hermes-cyber-suite](https://hksit.github.io/hermes-cyber-suite/manual.html) |
| ⚔️ MITRE ATT&CK | https://attack.mitre.org |
| 🌐 OWASP Top 10 | https://owasp.org/Top10 |
| 🐛 CVE Database | https://cve.mitre.org |
| 🧪 DVWA (Practice target) | https://github.com/digininja/DVWA |
| 🛡️ ASD Essential Eight | https://www.cyber.gov.au/resources-business-and-government/essential-cybersecurity/essential-eight |
| 📄 PTES Standard | http://www.pentest-standard.org |

---

## ⚖️ Legal & Ethics

This tool is for **authorised security testing only**.

✅ Always obtain **written authorisation** before any testing  
✅ Test only within the **agreed scope**  
✅ Use only on **your own lab machines or DVWA** in a student context  
✅ **Document all activity** — the Report Generator helps with this  
❌ Never test real websites, school systems, or external networks without teacher sign-off  
❌ Unauthorised testing is illegal — *Australian Cybercrime Act 2001, Criminal Code Act 1995 (Cth)*

---

## 📄 License

MIT License — built on [Hermes Agent](https://github.com/NousResearch/hermes-agent) by Nous Research.

---

*React 18 · Dark Theme · Real-time Monitoring · PTES Reports · 754 MITRE ATT&CK Skills*
*Designed for TAFE Certificate IV Cyber Security (22603VIC) students in Australia*

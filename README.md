# 🛡️ Hermes Cyber Suite
**AI-Powered Penetration Testing Platform**  
Kali Linux · Docker Sandbox · Manual & Auto Modes

---

## 👋 New User? Start Here

### First time only — 3 steps:

**Step 1 — Download the code**
```bash
git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite
```

**Step 2 — Run the installer** *(fixes everything automatically)*
```bash
sudo bash install.sh
```

**Step 3 — Start Hermes** *(every time you want to use it)*
```bash
bash START.sh
```

Then open your browser: **http://localhost:3000**

---

## 🚀 Daily Use

```bash
# Start the app
bash START.sh

# Stop the app
bash stop.sh

# Something broken? Run the quick fix
sudo bash fix.sh
```

---

## 🔧 Troubleshooting

| Problem | Fix |
|---|---|
| `localhost:3000` not loading | `sudo bash fix.sh` |
| "Port already in use" | `sudo bash fix.sh` |
| Docker not working | `sudo bash install.sh` |
| Scan not running | Check API: `curl http://localhost:7788/health` |
| Dashboard blank/broken | `cd dashboard && npm install && npm start` |
| Everything broken | `sudo bash install.sh` (safe to re-run) |

**See all fix commands in one place:**
```bash
cat REQUIREMENTS.txt
```

---

## 📋 Before Installing (optional check)
```bash
# Check if your system is ready before installing
sudo bash precheck.sh
```
This shows what's missing and auto-fixes what it can.

---

## 🛠️ What's Inside

| Feature | Description |
|---|---|
| 🤖 **AI Pentest Pipeline** | Enter a target → AI picks tools → scans → AI analyses → bug report |
| 🖐️ **Manual Mode** | AI plans the commands, you run them (for companies that block AI tools) |
| 🔍 **Local Scanner** | Check your own machine for vulnerabilities |
| 🐳 **Docker Sandbox** | All scans run safely inside an isolated Alpine container |
| 📊 **Dashboard** | Unified dark-theme UI with all tools in one place |

---

## ⚠️ Legal Notice

> **Only test systems you own or have written permission to test.**  
> Unauthorized penetration testing is illegal in most countries.

---

## 🔑 API Keys (AI features)

AI features (GPT, Claude, Gemini, Groq) need API keys.  
Add them in the app: **Settings → AI Provider**  
Keys are stored locally in your browser only — never uploaded anywhere.

---

## 📁 File Guide

```
hermes-cyber-suite/
├── START.sh          ← START HERE — launches everything
├── stop.sh           ← Stop all services
├── fix.sh            ← Fix any problem quickly
├── install.sh        ← Full installer (run once, or to reinstall)
├── precheck.sh       ← Check requirements before installing
├── REQUIREMENTS.txt  ← All fix commands in one place
├── dashboard/        ← React web UI (port 3000)
└── sandbox/          ← Node.js APIs (ports 7788-7790)
```

---

## 🆘 Still Stuck?

Run this and paste the output:
```bash
sudo bash precheck.sh
```

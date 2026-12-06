# 🛡️ Hermes Cyber Suite

> Cybersecurity training platform for TAFE students — built for Kali Linux.

---

## 🚀 Student Quick Start

**Two commands. That's it.**

```bash
git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite
bash install.sh
```

Your browser will open automatically. Follow the wizard inside the app — no more terminal needed.

---

## 📋 What the app installs for you

The app detects what's already on your system and only installs what's missing:

| Component | What it's for |
|-----------|--------------|
| Node.js v16+ | Runs the Hermes APIs |
| Docker Engine | Isolated sandbox container |
| Sandbox image | Safe environment for pentesting practice |
| Hermes APIs | Local scan, setup, and sandbox management |

---

## 🖥️ System Requirements

| | Minimum |
|---|---------|
| OS | Kali Linux (any recent version), or any Debian-based Linux |
| RAM | 4 GB |
| Disk | 10 GB free |
| Internet | Required for first install |

---

## 🔒 Security Notice

> **Always test only on systems you own or have written authorization to test.**
> Unauthorized penetration testing is illegal in most countries.
>
> This tool is for **educational use only** in a controlled lab environment.

---

## 👨‍🏫 For TAFE Instructors

### Distributing to students
- Share the GitHub link above, or provide the repo on a USB drive
- Students need internet access for the first install (Docker image ~200MB)
- After first install, the app works fully offline

### What students will see
1. Welcome screen with their name prompt
2. System scan — detects what's already installed
3. Step-by-step wizard — click RUN on each step
4. Sandbox ready — practice begins

### Resetting a student environment
Inside the app → Setup tab → **RESET** button clears all step states and re-scans.

---

## 🛠️ Troubleshooting

**App won't open after install.sh**
```bash
# Restart manually
cd ~/hermes-cyber-suite/dashboard
npx serve -s build -l 3000 &
# Then open http://localhost:3000
```

**Docker permission denied**
```bash
sudo usermod -aG docker $USER
# Log out and back in, then retry the Docker step in the app
```

**Port 3000 already in use**
```bash
kill $(lsof -ti:3000)
# Then re-run install.sh
```

---

## 📁 Project Structure

```
hermes-cyber-suite/
├── install.sh              ← Run this first
├── dashboard/              ← React web app (student UI)
│   ├── src/
│   │   └── SandboxManager.js  ← Main wizard component
│   └── build/              ← Compiled app (served on port 3000)
└── sandbox/
    ├── setup-api.js        ← Port 7790 — handles install steps
    ├── sandbox-api.js      ← Port 7788 — sandbox control
    ├── local-check-api.js  ← Port 7789 — local scan
    └── Dockerfile          ← Sandbox container definition
```

---

## 📄 License

Built for TAFE educational use. Not for commercial distribution.

---

*Hermes Cyber Suite — developed for cybersecurity education*

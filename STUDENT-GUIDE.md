# 📚 TAFE Student Guide — Hermes Cyber Suite

> **Certificate IV in Cyber Security (22603VIC) | Practical Lab Companion**

This guide maps every tool and feature in Hermes Cyber Suite to your TAFE course units.
Work through the labs in order — each one builds on the last.

---

## ⚠️ Ethical & Legal Reminder

> **Always test only on systems you own or have explicit written authorisation to test.**
> Unauthorised penetration testing is illegal under the *Australian Cybercrime Act 2001* and
> the *Criminal Code Act 1995 (Cth)*.
>
> All labs below use `localhost`, `127.0.0.1`, or private lab ranges (`192.168.x.x`) only.
> Never point these tools at live websites, school systems, or any external network without
> your teacher's written sign-off.

---

## 🗺️ Course Unit Mapping

| TAFE Unit | Hermes Tools | Labs |
|-----------|-------------|------|
| VU23215 — Penetration Testing | Nmap · Metasploit · Hydra · SQLMap | Lab 1, 2, 4 |
| VU23222 — Web Security | Burp Suite · WhatWeb · SQLMap | Lab 3, 4 |
| VU23221 — Incident Response | Wireshark · System Log | Lab 5 |
| VU23217 — Network Security | Nmap · Wireshark · Subfinder | Lab 1, 5 |
| VU23216 — Security Protocols | Wireshark packet analysis | Lab 5 |
| BSBINS401 — Report Writing | Report Generator | Lab 6 |

---

## 🚀 Getting Started (5 minutes)

### Step 1 — Install Node.js (if not already installed)
```bash
# Ubuntu / Kali / Debian
sudo apt update && sudo apt install nodejs npm -y

# macOS
brew install node

# Windows WSL2
sudo apt update && sudo apt install nodejs npm -y
```

### Step 2 — Clone and Launch
```bash
git clone https://github.com/hksit/hermes-cyber-suite.git
cd hermes-cyber-suite/dashboard
npm install
npm start
# → Opens at http://localhost:3000
```

### Step 3 — Open the Manual
Visit **http://localhost:3000** and click **📖 Manual** in the header,
or open `docs/manual.html` directly in your browser.

---

## 🧪 Lab Exercises

---

### LAB 1 — Network Reconnaissance with Nmap
**Unit:** VU23217 / VU23215 | **Duration:** 30 min | **Difficulty:** ⭐

**Objective:** Discover open ports and services on a target host.

**Setup:** Make sure you are scanning only your own machine (`localhost`).

**Steps:**
1. In the dashboard, click **🔍 Nmap → Install** and wait for ✓ INSTALLED
2. Click **▶ START** to open the Nmap terminal panel
3. Run a basic scan:
   ```bash
   nmap -sV localhost
   ```
4. Run a more detailed scan:
   ```bash
   nmap -sV -sC -O localhost
   ```
5. Try scanning your own private network range (ask teacher first):
   ```bash
   nmap -sn 192.168.1.0/24
   ```

**Record in your logbook:**
- How many open ports did you find?
- What service is running on each port?
- What OS did Nmap detect?

**Add a finding** in the Report Generator with:
- Title: `Open ports discovered on localhost`
- Severity: INFO or LOW
- Tool: Nmap
- Evidence: paste your scan output

---

### LAB 2 — Vulnerability Assessment with Metasploit
**Unit:** VU23215 | **Duration:** 45 min | **Difficulty:** ⭐⭐

**Objective:** Use Metasploit to identify known vulnerabilities on your lab machine.

> ⚠️ **Lab environment only.** Run against `localhost` or a dedicated Metasploitable VM.

**Steps:**
1. Install **💣 Metasploit** from the dashboard
2. Open a terminal and launch the Metasploit console:
   ```bash
   msfconsole
   ```
3. Search for a module:
   ```bash
   msf> search type:auxiliary name:smb
   ```
4. Run a vulnerability scanner:
   ```bash
   msf> use auxiliary/scanner/portscan/tcp
   msf> set RHOSTS 127.0.0.1
   msf> run
   ```
5. Document your findings

**Discussion question for class:**
*What is the difference between a vulnerability scanner and an exploitation framework?*

---

### LAB 3 — Web Application Testing with WhatWeb + Burp Suite
**Unit:** VU23222 | **Duration:** 40 min | **Difficulty:** ⭐⭐

**Objective:** Fingerprint a web application and intercept HTTP traffic.

**Steps:**
1. Install **🕵️ WhatWeb** and **🔥 Burp Suite** from the dashboard
2. Run WhatWeb against a local test server:
   ```bash
   whatweb http://localhost:3000
   ```
3. Note the technologies detected (framework, server, CMS, etc.)
4. Configure your browser to proxy through Burp Suite (127.0.0.1:8080)
5. Browse to `http://localhost:3000` and inspect the intercepted requests in Burp

**Record:**
- What technologies did WhatWeb identify?
- What HTTP headers can you see in Burp? Are any security headers missing?

**Add a finding:** Missing `X-Frame-Options` or `Content-Security-Policy` header

---

### LAB 4 — SQL Injection Detection with SQLMap
**Unit:** VU23215 / VU23222 | **Duration:** 30 min | **Difficulty:** ⭐⭐

**Objective:** Detect SQL injection vulnerabilities in a test application.

> ⚠️ **Use ONLY on DVWA (Damn Vulnerable Web App) or a dedicated lab target.**
> Never run SQLMap against real websites.

**Setup:** Install DVWA locally first:
```bash
docker run --rm -p 8080:80 vulnerables/web-dvwa
```

**Steps:**
1. Install **🗄️ SQLMap** from the dashboard
2. Set DVWA security to LOW in the browser
3. Find the vulnerable login page URL
4. Run SQLMap:
   ```bash
   sqlmap -u "http://localhost:8080/dvwa/vulnerabilities/sqli/?id=1&Submit=Submit" \
     --cookie="PHPSESSID=your_session; security=low" \
     --dbs
   ```
5. Record the databases found

**Add a finding:**
- Severity: **CRITICAL**
- CVE: CVE-2024-XXXX (use a real one from the DVWA database)
- MITRE: T1190 — Exploit Public-Facing Application

---

### LAB 5 — Packet Capture & Analysis with Wireshark
**Unit:** VU23221 / VU23216 | **Duration:** 35 min | **Difficulty:** ⭐⭐

**Objective:** Capture and analyse live network traffic to identify anomalies.

**Steps:**
1. Install **📡 Wireshark** from the dashboard and click **▶ START**
2. The Wireshark live panel will show captured packets in real time
3. Watch the colour-coded traffic:
   - 🔵 Blue = DNS queries (domain lookups)
   - 🟡 Yellow = responses / normal TCP
   - 🔴 Red = anomalies, ARP requests, potential issues
4. Try to identify:
   - Which protocols are most common?
   - Is there any unencrypted HTTP traffic?
   - Any ARP broadcasts (possible network scan)?
5. Capture for 2 minutes, then stop and filter:
   ```
   http          (unencrypted web traffic)
   dns           (name lookups)
   arp           (network discovery)
   tcp.port==22  (SSH connections)
   ```

**Incident Response task:**
Write a 1-paragraph incident report describing one suspicious packet you found.
Use the **Report Generator → Add Finding** to record it formally.

---

### LAB 6 — Professional Pentest Report Writing
**Unit:** BSBINS401 | **Duration:** 20 min | **Difficulty:** ⭐

**Objective:** Produce a professional penetration test report from your lab findings.

**Steps:**
1. Click **📋 GENERATE REPORT** in the dashboard header
2. Fill in Engagement Details:
   - Target: `localhost / 127.0.0.1`
   - Client: `[Your Name] — TAFE Lab`
   - Start/End Date: today's date
   - Scope: `localhost, 127.0.0.1`
   - Authorisation: `Self-authorised lab machine`
3. Add all findings from Labs 1–5 above
4. Review the auto-calculated Risk Rating at the top
5. Click **⬇ DOWNLOAD REPORT** — saves as a `.html` file
6. Open in browser and **Print → Save as PDF** for submission

**Assessment tip:** This report format follows the **PTES** (Penetration Testing Execution Standard)
used in real industry engagements — you can submit it as portfolio evidence.

---

## 📋 Assessment Checklist

Before submitting your work, make sure you can answer:

- [ ] I can explain what each tool does and when to use it
- [ ] I scanned only authorised targets (my own machine / DVWA)
- [ ] I recorded findings with severity (Critical / High / Medium / Low)
- [ ] I know the MITRE ATT&CK technique for each finding
- [ ] I generated a professional pentest report
- [ ] I can explain the remediation for each finding I found
- [ ] I understand why unauthorised testing is illegal

---

## 🔗 Useful Resources

| Resource | Link |
|---------|------|
| Interactive Manual | https://hksit.github.io/hermes-cyber-suite/manual.html |
| MITRE ATT&CK Framework | https://attack.mitre.org |
| OWASP Top 10 | https://owasp.org/Top10 |
| CVE Database | https://cve.mitre.org |
| PTES Standard | http://www.pentest-standard.org |
| DVWA (practice target) | https://github.com/digininja/DVWA |
| Kali Linux Tools | https://www.kali.org/tools |
| ASD Essential Eight | https://www.cyber.gov.au/resources-business-and-government/essential-cybersecurity/essential-eight |

---

## 🆘 Troubleshooting

| Problem | Solution |
|---------|---------|
| Dashboard won't start | Run `npm install` again inside `dashboard/` folder |
| Tool shows FAILED | Check you're on Linux/macOS/WSL2 — not Windows native |
| Nmap not found | `sudo apt install nmap` or click Install in dashboard |
| Permission denied | Add `sudo` before the command |
| Wireshark shows no packets | Try running as root: `sudo npm start` |
| Report won't download | Allow pop-ups in your browser settings |

---

*Hermes Agent Cybersecurity Suite — MIT License — For educational use*
*Always test ethically and legally. Only scan systems you own or have written permission to test.*

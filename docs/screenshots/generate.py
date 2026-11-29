#!/usr/bin/env python3 -I
"""Generate SVG screenshots for Hermes Cyber Suite docs"""
import os

SCREENS = {
    "dashboard.svg": """<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700">
  <rect width="1200" height="700" fill="#080b14"/>
  <!-- Header bar -->
  <rect width="1200" height="52" fill="#090d18"/>
  <rect y="52" width="1200" height="1" fill="#1a2840"/>
  <!-- Logo -->
  <rect x="16" y="10" width="32" height="32" rx="6" fill="url(#grad1)"/>
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00ff88"/>
      <stop offset="100%" style="stop-color:#00cfff"/>
    </linearGradient>
    <linearGradient id="progGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#4fc3f7"/>
      <stop offset="100%" style="stop-color:#7c4dff"/>
    </linearGradient>
  </defs>
  <text x="27" y="31" font-size="16" fill="white" text-anchor="middle">⚡</text>
  <text x="58" y="26" font-size="13" fill="#00ff88" font-family="monospace" font-weight="bold" letter-spacing="3">HERMES AGENT</text>
  <text x="58" y="40" font-size="9" fill="#334455" font-family="monospace" letter-spacing="3">CYBERSECURITY CONTROL CENTER</text>
  <!-- Stats -->
  <text x="750" y="22" font-size="20" fill="#00ff88" font-family="monospace" font-weight="bold" text-anchor="middle">3</text>
  <text x="750" y="36" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">INSTALLED</text>
  <text x="820" y="22" font-size="20" fill="#ffaa00" font-family="monospace" font-weight="bold" text-anchor="middle">10</text>
  <text x="820" y="36" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">PENDING</text>
  <text x="890" y="22" font-size="20" fill="#00cfff" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <text x="890" y="36" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">RUNNING</text>
  <text x="960" y="22" font-size="20" fill="#ff4466" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <text x="960" y="36" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">FAILED</text>
  <!-- Buttons -->
  <rect x="1010" y="12" width="80" height="28" rx="4" fill="#001520" stroke="#00cfff" stroke-width="1"/>
  <text x="1050" y="30" font-size="10" fill="#00cfff" font-family="monospace" text-anchor="middle">📡 WIRESHARK</text>
  <rect x="1100" y="12" width="80" height="28" rx="4" fill="#00ff88"/>
  <text x="1140" y="30" font-size="10" fill="#001a0a" font-family="monospace" font-weight="bold" text-anchor="middle">⚡ INSTALL ALL</text>
  <!-- Cat bar -->
  <rect y="53" width="1200" height="36" fill="#090d18"/>
  <rect y="89" width="1200" height="1" fill="#1a2840"/>
  <rect x="12" y="61" width="40" height="20" rx="10" fill="#001520" stroke="#00cfff" stroke-width="1"/>
  <text x="32" y="75" font-size="9" fill="#00cfff" font-family="monospace" text-anchor="middle">ALL</text>
  <rect x="60" y="61" width="48" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="84" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">CORE</text>
  <rect x="116" y="61" width="54" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="143" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">RECON</text>
  <rect x="178" y="61" width="60" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="208" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">EXPLOIT</text>
  <rect x="246" y="61" width="40" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="266" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">WEB</text>
  <rect x="294" y="61" width="68" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="328" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">WIRELESS</text>
  <rect x="370" y="61" width="62" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="401" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">MONITOR</text>
  <rect x="440" y="61" width="52" height="20" rx="10" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="466" y="75" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">SKILLS</text>
  <!-- Tool grid - 3x2 -->
  <!-- Card 1: Hermes Agent RUNNING -->
  <rect x="12" y="100" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="20" y="110" width="32" height="32" rx="6" fill="rgba(0,255,136,.15)"/>
  <text x="36" y="131" font-size="16" text-anchor="middle">🧠</text>
  <text x="62" y="123" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Hermes Agent</text>
  <text x="62" y="137" font-size="9" fill="#445566" font-family="monospace">CORE</text>
  <text x="20" y="158" font-size="10" fill="#5a7a9a" font-family="monospace">Self-improving AI agent · 754 MITRE ATT&amp;CK skills</text>
  <rect x="20" y="168" width="68" height="16" rx="8" fill="rgba(0,207,255,.12)"/>
  <text x="54" y="179" font-size="9" fill="#00cfff" font-family="monospace" font-weight="bold" text-anchor="middle">● RUNNING</text>
  <rect x="20" y="190" width="376" height="3" rx="2" fill="#1a2840"/>
  <rect x="20" y="190" width="376" height="3" rx="2" fill="#00ff88"/>
  <rect x="20" y="200" width="80" height="20" rx="4" fill="rgba(255,68,102,.1)" stroke="#ff4466" stroke-width="1"/>
  <text x="60" y="214" font-size="9" fill="#ff4466" font-family="monospace" text-anchor="middle">■ STOP</text>
  <!-- Card 2: Docker INSTALLED -->
  <rect x="408" y="100" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="416" y="110" width="32" height="32" rx="6" fill="rgba(0,207,255,.15)"/>
  <text x="432" y="131" font-size="16" text-anchor="middle">🐳</text>
  <text x="458" y="123" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Docker</text>
  <text x="458" y="137" font-size="9" fill="#445566" font-family="monospace">CORE</text>
  <text x="416" y="158" font-size="10" fill="#5a7a9a" font-family="monospace">Container runtime for sandboxed execution</text>
  <rect x="416" y="168" width="80" height="16" rx="8" fill="rgba(0,255,136,.12)"/>
  <text x="456" y="179" font-size="9" fill="#00ff88" font-family="monospace" font-weight="bold" text-anchor="middle">✓ INSTALLED</text>
  <rect x="416" y="200" width="80" height="20" rx="4" fill="rgba(0,207,255,.1)" stroke="#00cfff" stroke-width="1"/>
  <text x="456" y="214" font-size="9" fill="#00cfff" font-family="monospace" text-anchor="middle">▶ START</text>
  <!-- Card 3: Nmap INSTALLED -->
  <rect x="804" y="100" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="812" y="110" width="32" height="32" rx="6" fill="rgba(0,207,255,.15)"/>
  <text x="828" y="131" font-size="16" text-anchor="middle">🔍</text>
  <text x="854" y="123" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Nmap</text>
  <text x="854" y="137" font-size="9" fill="#445566" font-family="monospace">RECON</text>
  <text x="812" y="158" font-size="10" fill="#5a7a9a" font-family="monospace">Network scanner &amp; port mapper</text>
  <rect x="812" y="168" width="80" height="16" rx="8" fill="rgba(0,255,136,.12)"/>
  <text x="852" y="179" font-size="9" fill="#00ff88" font-family="monospace" font-weight="bold" text-anchor="middle">✓ INSTALLED</text>
  <rect x="812" y="200" width="80" height="20" rx="4" fill="rgba(0,207,255,.1)" stroke="#00cfff" stroke-width="1"/>
  <text x="852" y="214" font-size="9" fill="#00cfff" font-family="monospace" text-anchor="middle">▶ START</text>
  <!-- Card 4: Metasploit INSTALLING -->
  <rect x="12" y="242" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="20" y="252" width="32" height="32" rx="6" fill="rgba(255,68,102,.15)"/>
  <text x="36" y="273" font-size="16" text-anchor="middle">💣</text>
  <text x="62" y="265" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Metasploit</text>
  <text x="62" y="279" font-size="9" fill="#445566" font-family="monospace">EXPLOIT</text>
  <text x="20" y="300" font-size="10" fill="#5a7a9a" font-family="monospace">Full exploitation framework · 2000+ modules</text>
  <rect x="20" y="310" width="80" height="16" rx="8" fill="rgba(255,170,0,.12)"/>
  <text x="60" y="321" font-size="9" fill="#ffaa00" font-family="monospace" font-weight="bold" text-anchor="middle">↓ INSTALLING</text>
  <rect x="20" y="332" width="376" height="4" rx="2" fill="#1a2840"/>
  <rect x="20" y="332" width="240" height="4" rx="2" fill="url(#progGrad)"/>
  <text x="250" y="344" font-size="9" fill="#445566" font-family="monospace">64%</text>
  <!-- Card 5: SQLMap PENDING -->
  <rect x="408" y="242" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="416" y="252" width="32" height="32" rx="6" fill="rgba(255,68,102,.15)"/>
  <text x="432" y="273" font-size="16" text-anchor="middle">🗄️</text>
  <text x="458" y="265" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">SQLMap</text>
  <text x="458" y="279" font-size="9" fill="#445566" font-family="monospace">EXPLOIT</text>
  <text x="416" y="300" font-size="10" fill="#5a7a9a" font-family="monospace">Automated SQL injection detection</text>
  <rect x="416" y="310" width="60" height="16" rx="8" fill="rgba(68,85,102,.2)"/>
  <text x="446" y="321" font-size="9" fill="#445566" font-family="monospace" text-anchor="middle">○ PENDING</text>
  <rect x="416" y="342" width="80" height="20" rx="4" fill="rgba(0,207,255,.1)" stroke="#00cfff" stroke-width="1"/>
  <text x="456" y="356" font-size="9" fill="#00cfff" font-family="monospace" text-anchor="middle">⬇ INSTALL</text>
  <!-- Card 6: Wireshark RUNNING -->
  <rect x="804" y="242" width="384" height="130" rx="6" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <rect x="812" y="252" width="32" height="32" rx="6" fill="rgba(187,136,255,.15)"/>
  <text x="828" y="273" font-size="16" text-anchor="middle">📡</text>
  <text x="854" y="265" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Wireshark</text>
  <text x="854" y="279" font-size="9" fill="#445566" font-family="monospace">MONITOR</text>
  <text x="812" y="300" font-size="10" fill="#5a7a9a" font-family="monospace">Live packet capture &amp; protocol analysis</text>
  <rect x="812" y="310" width="68" height="16" rx="8" fill="rgba(0,207,255,.12)"/>
  <text x="846" y="321" font-size="9" fill="#00cfff" font-family="monospace" font-weight="bold" text-anchor="middle">● RUNNING</text>
  <rect x="812" y="342" width="80" height="20" rx="4" fill="rgba(255,68,102,.1)" stroke="#ff4466" stroke-width="1"/>
  <text x="852" y="356" font-size="9" fill="#ff4466" font-family="monospace" text-anchor="middle">■ STOP</text>
  <!-- Wireshark live panel -->
  <rect x="12" y="384" width="1176" height="140" rx="6" fill="#090d18" stroke="#1a2840" stroke-width="1"/>
  <rect x="12" y="384" width="1176" height="30" rx="6" fill="#0a0e1a"/>
  <circle cx="30" cy="399" r="5" fill="#ff4466">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite"/>
  </circle>
  <text x="44" y="403" font-size="11" fill="#00cfff" font-family="monospace" font-weight="bold">📡 WIRESHARK LIVE CAPTURE</text>
  <text x="900" y="403" font-size="10" fill="#445566" font-family="monospace">Interface: eth0 · Packets: 2,841 · Rate: ~12/s</text>
  <!-- Packet rows -->
  <text x="20" y="428" font-size="10" fill="#445566" font-family="monospace">12:14:03.221</text>
  <text x="140" y="428" font-size="10" fill="#4fc3f7" font-family="monospace">192.168.1.5</text>
  <text x="280" y="428" font-size="10" fill="#ffd740" font-family="monospace">8.8.8.8</text>
  <text x="400" y="428" font-size="10" fill="#ff9100" font-family="monospace">DNS</text>
  <text x="460" y="428" font-size="10" fill="#c8d8e8" font-family="monospace">Standard query A api.github.com</text>
  <text x="20" y="444" font-size="10" fill="#445566" font-family="monospace">12:14:03.448</text>
  <text x="140" y="444" font-size="10" fill="#ffd740" font-family="monospace">8.8.8.8</text>
  <text x="280" y="444" font-size="10" fill="#4fc3f7" font-family="monospace">192.168.1.5</text>
  <text x="400" y="444" font-size="10" fill="#ff9100" font-family="monospace">DNS</text>
  <text x="460" y="444" font-size="10" fill="#c8d8e8" font-family="monospace">Standard query response A 140.82.114.4</text>
  <text x="20" y="460" font-size="10" fill="#445566" font-family="monospace">12:14:03.451</text>
  <text x="140" y="460" font-size="10" fill="#4fc3f7" font-family="monospace">192.168.1.5</text>
  <text x="280" y="460" font-size="10" fill="#ffd740" font-family="monospace">140.82.114.4</text>
  <text x="400" y="460" font-size="10" fill="#ff9100" font-family="monospace">TCP</text>
  <text x="460" y="460" font-size="10" fill="#c8d8e8" font-family="monospace">443 → SYN [SYN] Seq=0 Win=64240 Len=0</text>
  <text x="20" y="476" font-size="10" fill="#445566" font-family="monospace">12:14:03.552</text>
  <text x="140" y="476" font-size="10" fill="#ffd740" font-family="monospace">140.82.114.4</text>
  <text x="280" y="476" font-size="10" fill="#4fc3f7" font-family="monospace">192.168.1.5</text>
  <text x="400" y="476" font-size="10" fill="#ff9100" font-family="monospace">TLS</text>
  <text x="460" y="476" font-size="10" fill="#c8d8e8" font-family="monospace">TLSv1.3 Client Hello + Server Hello</text>
  <text x="20" y="492" font-size="10" fill="#ff4466" font-family="monospace">12:14:03.890</text>
  <text x="140" y="492" font-size="10" fill="#4fc3f7" font-family="monospace">192.168.1.5</text>
  <text x="280" y="492" font-size="10" fill="#ffd740" font-family="monospace">224.0.0.251</text>
  <text x="400" y="492" font-size="10" fill="#ff4466" font-family="monospace">⚠ ARP</text>
  <text x="460" y="492" font-size="10" fill="#ff4466" font-family="monospace">Who has 192.168.1.1? Tell 192.168.1.5</text>
  <!-- System log -->
  <rect x="12" y="536" width="1176" height="130" rx="6" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="12" y="536" width="1176" height="24" rx="6" fill="#080c18"/>
  <text x="20" y="552" font-size="10" fill="#00ff88" font-family="monospace" letter-spacing="2">SYSTEM LOG</text>
  <text x="20" y="574" font-size="10" fill="#00ff88" font-family="monospace">[12:14:01] ✓ Hermes Agent started — loading 754 MITRE skills...</text>
  <text x="20" y="589" font-size="10" fill="#00cfff" font-family="monospace">[12:14:02] ℹ Wireshark attached to eth0 — capturing packets</text>
  <text x="20" y="604" font-size="10" fill="#00ff88" font-family="monospace">[12:14:03] ✓ Nmap v7.94 ready</text>
  <text x="20" y="619" font-size="10" fill="#ffaa00" font-family="monospace">[12:14:04] ↓ Installing Metasploit... 64%</text>
  <text x="20" y="634" font-size="10" fill="#445566" font-family="monospace">[12:14:05] ℹ Dashboard loaded 15 tools · 3 active · 1 running</text>
  <text x="20" y="649" font-size="10" fill="#00cfff" font-family="monospace">[12:14:06] ℹ ARP packet detected — possible network scan</text>
</svg>""",

    "report-panel.svg": """<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
  <rect width="1200" height="600" fill="#080b14"/>
  <!-- Report panel header -->
  <rect width="1200" height="60" fill="#090d18" stroke="#7c4dff" stroke-width="2"/>
  <text x="24" y="28" font-size="15" fill="#b39ddb" font-family="monospace" font-weight="bold" letter-spacing="2">📋 PENTEST REPORT GENERATOR</text>
  <text x="24" y="46" font-size="10" fill="#445566" font-family="monospace">Fill engagement details and findings — download a professional HTML report</text>
  <rect x="1050" y="14" width="140" height="32" rx="6" fill="url(#rptGrad)"/>
  <defs>
    <linearGradient id="rptGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#7c4dff"/>
      <stop offset="100%" style="stop-color:#b39ddb"/>
    </linearGradient>
  </defs>
  <text x="1120" y="34" font-size="11" fill="white" font-family="monospace" font-weight="bold" text-anchor="middle">⬇ DOWNLOAD REPORT</text>
  <!-- Engagement details box -->
  <rect x="12" y="72" width="580" height="180" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="24" y="92" font-size="10" fill="#b39ddb" font-family="monospace" letter-spacing="2">ENGAGEMENT DETAILS</text>
  <!-- Fields row 1 -->
  <text x="24" y="112" font-size="8" fill="#445566" font-family="monospace">TARGET / URL</text>
  <rect x="24" y="116" width="160" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="34" y="131" font-size="11" fill="#4fc3f7" font-family="monospace">192.168.1.0/24</text>
  <text x="200" y="112" font-size="8" fill="#445566" font-family="monospace">CLIENT NAME</text>
  <rect x="200" y="116" width="160" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="210" y="131" font-size="11" fill="#c8d8e8" font-family="monospace">Internal Test</text>
  <text x="376" y="112" font-size="8" fill="#445566" font-family="monospace">START DATE</text>
  <rect x="376" y="116" width="100" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="386" y="131" font-size="11" fill="#c8d8e8" font-family="monospace">2026-11-28</text>
  <text x="490" y="112" font-size="8" fill="#445566" font-family="monospace">END DATE</text>
  <rect x="490" y="116" width="88" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="500" y="131" font-size="11" fill="#c8d8e8" font-family="monospace">2026-11-28</text>
  <!-- Fields row 2 -->
  <text x="24" y="156" font-size="8" fill="#445566" font-family="monospace">SCOPE</text>
  <rect x="24" y="160" width="260" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="34" y="175" font-size="11" fill="#c8d8e8" font-family="monospace">192.168.1.0/24, localhost</text>
  <text x="300" y="156" font-size="8" fill="#445566" font-family="monospace">AUTHORIZATION</text>
  <rect x="300" y="160" width="278" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="310" y="175" font-size="11" fill="#c8d8e8" font-family="monospace">Written auth on file</text>
  <!-- Risk badge -->
  <rect x="24" y="200" width="120" height="40" rx="8" fill="rgba(255,82,82,.12)" stroke="#ff5252" stroke-width="1"/>
  <text x="84" y="218" font-size="9" fill="#ff5252" font-family="monospace" text-anchor="middle">RISK RATING</text>
  <text x="84" y="234" font-size="16" fill="#ff5252" font-family="monospace" font-weight="bold" text-anchor="middle">HIGH</text>
  <rect x="160" y="200" width="60" height="40" rx="8" fill="rgba(255,23,68,.1)" stroke="#ff1744" stroke-width="1"/>
  <text x="190" y="218" font-size="9" fill="#ff1744" font-family="monospace" text-anchor="middle">CRIT</text>
  <text x="190" y="234" font-size="20" fill="#ff1744" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <rect x="230" y="200" width="60" height="40" rx="8" fill="rgba(255,82,82,.1)"/>
  <text x="260" y="218" font-size="9" fill="#ff5252" font-family="monospace" text-anchor="middle">HIGH</text>
  <text x="260" y="234" font-size="20" fill="#ff5252" font-family="monospace" font-weight="bold" text-anchor="middle">3</text>
  <rect x="300" y="200" width="60" height="40" rx="8" fill="rgba(255,215,64,.08)"/>
  <text x="330" y="218" font-size="9" fill="#ffd740" font-family="monospace" text-anchor="middle">MED</text>
  <text x="330" y="234" font-size="20" fill="#ffd740" font-family="monospace" font-weight="bold" text-anchor="middle">2</text>
  <rect x="370" y="200" width="60" height="40" rx="8" fill="rgba(105,240,174,.08)"/>
  <text x="400" y="218" font-size="9" fill="#69f0ae" font-family="monospace" text-anchor="middle">LOW</text>
  <text x="400" y="234" font-size="20" fill="#69f0ae" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <!-- Findings list -->
  <rect x="606" y="72" width="582" height="180" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="618" y="92" font-size="10" fill="#b39ddb" font-family="monospace" letter-spacing="2">FINDINGS (7)</text>
  <!-- Finding rows -->
  <rect x="618" y="100" width="558" height="24" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="626" y="106" width="58" height="12" rx="6" fill="rgba(255,23,68,.15)"/>
  <text x="655" y="116" font-size="8" fill="#ff1744" font-family="monospace" font-weight="bold" text-anchor="middle">CRITICAL</text>
  <text x="694" y="116" font-size="10" fill="#c8d8e8" font-family="monospace">Remote Code Execution via SQLi — /api/login</text>
  <text x="1130" y="116" font-size="10" fill="#ff4466" font-family="monospace" text-anchor="middle">✕</text>

  <rect x="618" y="128" width="558" height="24" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="626" y="134" width="40" height="12" rx="6" fill="rgba(255,82,82,.15)"/>
  <text x="646" y="144" font-size="8" fill="#ff5252" font-family="monospace" font-weight="bold" text-anchor="middle">HIGH</text>
  <text x="694" y="144" font-size="10" fill="#c8d8e8" font-family="monospace">SSH Password Auth Enabled on Port 22</text>
  <text x="1130" y="144" font-size="10" fill="#ff4466" font-family="monospace" text-anchor="middle">✕</text>

  <rect x="618" y="156" width="558" height="24" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="626" y="162" width="40" height="12" rx="6" fill="rgba(255,82,82,.15)"/>
  <text x="646" y="172" font-size="8" fill="#ff5252" font-family="monospace" font-weight="bold" text-anchor="middle">HIGH</text>
  <text x="694" y="172" font-size="10" fill="#c8d8e8" font-family="monospace">Reflected XSS in Search Parameter</text>
  <text x="1130" y="172" font-size="10" fill="#ff4466" font-family="monospace" text-anchor="middle">✕</text>

  <rect x="618" y="184" width="558" height="24" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="626" y="190" width="50" height="12" rx="6" fill="rgba(255,215,64,.1)"/>
  <text x="651" y="200" font-size="8" fill="#ffd740" font-family="monospace" font-weight="bold" text-anchor="middle">MEDIUM</text>
  <text x="694" y="200" font-size="10" fill="#c8d8e8" font-family="monospace">Missing HSTS Header on HTTPS Endpoint</text>
  <text x="1130" y="200" font-size="10" fill="#ff4466" font-family="monospace" text-anchor="middle">✕</text>

  <rect x="618" y="212" width="558" height="24" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <rect x="626" y="218" width="34" height="12" rx="6" fill="rgba(105,240,174,.1)"/>
  <text x="643" y="228" font-size="8" fill="#69f0ae" font-family="monospace" font-weight="bold" text-anchor="middle">LOW</text>
  <text x="694" y="228" font-size="10" fill="#c8d8e8" font-family="monospace">Open Port 8080 — Dev Server Exposed</text>
  <text x="1130" y="228" font-size="10" fill="#ff4466" font-family="monospace" text-anchor="middle">✕</text>

  <!-- Add finding form -->
  <rect x="12" y="264" width="1176" height="200" rx="8" fill="#0d1525" stroke="#7c4dff40" stroke-width="1"/>
  <text x="24" y="284" font-size="10" fill="#b39ddb" font-family="monospace" letter-spacing="2">ADD FINDING</text>
  <!-- Form fields -->
  <text x="24" y="304" font-size="8" fill="#445566" font-family="monospace">TITLE (REQUIRED)</text>
  <rect x="24" y="308" width="300" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="34" y="323" font-size="11" fill="#5a7a9a" font-family="monospace">e.g. Open port 443 TLS mismatch</text>
  <text x="340" y="304" font-size="8" fill="#445566" font-family="monospace">SEVERITY</text>
  <rect x="340" y="308" width="100" height="22" rx="4" fill="#0a0f1e" stroke="#ff5252" stroke-width="1"/>
  <text x="390" y="323" font-size="11" fill="#ff5252" font-family="monospace" text-anchor="middle">HIGH ▾</text>
  <text x="456" y="304" font-size="8" fill="#445566" font-family="monospace">TOOL</text>
  <rect x="456" y="308" width="120" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="466" y="323" font-size="11" fill="#c8d8e8" font-family="monospace">Nmap</text>
  <text x="592" y="304" font-size="8" fill="#445566" font-family="monospace">CVSS</text>
  <rect x="592" y="308" width="80" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="602" y="323" font-size="11" fill="#c8d8e8" font-family="monospace">7.5</text>
  <text x="688" y="304" font-size="8" fill="#445566" font-family="monospace">CVE</text>
  <rect x="688" y="308" width="140" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="698" y="323" font-size="11" fill="#c8d8e8" font-family="monospace">CVE-2024-XXXX</text>
  <text x="844" y="304" font-size="8" fill="#445566" font-family="monospace">MITRE ATT&amp;CK</text>
  <rect x="844" y="308" width="200" height="22" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="854" y="323" font-size="11" fill="#c8d8e8" font-family="monospace">T1190 — Exploit Public App</text>
  <!-- Description -->
  <text x="24" y="348" font-size="8" fill="#445566" font-family="monospace">DESCRIPTION</text>
  <rect x="24" y="352" width="560" height="40" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="34" y="370" font-size="10" fill="#5a7a9a" font-family="monospace">Describe the vulnerability, impact and affected component...</text>
  <!-- Evidence -->
  <text x="600" y="348" font-size="8" fill="#445566" font-family="monospace">EVIDENCE / PROOF OF CONCEPT</text>
  <rect x="600" y="352" width="588" height="40" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="610" y="370" font-size="10" fill="#4fc3f7" font-family="monospace">$ nmap -sV -p 22 192.168.1.5</text>
  <text x="610" y="384" font-size="10" fill="#69f0ae" font-family="monospace">22/tcp open  ssh  OpenSSH 7.4 (protocol 2.0)</text>
  <!-- Recommendation -->
  <text x="24" y="406" font-size="8" fill="#445566" font-family="monospace">RECOMMENDATION</text>
  <rect x="24" y="410" width="560" height="30" rx="4" fill="#0a0f1e" stroke="#1a2840" stroke-width="1"/>
  <text x="34" y="430" font-size="10" fill="#5a7a9a" font-family="monospace">Actionable remediation steps...</text>
  <!-- Add button -->
  <rect x="24" y="450" width="120" height="28" rx="6" fill="rgba(124,77,255,.2)" stroke="#7c4dff" stroke-width="1"/>
  <text x="84" y="468" font-size="11" fill="#b39ddb" font-family="monospace" font-weight="bold" text-anchor="middle">+ ADD FINDING</text>
  <!-- Preview of downloaded report -->
  <rect x="660" y="450" width="528" height="28" rx="6" fill="rgba(0,255,136,.06)" stroke="#1a2840" stroke-width="1"/>
  <text x="680" y="468" font-size="10" fill="#445566" font-family="monospace">📄 Report will save as:  pentest-report-192.168.1.0-2026-11-28.html</text>
</svg>""",

    "report-output.svg": """<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700">
  <rect width="1200" height="700" fill="#080b14"/>
  <!-- Browser chrome -->
  <rect width="1200" height="40" fill="#1a1a2e"/>
  <circle cx="20" cy="20" r="6" fill="#ff5f57"/>
  <circle cx="40" cy="20" r="6" fill="#febc2e"/>
  <circle cx="60" cy="20" r="6" fill="#28c840"/>
  <rect x="80" y="10" width="900" height="20" rx="4" fill="#0d0d1a"/>
  <text x="530" y="24" font-size="10" fill="#445566" font-family="monospace" text-anchor="middle">pentest-report-192.168.1.0-2026-11-28.html</text>
  <!-- Cover page area -->
  <rect x="0" y="40" width="1200" height="300" fill="#080b14"/>
  <!-- radial gradient bg -->
  <defs>
    <radialGradient id="coverGrad" cx="50%" cy="30%" r="60%">
      <stop offset="0%" style="stop-color:#0d1a2e"/>
      <stop offset="100%" style="stop-color:#080b14"/>
    </radialGradient>
    <linearGradient id="critGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#ff1744"/>
      <stop offset="100%" style="stop-color:#ff5252"/>
    </linearGradient>
  </defs>
  <rect x="0" y="40" width="1200" height="300" fill="url(#coverGrad)"/>
  <text x="600" y="90" font-size="36" text-anchor="middle">⚡</text>
  <text x="600" y="130" font-size="28" fill="#4fc3f7" font-family="monospace" font-weight="bold" text-anchor="middle" letter-spacing="4">HERMES CYBER SUITE</text>
  <text x="600" y="158" font-size="16" fill="#c8d8e8" font-family="monospace" text-anchor="middle">Penetration Test Report</text>
  <!-- Risk box -->
  <rect x="470" y="172" width="260" height="70" rx="12" fill="rgba(255,82,82,.1)" stroke="rgba(255,82,82,.3)" stroke-width="2"/>
  <text x="600" y="196" font-size="10" fill="#ff5252" font-family="monospace" text-anchor="middle" letter-spacing="2">OVERALL RISK RATING</text>
  <text x="600" y="232" font-size="38" fill="#ff5252" font-family="monospace" font-weight="900" text-anchor="middle" letter-spacing="4">HIGH</text>
  <!-- Meta grid -->
  <rect x="200" y="256" width="180" height="52" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="290" y="274" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">TARGET</text>
  <text x="290" y="295" font-size="12" fill="#c8d8e8" font-family="monospace" text-anchor="middle">192.168.1.0/24</text>
  <rect x="390" y="256" width="180" height="52" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="480" y="274" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">TESTER</text>
  <text x="480" y="295" font-size="12" fill="#c8d8e8" font-family="monospace" text-anchor="middle">Hermes Agent</text>
  <rect x="580" y="256" width="180" height="52" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="670" y="274" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">REPORT DATE</text>
  <text x="670" y="295" font-size="12" fill="#c8d8e8" font-family="monospace" text-anchor="middle">2026-11-28</text>
  <rect x="770" y="256" width="180" height="52" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="860" y="274" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">CLIENT</text>
  <text x="860" y="295" font-size="12" fill="#c8d8e8" font-family="monospace" text-anchor="middle">Internal</text>
  <!-- Executive summary section -->
  <rect x="12" y="348" width="1176" height="1" fill="#1a2840"/>
  <text x="24" y="374" font-size="16" fill="#4fc3f7" font-family="monospace" font-weight="bold">01 — EXECUTIVE SUMMARY</text>
  <!-- Stat boxes -->
  <rect x="24" y="384" width="100" height="60" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="74" y="414" font-size="28" fill="#ff1744" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <text x="74" y="432" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">CRITICAL</text>
  <rect x="136" y="384" width="100" height="60" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="186" y="414" font-size="28" fill="#ff5252" font-family="monospace" font-weight="bold" text-anchor="middle">3</text>
  <text x="186" y="432" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">HIGH</text>
  <rect x="248" y="384" width="100" height="60" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="298" y="414" font-size="28" fill="#ffd740" font-family="monospace" font-weight="bold" text-anchor="middle">2</text>
  <text x="298" y="432" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">MEDIUM</text>
  <rect x="360" y="384" width="100" height="60" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="410" y="414" font-size="28" fill="#69f0ae" font-family="monospace" font-weight="bold" text-anchor="middle">1</text>
  <text x="410" y="432" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">LOW</text>
  <rect x="472" y="384" width="100" height="60" rx="8" fill="#0d1525" stroke="#1a2840" stroke-width="1"/>
  <text x="522" y="414" font-size="28" fill="#4fc3f7" font-family="monospace" font-weight="bold" text-anchor="middle">0</text>
  <text x="522" y="432" font-size="8" fill="#5a7a9a" font-family="monospace" text-anchor="middle">INFO</text>
  <!-- Finding card -->
  <rect x="24" y="460" width="1152" height="90" rx="8" fill="#090d18" stroke="#1a2840" stroke-width="1"/>
  <rect x="24" y="460" width="1152" height="36" rx="8" fill="#0d1525"/>
  <text x="36" y="482" font-size="11" fill="#5a7a9a" font-family="monospace">F-001</text>
  <text x="90" y="482" font-size="13" fill="#c8d8e8" font-family="monospace" font-weight="bold">Remote Code Execution via SQL Injection — /api/login endpoint</text>
  <rect x="1050" y="466" width="68" height="20" rx="10" fill="rgba(255,23,68,.12)" stroke="rgba(255,23,68,.3)" stroke-width="1"/>
  <text x="1084" y="480" font-size="9" fill="#ff1744" font-family="monospace" font-weight="bold" text-anchor="middle">CRITICAL</text>
  <text x="36" y="506" font-size="9" fill="#5a7a9a" font-family="monospace">Tool: SQLMap</text>
  <text x="140" y="506" font-size="9" fill="#5a7a9a" font-family="monospace">Target: 192.168.1.5:80</text>
  <text x="300" y="506" font-size="9" fill="#5a7a9a" font-family="monospace">CVSS: 9.8</text>
  <text x="380" y="506" font-size="9" fill="#5a7a9a" font-family="monospace">CVE: CVE-2024-1234</text>
  <text x="520" y="506" font-size="9" fill="#5a7a9a" font-family="monospace">MITRE: T1190 — Exploit Public-Facing Application</text>
  <text x="36" y="536" font-size="10" fill="#4fc3f7" font-family="monospace">Evidence: sqlmap -u "http://192.168.1.5/api/login" --dbs → returned database names</text>
  <!-- Footer -->
  <rect x="0" y="664" width="1200" height="36" fill="#090d18" stroke="#1a2840" stroke-width="1"/>
  <text x="600" y="686" font-size="10" fill="#445566" font-family="monospace" text-anchor="middle">⚡ Hermes Agent Cybersecurity Suite · github.com/hksit/hermes-cyber-suite · MIT License · Authorized use only</text>
</svg>"""
}

os.makedirs(".", exist_ok=True)
for fname, content in SCREENS.items():
    with open(fname, "w") as f:
        f.write(content)
    print(f"✓ {fname}")

print("All screenshots generated.")

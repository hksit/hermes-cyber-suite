// ReportGenerator.js — Hermes Cyber Suite
// Generates a professional pentest report as a downloadable HTML file

const ASD_E8_META = {
  patch_app:    { label:'Patch Applications',              icon:'🔄' },
  patch_os:     { label:'Patch Operating Systems',         icon:'🖥️' },
  mfa:          { label:'Multi-Factor Authentication',     icon:'🔐' },
  restrict_adm: { label:'Restrict Admin Privileges',       icon:'🛡️' },
  app_control:  { label:'Application Control',             icon:'⚙️' },
  macro:        { label:'Restrict Office Macros',          icon:'📄' },
  user_app_hard:{ label:'User Application Hardening',      icon:'🔒' },
  backups:      { label:'Regular Backups',                 icon:'💾' },
};

const E8_LEVEL_COLOR = {
  'N/A':    '#334455',
  'Level 0':'#ff4466',
  'Level 1':'#ff8800',
  'Level 2':'#ffd740',
  'Level 3':'#00ff88',
};

export function generateReport(findings, engagementDetails, e8Assessment) {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toUTCString();

  const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFO: 4 };
  const sorted = [...findings].sort((a, b) =>
    (severityOrder[a.severity] ?? 5) - (severityOrder[b.severity] ?? 5)
  );

  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 };
  sorted.forEach(f => { if (counts[f.severity] !== undefined) counts[f.severity]++; });

  const riskScore = counts.CRITICAL * 10 + counts.HIGH * 5 + counts.MEDIUM * 2 + counts.LOW * 1;
  const riskRating = riskScore >= 20 ? 'CRITICAL' : riskScore >= 10 ? 'HIGH' : riskScore >= 5 ? 'MEDIUM' : 'LOW';

  const severityColors = {
    CRITICAL: '#ff1744', HIGH: '#ff5252', MEDIUM: '#ffd740', LOW: '#69f0ae', INFO: '#4fc3f7'
  };
  const severityBg = {
    CRITICAL: 'rgba(255,23,68,.12)', HIGH: 'rgba(255,82,82,.12)',
    MEDIUM: 'rgba(255,215,64,.1)', LOW: 'rgba(105,240,174,.1)', INFO: 'rgba(79,195,247,.1)'
  };

  const findingCards = sorted.map((f, i) => `
    <div class="finding-card" id="finding-${i+1}">
      <div class="finding-header">
        <span class="finding-num">F-${String(i+1).padStart(3,'0')}</span>
        <span class="finding-title">${escHtml(f.title)}</span>
        <span class="sev-badge" style="background:${severityBg[f.severity]};color:${severityColors[f.severity]};border:1px solid ${severityColors[f.severity]}40">${f.severity}</span>
      </div>
      <div class="finding-body">
        <div class="finding-row"><span class="label">Tool</span><span>${escHtml(f.tool || 'Manual')}</span></div>
        <div class="finding-row"><span class="label">Target</span><span class="mono">${escHtml(f.target || engagementDetails.target)}</span></div>
        ${f.cvss ? `<div class="finding-row"><span class="label">CVSS</span><span class="mono">${escHtml(f.cvss)}</span></div>` : ''}
        ${f.cve ? `<div class="finding-row"><span class="label">CVE</span><span class="mono">${escHtml(f.cve)}</span></div>` : ''}
        ${f.cwe ? `<div class="finding-row"><span class="label">CWE</span><span class="mono">${escHtml(f.cwe)}</span></div>` : ''}
        ${f.mitre ? `<div class="finding-row"><span class="label">MITRE ATT&CK</span><span class="mono">${escHtml(f.mitre)}</span></div>` : ''}
        <div class="finding-section"><span class="label">Description</span><p>${escHtml(f.description)}</p></div>
        ${f.evidence ? `<div class="finding-section"><span class="label">Evidence</span><pre class="evidence">${escHtml(f.evidence)}</pre></div>` : ''}
        <div class="finding-section"><span class="label">Recommendation</span><p>${escHtml(f.recommendation)}</p></div>
        ${f.references ? `<div class="finding-section"><span class="label">References</span><p class="mono">${escHtml(f.references)}</p></div>` : ''}
      </div>
    </div>`).join('');

  const toc = sorted.map((f, i) => `
    <tr onclick="document.getElementById('finding-${i+1}').scrollIntoView({behavior:'smooth'})">
      <td class="mono">F-${String(i+1).padStart(3,'0')}</td>
      <td>${escHtml(f.title)}</td>
      <td><span class="sev-badge" style="background:${severityBg[f.severity]};color:${severityColors[f.severity]}">${f.severity}</span></td>
      <td>${escHtml(f.tool || 'Manual')}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pentest Report — ${escHtml(engagementDetails.target)} — ${dateStr}</title>
<style>
  :root{--bg:#080b14;--bg2:#090d18;--bg3:#0d1525;--border:#1a2840;--accent:#4fc3f7;--text:#c8d8f0;--muted:#5a7a9a}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--text);font-family:'Segoe UI',system-ui,sans-serif;line-height:1.6}
  .cover{min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:40px;border-bottom:1px solid var(--border);background:radial-gradient(ellipse at top,#0d1a2e 0%,var(--bg) 70%)}
  .cover-logo{font-size:48px;margin-bottom:16px}
  .cover h1{font-size:36px;color:var(--accent);letter-spacing:3px;text-transform:uppercase;margin-bottom:8px}
  .cover h2{font-size:20px;color:var(--text);margin-bottom:32px;font-weight:400}
  .cover-meta{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:600px;width:100%;margin-bottom:32px}
  .cover-meta-item{background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:14px}
  .cover-meta-item .lbl{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
  .cover-meta-item .val{font-size:14px;color:var(--text)}
  .risk-box{padding:20px 40px;border-radius:12px;margin-bottom:24px}
  .risk-label{font-size:11px;text-transform:uppercase;letter-spacing:2px;margin-bottom:8px}
  .risk-value{font-size:48px;font-weight:900;letter-spacing:4px}
  .toc-section{font-size:11px;color:var(--muted);letter-spacing:1px}
  main{max-width:960px;margin:0 auto;padding:48px 32px}
  section{margin-bottom:56px}
  h2{font-size:22px;color:var(--accent);border-bottom:1px solid var(--border);padding-bottom:12px;margin-bottom:20px;letter-spacing:1px;text-transform:uppercase}
  h3{font-size:16px;color:var(--text);margin:20px 0 10px}
  p{margin-bottom:10px;color:var(--text)}
  .stat-row{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:20px 0}
  .stat-box{background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:16px;text-align:center}
  .stat-num{font-size:32px;font-weight:800;margin-bottom:4px}
  .stat-lbl{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:1px}
  table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px}
  th{background:var(--bg3);color:var(--accent);padding:10px 14px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid var(--border)}
  td{padding:10px 14px;border-bottom:1px solid rgba(26,40,64,.5);vertical-align:top;cursor:pointer}
  tr:hover td{background:rgba(79,195,247,.04)}
  .sev-badge{padding:3px 10px;border-radius:12px;font-size:10px;font-weight:700;letter-spacing:.5px;white-space:nowrap}
  .finding-card{background:var(--bg2);border:1px solid var(--border);border-radius:10px;margin-bottom:20px;overflow:hidden}
  .finding-header{display:flex;align-items:center;gap:12px;padding:14px 18px;background:var(--bg3);border-bottom:1px solid var(--border)}
  .finding-num{font-family:monospace;font-size:12px;color:var(--muted);min-width:50px}
  .finding-title{flex:1;font-size:14px;font-weight:600}
  .finding-body{padding:16px 18px;display:flex;flex-direction:column;gap:10px}
  .finding-row{display:flex;gap:16px;align-items:baseline}
  .finding-section{display:flex;flex-direction:column;gap:6px}
  .label{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:1px;min-width:120px;flex-shrink:0;padding-top:1px}
  .mono{font-family:monospace;font-size:12px;color:#a8d8f0}
  pre.evidence{background:#0a0f1e;border:1px solid var(--border);border-radius:6px;padding:12px;font-size:11px;font-family:monospace;color:#a8d8f0;overflow-x:auto;white-space:pre-wrap;word-break:break-all}
  .methodology-step{display:flex;gap:16px;margin-bottom:16px}
  .step-num{flex-shrink:0;width:28px;height:28px;border-radius:50%;background:rgba(79,195,247,.15);border:1px solid var(--accent);color:var(--accent);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .alert{border-radius:8px;padding:14px 18px;margin:16px 0;border-left:4px solid}
  .alert-warn{background:rgba(255,215,64,.08);border-color:#ffd740}
  footer{text-align:center;padding:32px;border-top:1px solid var(--border);color:var(--muted);font-size:12px}
  @media print{body{background:#fff;color:#000}.cover{background:#fff;color:#000}.cover h1{color:#1565c0}.finding-card{break-inside:avoid;border:1px solid #ccc}.evidence{background:#f5f5f5;color:#000}}
  @media(max-width:600px){.stat-row{grid-template-columns:repeat(3,1fr)}.cover-meta{grid-template-columns:1fr}}
</style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
  <div class="cover-logo">⚡</div>
  <h1>Hermes Cyber Suite</h1>
  <h2>Penetration Test Report</h2>

  <div class="risk-box" style="background:${severityBg[riskRating]};border:2px solid ${severityColors[riskRating]}40">
    <div class="risk-label" style="color:${severityColors[riskRating]}">Overall Risk Rating</div>
    <div class="risk-value" style="color:${severityColors[riskRating]}">${riskRating}</div>
  </div>

  <div class="cover-meta">
    <div class="cover-meta-item"><div class="lbl">Target</div><div class="val">${escHtml(engagementDetails.target)}</div></div>
    <div class="cover-meta-item"><div class="lbl">Client</div><div class="val">${escHtml(engagementDetails.client || 'Internal')}</div></div>
    <div class="cover-meta-item"><div class="lbl">Tester</div><div class="val">Hermes Agent + Operator</div></div>
    <div class="cover-meta-item"><div class="lbl">Report Date</div><div class="val">${dateStr}</div></div>
    <div class="cover-meta-item"><div class="lbl">Engagement Start</div><div class="val">${escHtml(engagementDetails.startDate || dateStr)}</div></div>
    <div class="cover-meta-item"><div class="lbl">Engagement End</div><div class="val">${escHtml(engagementDetails.endDate || dateStr)}</div></div>
  </div>

  <div class="toc-section">Engagement ID: ${escHtml(engagementDetails.id || 'HCS-' + dateStr)} · Generated: ${timeStr}</div>
</div>

<main>

  <!-- EXECUTIVE SUMMARY -->
  <section id="exec-summary">
    <h2>01 — Executive Summary</h2>
    <p>Hermes Agent performed an authorized penetration test against <strong>${escHtml(engagementDetails.target)}</strong> from ${escHtml(engagementDetails.startDate || dateStr)} to ${escHtml(engagementDetails.endDate || dateStr)}. The assessment followed OWASP and PTES methodology, using the Hermes Cyber Suite toolset with 754 MITRE ATT&amp;CK skills across 26 security domains.</p>

    <div class="stat-row">
      <div class="stat-box"><div class="stat-num" style="color:#ff1744">${counts.CRITICAL}</div><div class="stat-lbl">Critical</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#ff5252">${counts.HIGH}</div><div class="stat-lbl">High</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#ffd740">${counts.MEDIUM}</div><div class="stat-lbl">Medium</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#69f0ae">${counts.LOW}</div><div class="stat-lbl">Low</div></div>
      <div class="stat-box"><div class="stat-num" style="color:#4fc3f7">${counts.INFO}</div><div class="stat-lbl">Info</div></div>
    </div>

    <p>${engagementDetails.summary || `The assessment identified ${sorted.length} finding(s) with an overall risk rating of ${riskRating}. Immediate remediation is recommended for all Critical and High severity findings.`}</p>

    <div class="alert alert-warn">
      <strong>⚠️ AUTHORIZED USE ONLY</strong><br>
      This report contains sensitive security findings. Distribution is restricted to authorized personnel only. Always test only on systems you own or have written authorization to test.
    </div>
  </section>

  <!-- SCOPE -->
  <section id="scope">
    <h2>02 — Scope &amp; Authorization</h2>
    <table>
      <tr><th>Item</th><th>Detail</th></tr>
      <tr><td>Target</td><td class="mono">${escHtml(engagementDetails.target)}</td></tr>
      <tr><td>Scope</td><td>${escHtml(engagementDetails.scope || engagementDetails.target)}</td></tr>
      <tr><td>Out of Scope</td><td>${escHtml(engagementDetails.outOfScope || 'Production databases, third-party services')}</td></tr>
      <tr><td>Authorization</td><td>${escHtml(engagementDetails.authorization || 'Written authorization on file')}</td></tr>
      <tr><td>Rules of Engagement</td><td>${escHtml(engagementDetails.roe || 'No destructive testing, no DoS, business hours only')}</td></tr>
    </table>
  </section>

  <!-- METHODOLOGY -->
  <section id="methodology">
    <h2>03 — Methodology</h2>
    <p>The assessment followed the PTES (Penetration Testing Execution Standard) framework augmented with OWASP Testing Guide v4.2 and MITRE ATT&amp;CK techniques.</p>
    <div class="methodology-step"><div class="step-num">1</div><div><strong>Reconnaissance</strong> — passive OSINT, subdomain enumeration, DNS analysis, technology fingerprinting via Subfinder, WhatWeb, Nmap</div></div>
    <div class="methodology-step"><div class="step-num">2</div><div><strong>Scanning</strong> — active port scanning, service detection, vulnerability scanning across identified attack surface</div></div>
    <div class="methodology-step"><div class="step-num">3</div><div><strong>Exploitation</strong> — proof-based exploitation of identified vulnerabilities using minimal witness payloads to confirm impact without causing damage</div></div>
    <div class="methodology-step"><div class="step-num">4</div><div><strong>Post-Exploitation</strong> — privilege escalation assessment, lateral movement paths, data exposure analysis</div></div>
    <div class="methodology-step"><div class="step-num">5</div><div><strong>Reporting</strong> — findings documented with CVSS scores, MITRE ATT&amp;CK mapping, evidence, and actionable remediation guidance</div></div>
  </section>

  <!-- FINDINGS TABLE -->
  <section id="findings-summary">
    <h2>04 — Findings Summary</h2>
    <table>
      <tr><th>ID</th><th>Title</th><th>Severity</th><th>Tool</th></tr>
      ${toc || '<tr><td colspan="4" style="color:var(--muted);text-align:center">No findings recorded</td></tr>'}
    </table>
  </section>

  <!-- DETAILED FINDINGS -->
  <section id="findings-detail">
    <h2>05 — Detailed Findings</h2>
    ${findingCards || '<p style="color:var(--muted)">No findings to display. Run a scan and add findings to generate a report.</p>'}
  </section>

  <!-- REMEDIATION SUMMARY -->
  <section id="remediation">
    <h2>06 — Remediation Priorities</h2>
    <table>
      <tr><th>Priority</th><th>Timeframe</th><th>Findings</th></tr>
      <tr><td style="color:#ff1744;font-weight:700">P1 — Critical</td><td>Immediately (24–48h)</td><td>${counts.CRITICAL} finding(s)</td></tr>
      <tr><td style="color:#ff5252;font-weight:700">P2 — High</td><td>Within 7 days</td><td>${counts.HIGH} finding(s)</td></tr>
      <tr><td style="color:#ffd740;font-weight:700">P3 — Medium</td><td>Within 30 days</td><td>${counts.MEDIUM} finding(s)</td></tr>
      <tr><td style="color:#69f0ae;font-weight:700">P4 — Low</td><td>Next release cycle</td><td>${counts.LOW} finding(s)</td></tr>
      <tr><td style="color:#4fc3f7">Info</td><td>As resources allow</td><td>${counts.INFO} finding(s)</td></tr>
    </table>
  </section>

  <!-- TOOLS USED -->
  <section id="tools">
    <h2>07 — Tools Used</h2>
    <table>
      <tr><th>Tool</th><th>Purpose</th><th>Version</th></tr>
      <tr><td>Hermes Agent</td><td>AI-guided orchestration, 754 MITRE ATT&amp;CK skills</td><td>Latest</td></tr>
      <tr><td>Nmap</td><td>Port scanning, service/OS detection</td><td>7.94+</td></tr>
      <tr><td>Wireshark / tshark</td><td>Packet capture, traffic analysis</td><td>4.x</td></tr>
      <tr><td>Metasploit Framework</td><td>Exploitation, post-exploitation</td><td>6.x</td></tr>
      <tr><td>SQLMap</td><td>SQL injection detection &amp; exploitation</td><td>1.7+</td></tr>
      <tr><td>Subfinder</td><td>Passive subdomain enumeration</td><td>2.x</td></tr>
      <tr><td>WhatWeb</td><td>Web technology fingerprinting</td><td>0.5+</td></tr>
      <tr><td>Hydra</td><td>Credential brute-forcing</td><td>9.x</td></tr>
      <tr><td>Burp Suite</td><td>Web application proxy &amp; scanner</td><td>2024+</td></tr>
      <tr><td>John the Ripper</td><td>Password hash cracking</td><td>1.9+</td></tr>
    </table>
  </section>

  <!-- LEGAL -->
  <section id="legal">
    <h2>08 — Legal &amp; Disclaimer</h2>
    <p>This penetration test was conducted under written authorization. All activities were performed within the agreed scope and rules of engagement. No destructive testing was performed.</p>
    <p>This report and its contents are confidential. Unauthorized disclosure is prohibited. The findings represent the security posture at the time of testing — vulnerabilities may emerge after this date.</p>
    <p><strong>Hermes Cyber Suite</strong> is MIT Licensed. Unauthorized penetration testing is illegal under the Australian Criminal Code Act 1995, US CFAA, UK Computer Misuse Act 1990, and equivalent laws worldwide.</p>
  </section>

  <!-- ASD ESSENTIAL EIGHT -->
  ${e8Assessment ? `
  <section>
    <h2>05 — ASD Essential Eight Maturity Assessment</h2>
    <p>The Australian Signals Directorate (ASD) Essential Eight is a prioritised set of mitigation strategies to protect against cyber attacks. Maturity levels range from Level 0 (not implemented) to Level 3 (fully implemented and independently verified). Reference: <a href="https://www.asd.gov.au/essential-eight" style="color:#7c4dff">asd.gov.au/essential-eight</a></p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px;margin-top:20px">
    ${Object.entries(ASD_E8_META).map(([id, meta]) => {
      const item = e8Assessment[id] || { level:'N/A', notes:'' };
      const col = E8_LEVEL_COLOR[item.level] || '#334455';
      return `<div style="background:#07090f;border:1px solid #1a2840;border-left:4px solid ${col};border-radius:8px;padding:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div style="font-size:13px;color:#c8d8e8;font-weight:700">${meta.icon} ${escHtml(meta.label)}</div>
          <span style="background:${col}22;color:${col};border:1px solid ${col}44;padding:3px 10px;border-radius:4px;font-size:11px;font-family:monospace;font-weight:700">${escHtml(item.level)}</span>
        </div>
        ${item.notes ? `<div style="font-size:11px;color:#445566;line-height:1.6">${escHtml(item.notes)}</div>` : ''}
      </div>`;
    }).join('')}
    </div>
    <div style="margin-top:20px;padding:16px;background:#07090f;border:1px solid #1a2840;border-radius:8px">
      <div style="font-size:11px;color:#b39ddb;font-weight:700;margin-bottom:12px;letter-spacing:2px">MATURITY SUMMARY</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        ${['N/A','Level 0','Level 1','Level 2','Level 3'].map(lvl => {
          const count = Object.values(e8Assessment).filter(v => v.level === lvl).length;
          const col = E8_LEVEL_COLOR[lvl];
          return `<div style="text-align:center;min-width:70px"><div style="font-size:22px;font-weight:700;color:${col}">${count}</div><div style="font-size:9px;color:#445566;letter-spacing:1px">${escHtml(lvl)}</div></div>`;
        }).join('')}
      </div>
    </div>
  </section>` : ''}

</main>

<footer>
  ⚡ Hermes Agent Cybersecurity Suite · Report generated ${timeStr}<br>
  github.com/hksit/hermes-cyber-suite · MIT License · Authorized use only
</footer>

</body>
</html>`;

  return html;
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadReport(findings, engagementDetails, e8Assessment) {
  const html = generateReport(findings, engagementDetails, e8Assessment);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `pentest-report-${engagementDetails.target.replace(/[^a-z0-9]/gi, '-')}-${dateStr}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * SandboxManager.js
 * Docker-based isolated scan sandbox with built-in Setup Wizard.
 * When the API is offline, the right panel becomes a step-by-step
 * fix guide with one-click copy buttons and auto-retry — no terminal needed
 * once setup is done (systemd auto-start).
 */

import React, { useState, useEffect, useRef } from 'react';

const SANDBOX_API = 'http://127.0.0.1:7788';
const BG = '#080b14', BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';
const GREEN = '#00ff88', CYAN = '#00cfff', ORANGE = '#ffaa00', RED = '#ff4466';

const QUICK_SCANS = [
  { label: '🔍 Nmap Quick Scan',   cmd: t => `nmap -sV -F ${t}`,             desc: 'Fast port + version scan',  tag: 'RECON' },
  { label: '🛡️  Nmap Vuln Scripts', cmd: t => `nmap -sV --script vuln ${t}`,  desc: 'Check for known CVEs',      tag: 'VULN'  },
  { label: '🌐 Subfinder',         cmd: t => `subfinder -d ${t}`,            desc: 'Find subdomains',           tag: 'RECON' },
  { label: '🕵️  WhatWeb',          cmd: t => `whatweb ${t}`,                 desc: 'Identify web tech',         tag: 'WEB'   },
  { label: '🔥 Nikto Web Scan',    cmd: t => `nikto -h ${t}`,                desc: 'Web vulnerability scanner', tag: 'WEB'   },
  { label: '📡 DNS Recon',         cmd: t => `dnsrecon -d ${t}`,             desc: 'Full DNS enumeration',      tag: 'RECON' },
];

// ── Copy-to-clipboard helper ─────────────────────────────────
function CopyCmd({ text, label }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '5px 0' }}>
      <code style={{
        flex: 1, background: '#000', color: GREEN, fontFamily: 'monospace', fontSize: 11,
        padding: '6px 10px', borderRadius: 4, border: `1px solid #1a3020`,
        display: 'block', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
      }}>{text}</code>
      <button onClick={copy} style={{
        flexShrink: 0, background: copied ? '#003310' : '#001a0a',
        border: `1px solid ${copied ? GREEN : '#1a3020'}`,
        color: copied ? GREEN : '#445566', padding: '5px 10px', borderRadius: 4,
        cursor: 'pointer', fontSize: 10, fontFamily: 'monospace', whiteSpace: 'nowrap',
      }}>{copied ? '✓ Copied' : '📋 Copy'}</button>
      {label && <span style={{ fontSize: 9, color: '#445566', whiteSpace: 'nowrap' }}>{label}</span>}
    </div>
  );
}

// ── Setup Wizard (shown when API is offline) ─────────────────
function SetupWizard({ onRetry }) {
  const [step, setStep] = React.useState(0); // 0 = auto-detect, 1–4 = steps

  const PROJECT_DIR = '~/hermes-cyber-suite'; // adjust if needed

  const STEPS = [
    {
      icon: '1️⃣',
      title: 'Install Node.js (if not installed)',
      desc: 'The Hermes API needs Node.js to run. On Kali this is one command.',
      cmds: [
        { text: 'sudo apt update && sudo apt install -y nodejs npm', label: 'Kali / Debian / Ubuntu' },
        { text: 'node --version', label: 'check — should show v16+' },
      ],
      skip: 'Already have Node.js? Skip to next step →',
    },
    {
      icon: '2️⃣',
      title: 'Install Docker (if not installed)',
      desc: 'Docker runs the isolated Kali scan container. Required for Sandbox.',
      cmds: [
        { text: 'sudo apt install -y docker.io', label: 'Kali / Debian / Ubuntu' },
        { text: 'sudo systemctl enable --now docker', label: 'start + enable on boot' },
        { text: 'sudo usermod -aG docker $USER && newgrp docker', label: 'run docker without sudo' },
        { text: 'docker --version', label: 'check — should show version' },
      ],
      skip: 'Already have Docker? Skip to next step →',
    },
    {
      icon: '3️⃣',
      title: 'Start the Hermes APIs now',
      desc: 'Run this command in your terminal. Keep it open while using Hermes. After this, click "Check Again" below.',
      cmds: [
        { text: `cd ${PROJECT_DIR} && ./start-apis.sh`, label: 'starts both APIs — keep terminal open' },
      ],
      note: 'This starts:\n• Sandbox API on port 7788 (Docker scans)\n• Local Check API on port 7789 (E8 checks)',
      skip: null,
    },
    {
      icon: '4️⃣',
      title: 'Auto-start on boot (optional but recommended)',
      desc: 'Install as a systemd service so APIs start automatically when Kali boots — no manual step needed ever again.',
      cmds: [
        { text: `cd ${PROJECT_DIR} && sudo bash -c 'cat > /etc/systemd/system/hermes-api.service << EOF\n[Unit]\nDescription=Hermes Cyber Suite APIs\nAfter=network.target docker.service\n\n[Service]\nType=forking\nUser='$USER'\nWorkingDirectory='$(pwd)'\nExecStart='$(pwd)'/start-apis.sh\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\nEOF'`, label: 'create service file' },
        { text: 'sudo systemctl daemon-reload && sudo systemctl enable --now hermes-api', label: 'enable + start' },
        { text: 'sudo systemctl status hermes-api', label: 'verify it is running' },
      ],
      skip: 'Skip — I will start manually each time',
    },
  ];

  const cur = STEPS[step] || STEPS[0];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 24, background: BG2 }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 15, color: RED, fontWeight: 700, letterSpacing: 1, marginBottom: 6 }}>
          🔧 SETUP REQUIRED — APIs not running
        </div>
        <div style={{ fontSize: 11, color: '#778899', lineHeight: 1.7 }}>
          The Sandbox needs two background services running on <strong style={{ color: CYAN }}>this machine</strong>.
          Follow the steps below — once done, the sandbox works every time with no extra steps.
        </div>
      </div>

      {/* Step tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
        {STEPS.map((s, i) => (
          <button key={i} onClick={() => setStep(i)} style={{
            padding: '5px 12px', fontSize: 10, fontFamily: 'monospace', cursor: 'pointer',
            borderRadius: 4, border: `1px solid ${step === i ? CYAN : BORDER}`,
            background: step === i ? CYAN + '22' : 'transparent',
            color: step === i ? CYAN : '#445566',
          }}>{s.icon} Step {i + 1}</button>
        ))}
      </div>

      {/* Current step */}
      <div style={{ background: '#040c14', border: `1px solid ${CYAN}33`, borderRadius: 8, padding: 20, marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: CYAN, fontWeight: 700, marginBottom: 6 }}>
          {cur.icon} {cur.title}
        </div>
        <div style={{ fontSize: 11, color: '#778899', lineHeight: 1.7, marginBottom: 14 }}>
          {cur.desc}
        </div>

        {cur.cmds.map((c, i) => <CopyCmd key={i} text={c.text} label={c.label} />)}

        {cur.note && (
          <div style={{ marginTop: 12, background: '#000d1a', border: `1px solid ${CYAN}22`, borderRadius: 4, padding: '8px 12px', fontSize: 10, color: '#4fc3f7', fontFamily: 'monospace', lineHeight: 1.9, whiteSpace: 'pre-line' }}>
            ℹ {cur.note}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 20 }}>
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)} style={{
            background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566',
            padding: '7px 16px', borderRadius: 4, cursor: 'pointer', fontSize: 11,
          }}>← Back</button>
        )}
        {cur.skip && (
          <button onClick={() => setStep(s => Math.min(s + 1, STEPS.length - 1))} style={{
            background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566',
            padding: '7px 16px', borderRadius: 4, cursor: 'pointer', fontSize: 10,
          }}>{cur.skip}</button>
        )}
        {step < STEPS.length - 1 && (
          <button onClick={() => setStep(s => s + 1)} style={{
            background: '#001433', border: `1px solid ${CYAN}`, color: CYAN,
            padding: '7px 20px', borderRadius: 4, cursor: 'pointer', fontSize: 11, fontFamily: 'monospace',
          }}>Next Step →</button>
        )}
      </div>

      {/* Re-check button — always visible */}
      <div style={{ background: '#060f06', border: `2px solid ${GREEN}44`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
        <div style={{ fontSize: 11, color: '#445566', marginBottom: 10 }}>
          Ran <code style={{ color: GREEN, background: '#000', padding: '1px 6px', borderRadius: 3 }}>./start-apis.sh</code> in your terminal?
        </div>
        <button onClick={onRetry} style={{
          background: `linear-gradient(135deg,#003310,#005522)`,
          border: `2px solid ${GREEN}`, color: GREEN,
          padding: '10px 32px', borderRadius: 6, cursor: 'pointer',
          fontSize: 13, fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1,
        }}>
          ↻ CHECK AGAIN — APIs Running?
        </button>
        <div style={{ fontSize: 9, color: '#334455', marginTop: 8 }}>
          Auto-checks every 10 seconds. Click to check immediately.
        </div>
      </div>

      {/* Quick troubleshoot */}
      <div style={{ marginTop: 20 }}>
        <div style={{ fontSize: 10, color: '#445566', letterSpacing: 1, marginBottom: 8 }}>⚡ QUICK TROUBLESHOOT</div>
        {[
          { q: 'Permission denied on start-apis.sh', fix: 'chmod +x start-apis.sh' },
          { q: 'docker: command not found', fix: 'sudo apt install -y docker.io && sudo systemctl start docker' },
          { q: 'Cannot connect to Docker daemon', fix: 'sudo systemctl start docker' },
          { q: 'node: command not found', fix: 'sudo apt install -y nodejs npm' },
          { q: 'Port 7788 already in use', fix: 'pkill -f sandbox-api.js && ./start-apis.sh' },
        ].map(({ q, fix }, i) => (
          <div key={i} style={{ marginBottom: 8, background: '#040810', border: `1px solid ${BORDER}`, borderRadius: 4, padding: '8px 12px' }}>
            <div style={{ fontSize: 10, color: ORANGE, marginBottom: 4 }}>❓ {q}</div>
            <CopyCmd text={fix} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main SandboxManager ──────────────────────────────────────
export default function SandboxManager({ onClose }) {
  const [status, setStatus]     = useState(null);
  const [loading, setLoading]   = useState(true);
  const [starting, setStarting] = useState(false);
  const [target, setTarget]     = useState('localhost');
  const [output, setOutput]     = useState([]);
  const [running, setRunning]   = useState(false);
  const [customCmd, setCustomCmd] = useState('');
  const outputRef = useRef(null);

  const isOffline = !loading && status?.status === 'api_offline';

  // ── Poll status ──────────────────────────────────────────
  const checkStatus = async () => {
    try {
      const r = await fetch(`${SANDBOX_API}/status`, { signal: AbortSignal.timeout(3000) });
      const d = await r.json();
      setStatus(d);
    } catch {
      setStatus({ available: false, status: 'api_offline' });
    }
    setLoading(false);
  };

  useEffect(() => {
    checkStatus();
    const iv = setInterval(checkStatus, 10000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [output]);

  const addLine = (line) => setOutput(o => [...o, { text: line, ts: new Date().toLocaleTimeString() }]);

  // ── Start Docker container ───────────────────────────────
  const startSandbox = async () => {
    if (isOffline) return; // wizard handles this case
    setStarting(true);
    addLine('[*] Requesting sandbox container start...');
    addLine('[*] First run pulls Kali image — may take 2-3 minutes');
    try {
      await fetch(`${SANDBOX_API}/start`, { method: 'POST' });
      addLine('[*] Start request sent — waiting for container...');
      setTimeout(() => { checkStatus(); setStarting(false); }, 5000);
    } catch {
      addLine('[!] Lost connection to API — it may have stopped');
      addLine('[!] Re-run: ./start-apis.sh in your terminal');
      setStarting(false);
    }
  };

  // ── Run scan ─────────────────────────────────────────────
  const runScan = async (cmd) => {
    if (!status?.available) { addLine('[!] Start the sandbox container first'); return; }
    if (running) return;
    if (!cmd) return;
    setRunning(true);
    addLine(`[SANDBOX] $ ${cmd}`);
    addLine(`[SANDBOX] Running in isolated container — host PC protected 🛡️`);
    try {
      const res = await fetch(`${SANDBOX_API}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        decoder.decode(value).split('\n').filter(l => l.startsWith('data: ')).forEach(l => {
          try {
            const d = JSON.parse(l.slice(6));
            if (d.type === 'line') addLine(d.line);
            if (d.type === 'done') {
              addLine(`[SANDBOX] ✅ Done — exit code ${d.code}`);
              addLine(`[SANDBOX] Host PC unaffected — results isolated`);
            }
          } catch {}
        });
      }
    } catch (e) {
      addLine(`[!] Connection lost: ${e.message}`);
    }
    setRunning(false);
  };

  const statusColor = status?.available ? GREEN : isOffline ? RED : ORANGE;
  const statusLabel = loading ? 'CHECKING...'
    : status?.available ? 'RUNNING ✓'
    : isOffline ? 'API OFFLINE'
    : (status?.status || 'STOPPED').toUpperCase();

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: BG2, border: `2px solid ${isOffline ? RED+'44' : '#00cfff44'}`, borderRadius: 12, width: '100%', maxWidth: 940, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* ── Header ── */}
        <div style={{ background: BG3, borderBottom: `1px solid ${BORDER}`, padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 13, color: CYAN, fontWeight: 700, letterSpacing: 2 }}>🛡️ DOCKER SANDBOX — ISOLATED SCAN ENVIRONMENT</div>
            <div style={{ fontSize: 9, color: '#445566', marginTop: 2 }}>All tools run in a container — your host PC is NEVER affected</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor, boxShadow: `0 0 8px ${statusColor}` }} />
              <span style={{ fontSize: 10, color: statusColor, fontFamily: 'monospace', letterSpacing: 1 }}>{statusLabel}</span>
            </div>
            <button onClick={checkStatus} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 10 }}>↻</button>
            <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>✕</button>
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

          {/* Left — always visible controls */}
          <div style={{ width: 280, flexShrink: 0, borderRight: `1px solid ${BORDER}`, padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* How it works */}
            <div style={{ background: '#040810', border: '1px solid #00cfff22', borderRadius: 6, padding: 10 }}>
              <div style={{ fontSize: 9, color: '#00cfff88', letterSpacing: 2, marginBottom: 8 }}>HOW IT WORKS</div>
              {[
                ['🐳', 'Tools run inside Docker — a mini Kali Linux container'],
                ['🔒', 'Container is ISOLATED — cannot touch your files or system'],
                ['📁', 'Only scan results are shared back via /scans folder'],
                ['💀', 'Malware downloaded during scan is TRAPPED in the container'],
                ['🗑️', 'Stop container → everything inside destroyed, zero trace'],
              ].map(([icon, text], i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 13, flexShrink: 0 }}>{icon}</span>
                  <span style={{ fontSize: 10, color: '#778899', lineHeight: 1.5 }}>{text}</span>
                </div>
              ))}
            </div>

            {/* Sandbox controls — only useful when API is online */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 8 }}>SANDBOX CONTROL</div>
              <div style={{ display: 'flex', gap: 6, flexDirection: 'column' }}>
                <button
                  onClick={isOffline ? undefined : startSandbox}
                  disabled={starting || status?.available || isOffline}
                  title={isOffline ? 'Start the API first — see setup guide →' : ''}
                  style={{
                    background: status?.available ? '#001a0a' : isOffline ? '#1a0005' : 'linear-gradient(135deg,#003310,#005522)',
                    border: `1px solid ${status?.available ? GREEN+'44' : isOffline ? RED+'44' : GREEN}`,
                    color: status?.available ? GREEN+'66' : isOffline ? RED+'66' : GREEN,
                    padding: '8px', borderRadius: 6,
                    cursor: (status?.available || isOffline) ? 'not-allowed' : 'pointer',
                    fontSize: 11, fontFamily: 'monospace',
                  }}>
                  {starting ? '⏳ STARTING...' : status?.available ? '✅ SANDBOX RUNNING' : isOffline ? '⚠ START API FIRST →' : '▶ START SANDBOX'}
                </button>

                <button
                  onClick={() => !isOffline && fetch(`${SANDBOX_API}/stop`, { method: 'POST' }).then(checkStatus)}
                  disabled={isOffline}
                  style={{ background: 'transparent', border: `1px solid #ff446644`, color: isOffline ? '#331122' : RED, padding: '7px', borderRadius: 6, cursor: isOffline ? 'not-allowed' : 'pointer', fontSize: 11, fontFamily: 'monospace' }}>
                  ⏹ STOP SANDBOX
                </button>
              </div>
            </div>

            {/* Target input */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 6 }}>SCAN TARGET</div>
              <input value={target} onChange={e => setTarget(e.target.value)} placeholder="localhost / 192.168.1.1 / domain.com"
                style={{ width: '100%', boxSizing: 'border-box', background: BG, border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '7px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }} />
              <div style={{ fontSize: 8, color: '#334455', marginTop: 4 }}>⚠️ Only scan systems you own or have written permission to test</div>
            </div>

            {/* Quick scans */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 6 }}>QUICK SCANS</div>
              {QUICK_SCANS.map(s => (
                <button key={s.label} onClick={() => runScan(s.cmd(target))}
                  disabled={!status?.available || running}
                  style={{ width: '100%', marginBottom: 4, background: '#040810', border: `1px solid ${BORDER}`, color: status?.available ? '#c8d8e8' : '#334455', padding: '6px 10px', borderRadius: 4, cursor: status?.available ? 'pointer' : 'not-allowed', fontSize: 10, fontFamily: 'monospace', textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{s.label}</span>
                  <span style={{ fontSize: 8, color: '#334455' }}>{s.tag}</span>
                </button>
              ))}
            </div>

            {/* Custom command */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 6 }}>CUSTOM COMMAND</div>
              <input value={customCmd} onChange={e => setCustomCmd(e.target.value)}
                placeholder="nmap -sV -p 80,443 localhost"
                style={{ width: '100%', boxSizing: 'border-box', background: BG, border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '6px 10px', borderRadius: 4, fontSize: 10, fontFamily: 'monospace', marginBottom: 5 }}
                onKeyDown={e => { if (e.key === 'Enter' && customCmd) runScan(customCmd); }} />
              <button onClick={() => customCmd && runScan(customCmd)} disabled={!status?.available || running || !customCmd}
                style={{ width: '100%', background: '#001433', border: `1px solid ${CYAN}44`, color: CYAN, padding: '7px', borderRadius: 4, cursor: 'pointer', fontSize: 10, fontFamily: 'monospace' }}>
                ▶ RUN IN SANDBOX
              </button>
              <div style={{ fontSize: 8, color: '#334455', marginTop: 4 }}>Allowed: nmap, subfinder, whatweb, nikto, masscan, dnsrecon, amass, curl</div>
            </div>
          </div>

          {/* Right — WIZARD when offline, TERMINAL when online */}
          {isOffline
            ? <SetupWizard onRetry={checkStatus} />
            : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ padding: '8px 14px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {running && <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: CYAN, boxShadow: `0 0 6px ${CYAN}` }} />}
                    <span style={{ fontSize: 10, color: running ? CYAN : '#334455', fontFamily: 'monospace', letterSpacing: 1 }}>
                      {running ? 'RUNNING IN SANDBOX...' : 'SANDBOX TERMINAL'}
                    </span>
                  </div>
                  <button onClick={() => setOutput([])} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#334455', padding: '2px 8px', borderRadius: 3, cursor: 'pointer', fontSize: 10 }}>CLEAR</button>
                </div>

                <div ref={outputRef} style={{ flex: 1, overflowY: 'auto', padding: 14, fontFamily: 'monospace', fontSize: 11, lineHeight: 1.7 }}>
                  {output.length === 0 && (
                    <div style={{ color: '#334455', textAlign: 'center', paddingTop: 60 }}>
                      <div style={{ fontSize: 32, marginBottom: 12 }}>🐳</div>
                      <div style={{ color: '#445566', marginBottom: 6 }}>
                        {status?.available ? 'Sandbox container running — click a scan button' : 'Click ▶ START SANDBOX then choose a scan'}
                      </div>
                      <div style={{ fontSize: 9, color: '#223344' }}>All output appears here — your host PC is never touched</div>
                    </div>
                  )}
                  {output.map((line, i) => {
                    const col = line.text.startsWith('[+]') ? GREEN
                      : line.text.startsWith('[!]') ? '#ff5252'
                      : line.text.startsWith('[SANDBOX]') ? CYAN
                      : line.text.startsWith('[*]') ? '#ffd740'
                      : '#c8d8e8';
                    return (
                      <div key={i} style={{ color: col, display: 'flex', gap: 10 }}>
                        <span style={{ color: '#223344', fontSize: 9, flexShrink: 0 }}>{line.ts}</span>
                        <span style={{ wordBreak: 'break-all' }}>{line.text}</span>
                      </div>
                    );
                  })}
                </div>

                <div style={{ borderTop: `1px solid ${BORDER}`, padding: '6px 14px', background: BG3 }}>
                  <div style={{ fontSize: 9, color: '#223344', fontFamily: 'monospace' }}>
                    API: <span style={{ color: GREEN }}>http://127.0.0.1:7788</span> &nbsp;·&nbsp; Container: <span style={{ color: CYAN }}>hermes-sandbox</span>
                  </div>
                </div>
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
}

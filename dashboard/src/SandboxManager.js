/**
 * SandboxManager.js
 * UI panel for the Docker-based isolated scan sandbox
 * Students can run tools safely — nothing touches their main PC
 */

import React, { useState, useEffect, useRef } from 'react';

const SANDBOX_API = 'http://127.0.0.1:7788';
const BG = '#080b14', BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';

const QUICK_SCANS = [
  { label: '🔍 Nmap Quick Scan',    cmd: t => `nmap -sV -F ${t}`,              desc: 'Fast port + version scan',    tag: 'RECON'   },
  { label: '🛡️  Nmap Vuln Scripts',  cmd: t => `nmap -sV --script vuln ${t}`,   desc: 'Check for known CVEs',        tag: 'VULN'    },
  { label: '🌐 Subfinder',          cmd: t => `subfinder -d ${t}`,             desc: 'Find subdomains',             tag: 'RECON'   },
  { label: '🕵️  WhatWeb',           cmd: t => `whatweb ${t}`,                  desc: 'Identify web technologies',   tag: 'WEB'     },
  { label: '🔥 Nikto Web Scan',     cmd: t => `nikto -h ${t}`,                 desc: 'Web vulnerability scanner',   tag: 'WEB'     },
  { label: '📡 DNS Recon',          cmd: t => `dnsrecon -d ${t}`,              desc: 'Full DNS enumeration',        tag: 'RECON'   },
];

export default function SandboxManager({ onClose }) {
  const [status, setStatus]   = useState(null);  // null | {available, status}
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [target, setTarget]   = useState('localhost');
  const [output, setOutput]   = useState([]);
  const [running, setRunning] = useState(false);
  const [customCmd, setCustomCmd] = useState('');
  const outputRef = useRef(null);

  // ── Poll sandbox status ──────────────────────────────────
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
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [output]);

  // ── Start sandbox ────────────────────────────────────────
  const startSandbox = async () => {
    setStarting(true);
    addLine('[*] Starting sandbox container...');
    addLine('[*] This may take 1-2 minutes on first run (pulling Kali image)');
    try {
      await fetch(`${SANDBOX_API}/start`, { method: 'POST' });
      setTimeout(() => { checkStatus(); setStarting(false); }, 4000);
    } catch {
      addLine('[!] Sandbox API not running — start it with: node sandbox/sandbox-api.js');
      setStarting(false);
    }
  };

  const addLine = (line) => setOutput(o => [...o, { text: line, ts: new Date().toLocaleTimeString() }]);

  // ── Run command in sandbox ───────────────────────────────
  const runScan = async (cmd) => {
    if (!status?.available) { addLine('[!] Sandbox not running — start it first'); return; }
    if (running) return;
    if (!cmd) return;

    setRunning(true);
    addLine(`[SANDBOX] $ ${cmd}`);
    addLine(`[SANDBOX] Running in isolated container: hermes-sandbox`);
    addLine(`[SANDBOX] Your host PC is fully protected 🛡️`);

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
        const text = decoder.decode(value);
        text.split('\n').filter(l => l.startsWith('data: ')).forEach(l => {
          try {
            const d = JSON.parse(l.slice(6));
            if (d.type === 'line') addLine(d.line);
            if (d.type === 'done') {
              addLine(`[SANDBOX] ✅ Scan complete — exit code ${d.code}`);
              addLine(`[SANDBOX] Results isolated — host PC unaffected`);
            }
          } catch {}
        });
      }
    } catch (e) {
      addLine(`[!] Connection error: ${e.message}`);
      addLine('[!] Make sure sandbox API is running: node sandbox/sandbox-api.js');
    }

    setRunning(false);
  };

  const statusColor = status?.available ? '#00ff88' : status?.status === 'api_offline' ? '#ff4466' : '#ffd740';
  const statusLabel = loading ? 'CHECKING...' : status?.available ? 'RUNNING ✓' : status?.status === 'api_offline' ? 'API OFFLINE' : `${(status?.status||'STOPPED').toUpperCase()}`;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: BG2, border: '2px solid #00cfff44', borderRadius: 12, width: '100%', maxWidth: 860, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ background: BG3, borderBottom: `1px solid ${BORDER}`, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, color: '#00cfff', fontWeight: 700, letterSpacing: 2 }}>🛡️ DOCKER SANDBOX — ISOLATED SCAN ENVIRONMENT</div>
            <div style={{ fontSize: 9, color: '#445566', marginTop: 2 }}>All tools run in a container — your Windows/Mac host PC is NEVER affected</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap:6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor, boxShadow: `0 0 8px ${statusColor}` }} />
              <span style={{ fontSize: 10, color: statusColor, fontFamily: 'monospace', letterSpacing: 1 }}>{statusLabel}</span>
            </div>
            <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>✕</button>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left — controls */}
          <div style={{ width: 300, flexShrink: 0, borderRight: `1px solid ${BORDER}`, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* How it works */}
            <div style={{ background: '#040810', border: '1px solid #00cfff22', borderRadius: 6, padding: 12 }}>
              <div style={{ fontSize: 10, color: '#00cfff88', letterSpacing: 2, marginBottom: 8 }}>HOW IT WORKS</div>
              {[
                { icon: '🐳', text: 'Tools run inside Docker — a mini Kali Linux container' },
                { icon: '🔒', text: 'Container is ISOLATED — cannot access your files or system' },
                { icon: '📁', text: 'Only scan results are shared back to Hermes (via /scans folder)' },
                { icon: '💀', text: 'Even if malware is downloaded during scan — it is TRAPPED in the container' },
                { icon: '🗑️', text: 'Stop container to destroy everything inside — zero trace' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 7, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 14, flexShrink: 0 }}>{item.icon}</span>
                  <span style={{ fontSize: 10, color: '#778899', lineHeight: 1.5 }}>{item.text}</span>
                </div>
              ))}
            </div>

            {/* Sandbox controls */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 8 }}>SANDBOX CONTROL</div>
              <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                <button onClick={startSandbox} disabled={starting || status?.available} style={{
                  background: status?.available ? '#001a0a' : 'linear-gradient(135deg,#003310,#005522)',
                  border: `1px solid ${status?.available ? '#00ff8844' : '#00ff88'}`,
                  color: status?.available ? '#00ff8866' : '#00ff88',
                  padding: '8px', borderRadius: 6, cursor: status?.available ? 'default' : 'pointer', fontSize: 11, fontFamily: 'monospace',
                }}>
                  {starting ? '⏳ STARTING...' : status?.available ? '✅ SANDBOX RUNNING' : '▶ START SANDBOX'}
                </button>

                <button onClick={() => fetch(`${SANDBOX_API}/stop`, { method: 'POST' }).then(checkStatus)} style={{
                  background: 'transparent', border: '1px solid #ff446644', color: '#ff4466',
                  padding: '8px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontFamily: 'monospace',
                }}>⏹ STOP SANDBOX</button>

                <button onClick={checkStatus} style={{
                  background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566',
                  padding: '6px', borderRadius: 6, cursor: 'pointer', fontSize: 10, fontFamily: 'monospace',
                }}>↻ REFRESH STATUS</button>
              </div>
            </div>

            {/* Target input */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 6 }}>SCAN TARGET</div>
              <input value={target} onChange={e => setTarget(e.target.value)} placeholder="localhost / 192.168.1.1 / domain.com"
                style={{ width: '100%', background: BG, border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '7px 10px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace' }} />
              <div style={{ fontSize: 8, color: '#334455', marginTop: 4 }}>⚠️ Only scan systems you own or have written permission to test</div>
            </div>

            {/* Quick scan buttons */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 8 }}>QUICK SCANS</div>
              {QUICK_SCANS.map(s => (
                <button key={s.label} onClick={() => runScan(s.cmd(target))} disabled={!status?.available || running}
                  style={{ width: '100%', marginBottom: 5, background: '#040810', border: `1px solid ${BORDER}`, color: status?.available ? '#c8d8e8' : '#334455', padding: '7px 10px', borderRadius: 4, cursor: status?.available ? 'pointer' : 'not-allowed', fontSize: 10, fontFamily: 'monospace', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  onMouseEnter={e => { if (status?.available) e.currentTarget.style.borderColor = '#00cfff44'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; }}>
                  <span>{s.label}</span>
                  <span style={{ fontSize: 8, color: '#334455' }}>{s.tag}</span>
                </button>
              ))}
            </div>

            {/* Custom command */}
            <div>
              <div style={{ fontSize: 9, color: '#445566', letterSpacing: 2, marginBottom: 6 }}>CUSTOM COMMAND</div>
              <input value={customCmd} onChange={e => setCustomCmd(e.target.value)} placeholder="nmap -sV -p 80,443 localhost"
                style={{ width: '100%', background: BG, border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '7px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace', marginBottom: 6 }}
                onKeyDown={e => { if (e.key === 'Enter' && customCmd) runScan(customCmd); }} />
              <button onClick={() => customCmd && runScan(customCmd)} disabled={!status?.available || running || !customCmd}
                style={{ width: '100%', background: '#001433', border: '1px solid #00cfff44', color: '#00cfff', padding: '7px', borderRadius: 4, cursor: 'pointer', fontSize: 11, fontFamily: 'monospace' }}>
                ▶ RUN IN SANDBOX
              </button>
              <div style={{ fontSize: 8, color: '#334455', marginTop: 4 }}>Allowed: nmap, subfinder, whatweb, nikto, masscan, dnsrecon, amass, curl</div>
            </div>
          </div>

          {/* Right — terminal output */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {running && <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: '#00cfff', boxShadow: '0 0 6px #00cfff', animation: 'pulse 1s infinite' }} />}
                <span style={{ fontSize: 10, color: running ? '#00cfff' : '#334455', fontFamily: 'monospace', letterSpacing: 1 }}>
                  {running ? 'RUNNING IN SANDBOX...' : 'SANDBOX TERMINAL'}
                </span>
              </div>
              <button onClick={() => setOutput([])} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#334455', padding: '2px 8px', borderRadius: 3, cursor: 'pointer', fontSize: 10 }}>CLEAR</button>
            </div>

            <div ref={outputRef} style={{ flex: 1, overflowY: 'auto', padding: 14, fontFamily: 'monospace', fontSize: 11, lineHeight: 1.7 }}>
              {output.length === 0 && (
                <div style={{ color: '#334455', textAlign: 'center', paddingTop: 40 }}>
                  <div style={{ fontSize: 24, marginBottom: 10 }}>🐳</div>
                  <div>Start the sandbox then click a scan button</div>
                  <div style={{ fontSize: 9, marginTop: 6, color: '#223344' }}>All output appears here — your PC stays safe</div>
                </div>
              )}
              {output.map((line, i) => {
                const col = line.text.startsWith('[+]') ? '#00ff88'
                  : line.text.startsWith('[!]') ? '#ff5252'
                  : line.text.startsWith('[SANDBOX]') ? '#00cfff'
                  : line.text.startsWith('[*]') ? '#ffd740'
                  : '#c8d8e8';
                return (
                  <div key={i} style={{ color: col, display: 'flex', gap: 10 }}>
                    <span style={{ color: '#223344', fontSize: 9, flexShrink: 0 }}>{line.ts}</span>
                    <span>{line.text}</span>
                  </div>
                );
              })}
            </div>

            {/* Setup instructions — prominent when offline */}
            {status?.status === 'api_offline' ? (
              <div style={{ borderTop: `2px solid #ff446666`, padding: '12px 16px', background: '#1a0005' }}>
                <div style={{ fontSize: 11, color: '#ff7788', fontFamily: 'monospace', fontWeight: 700, marginBottom: 6 }}>
                  ⚠ API OFFLINE — Node server not running on this machine
                </div>
                <div style={{ fontSize: 10, color: '#ff4466', fontFamily: 'monospace', marginBottom: 8 }}>
                  Open a terminal on your Kali machine and run ONE of these:
                </div>
                <div style={{ background: '#000', borderRadius: 4, padding: '8px 12px', fontSize: 10, fontFamily: 'monospace', color: '#00ff88', lineHeight: 2, marginBottom: 6 }}>
                  <div style={{ color: '#445566' }}># EASY — starts BOTH APIs at once (recommended)</div>
                  <div>./start-apis.sh</div>
                  <div style={{ color: '#445566', marginTop: 4 }}># OR start just the sandbox API</div>
                  <div>node sandbox/sandbox-api.js</div>
                </div>
                <div style={{ fontSize: 9, color: '#445566', fontFamily: 'monospace' }}>
                  Also requires Docker Desktop (Windows/Mac) or <span style={{ color: '#00cfff' }}>sudo apt install docker.io</span> (Linux)
                </div>
              </div>
            ) : (
              <div style={{ borderTop: `1px solid ${BORDER}`, padding: '8px 14px', background: BG3 }}>
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace' }}>
                  SETUP: Run <span style={{ color: '#00cfff' }}>./start-apis.sh</span> in a terminal on this machine to start both APIs
                  &nbsp;·&nbsp; Requires Docker Desktop (Windows/Mac) or Docker Engine (Linux)
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

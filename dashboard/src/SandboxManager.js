/**
 * SandboxManager.js — Smart self-healing sandbox panel
 *
 * Auto-detects problems (port down, sudo needed, Docker missing)
 * and shows one-click FIX buttons. No terminal needed.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';

function getApiBase() {
  try { const s = localStorage.getItem('hermes_api_host'); if (s) return s.replace(/\/$/, ''); } catch (e) {}
  return 'http://127.0.0.1';
}
const BASE        = getApiBase();
const SANDBOX_API = `${BASE}:7788`;
const CHECK_API   = `${BASE}:7789`;
const SETUP_API   = `${BASE}:7790`;

const BG = '#080b14', BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';
const GREEN = '#00ff88', CYAN = '#00cfff', ORANGE = '#ffaa00', RED = '#ff4466'; // PURPLE = '#bb88ff' — reserved

const lc = t => ({ head:CYAN, ok:GREEN, err:RED, warn:ORANGE, cmd:'#ffd740', dim:'#334455', out:'#c8d8e8', info:'#778899' }[t] || '#c8d8e8');

const QUICK_SCANS = [
  { label: '🔍 Nmap Quick Scan',   cmd: t => `nmap -sV -F -Pn ${t}`,            tag: 'RECON' },
  { label: '🛡️  Nmap Vuln Scripts', cmd: t => `nmap -sV --script vuln -Pn ${t}`, tag: 'VULN'  },
  { label: '🌐 Subfinder',         cmd: t => `subfinder -d ${t}`,           tag: 'RECON' },
  { label: '🕵️  WhatWeb',          cmd: t => `whatweb ${t}`,                tag: 'WEB'   },
  { label: '🔥 Nikto Web Scan',    cmd: t => `nikto -h ${t}`,               tag: 'WEB'   },
  { label: '📡 DNS Lookup',        cmd: t => `dig ${t} ANY +short`,         tag: 'DNS'   },
];

// ── Port health check ─────────────────────────────────────────────────────────
async function checkPort(url, timeout = 3000) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return r.ok || r.status < 500;
  } catch { return false; }
}

export default function SandboxManager({ onClose }) {

  // ── Diagnostic state ─────────────────────────────────────────────────────
  const [diag, setDiag] = useState({
    checking: true,
    sandbox: null,   // true/false
    checkApi: null,
    setupApi: null,
    docker: null,
    sandboxRunning: false,
    sandboxStatus: null,
  });

  // ── UI state ─────────────────────────────────────────────────────────────
  const [view, setView]           = useState('diag'); // 'diag' | 'setup' | 'scan'
  const [setupLines, setSetupLines] = useState([]);
  const [scanLines, setScanLines]   = useState([]);
  const [fixRunning, setFixRunning] = useState(null); // which fix is running
  const [scanRunning, setScanRunning] = useState(false);
  const [target, setTarget]         = useState('localhost');
  const [customCmd, setCustomCmd]   = useState('');
  const [leftOpen, setLeftOpen]     = useState(false); // start collapsed — scan tools are on the right
  // Track which setup steps have completed successfully (persist across panel open/close)
  const [stepsDone, setStepsDone]   = useState(() => {
    try { return JSON.parse(localStorage.getItem('hermes_steps_done') || '{}'); } catch { return {}; }
  });
  // ── Guided wizard state ───────────────────────────────────────────────────
  const [wizardStep, setWizardStep] = useState(() => {
    try { return parseInt(localStorage.getItem('hermes_wizard_step') || '1', 10); } catch { return 1; }
  }); // 0=welcome, 1..10=install steps, 11=done
  const wizardDone = wizardStep >= 11;
  const saveWizard = (s) => { setWizardStep(s); try { localStorage.setItem('hermes_wizard_step', String(s)); } catch {} };
  // per-step state: 'idle'|'running'|'done'|'error'
  const [stepStates, setStepStates] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hermes_step_states') || '{}'); } catch { return {}; }
  });
  const [stepLogs, setStepLogs] = useState({}); // stepId -> [{text,type}]
  const [activeStep, setActiveStep] = useState(null);
  const saveStepState = (id, state) => setStepStates(prev => {
    const next = {...prev, [id]: typeof state === 'function' ? state(prev[id]) : state};
    try { localStorage.setItem('hermes_step_states', JSON.stringify(next)); } catch {}
    return next;
  });

  // ── System scan state ─────────────────────────────────────────────────
  const [sysScan, setSysScan] = useState(null);   // null = not run yet
  const [scanDone, setScanDone] = useState(false);

  const setupRef = useRef(null);
  const scanRef  = useRef(null);

  useEffect(() => { if (setupRef.current) setupRef.current.scrollTop = setupRef.current.scrollHeight; }, [setupLines]);
  useEffect(() => { if (scanRef.current)  scanRef.current.scrollTop  = scanRef.current.scrollHeight;  }, [scanLines]);

  // Auto-run system scan when wizard is open and not yet scanned
  useEffect(() => {
    if (scanDone) return;
    const run = async () => {
      try {
        const r = await fetch(`${SETUP_API}/system-scan`, { signal: AbortSignal.timeout(8000) });
        if (r.ok) { setSysScan(await r.json()); }
      } catch (_) {}
      setScanDone(true);
    };
    run();
  }, [scanDone]);

  // Inject CSS animations once
  useEffect(() => {
    const id = 'hermes-keyframes';
    if (document.getElementById(id)) return;
    const el = document.createElement('style');
    el.id = id;
    el.textContent = `
      @keyframes shimmer {
        0%   { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      @keyframes spin {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; box-shadow: 0 0 14px #00ff8855; }
        50%       { opacity: 0.75; box-shadow: 0 0 28px #00ff8899; }
      }
      @keyframes glow {
        0%, 100% { box-shadow: 0 0 8px #00e5ff44; }
        50%       { box-shadow: 0 0 20px #00e5ff99; }
      }
    `;
    document.head.appendChild(el);
  }, []);

  const addSetup = (text, type = 'info') => setSetupLines(o => [...o, { text, type, ts: new Date().toLocaleTimeString() }]);
  // ── Smart line classifier for pro scan output ─────────────────────────────
  function classifyScanLine(line) {
    if (!line || !line.trim()) return { text: line, type: 'dim', badge: null };
    const t = line.trim();
    // Port open
    if (/^\d+\/\w+\s+open/.test(t))   return { text: t, type: 'open',   badge: 'OPEN'   };
    // Port closed/filtered
    if (/^\d+\/\w+\s+(closed|filtered)/.test(t)) return { text: t, type: 'closed', badge: 'CLOSED' };
    // Section headers
    if (/^Nmap scan report for/.test(t))  return { text: t, type: 'head',  badge: 'TARGET' };
    if (/^Host is up/.test(t))            return { text: t, type: 'ok',    badge: 'UP'     };
    if (/^PORT\s+STATE\s+SERVICE/.test(t))return { text: t, type: 'th',    badge: null     };
    if (/^Not shown:/.test(t))            return { text: t, type: 'dim',   badge: null     };
    if (/^Nmap done:/.test(t))            return { text: t, type: 'done',  badge: 'DONE'   };
    if (/Starting Nmap/.test(t))          return { text: t, type: 'info',  badge: null     };
    // Vuln / script output
    if (/VULNERABLE|CVE-\d/i.test(t))    return { text: t, type: 'vuln',  badge: 'VULN'   };
    if (/^\|/.test(t))                    return { text: t, type: 'script',badge: null     };
    // Warning / note
    if (/^(Note|Warning):/i.test(t))      return { text: t, type: 'warn',  badge: 'NOTE'   };
    // Error
    if (/^(error|failed|FAILED)/i.test(t))return { text: t, type: 'err',   badge: 'ERR'    };
    return { text: t, type: 'out', badge: null };
  }
  const addScan  = (text, type = 'info') => setScanLines(o  => [...o, { text, type, ts: new Date().toLocaleTimeString(), ...( type==='out' ? classifyScanLine(text) : {text,type} ) }]);

  // ── Run full diagnostic ───────────────────────────────────────────────────
  const runDiag = useCallback(async (isFirst = false) => {
    if (isFirst) setDiag(d => ({ ...d, checking: true })); // spinner only on first load, not on poll
    const [sandbox, checkApi, setupApi] = await Promise.all([
      checkPort(`${SANDBOX_API}/health`),
      checkPort(`${CHECK_API}/health`),
      checkPort(`${SETUP_API}/health`),
    ]);
    let sandboxRunning = false, sandboxStatus = null, docker = null;
    if (sandbox) {
      try {
        const r = await fetch(`${SANDBOX_API}/status`, { signal: AbortSignal.timeout(3000) });
        sandboxStatus = await r.json();
        sandboxRunning = sandboxStatus?.available === true;
        docker = true;
      } catch { docker = false; }
    } else {
      docker = null;
    }
    // Only update state if something changed — prevents unnecessary re-renders / flicker
    setDiag(prev => {
      if (prev.checking === false &&
          prev.sandbox === sandbox &&
          prev.checkApi === checkApi &&
          prev.setupApi === setupApi &&
          prev.sandboxRunning === sandboxRunning &&
          prev.docker === docker) return prev; // no change, skip re-render
      return { checking: false, sandbox, checkApi, setupApi, docker, sandboxRunning, sandboxStatus };
    });
    // Auto-mark steps done based on what's detected online
    setStepsDone(prev => {
      const next = { ...prev };
      if (sandbox)   next.node   = true; // APIs running = Node.js installed
      if (sandbox)   next.docker = true; // APIs running = Docker installed
      if (sandbox)   next.sandbox = true; // sandbox API online = image exists & Docker works
      if (sandbox && checkApi && setupApi) next.apis = true; // all 3 APIs online
      if (sandboxRunning) next.container = true; // container running
      try { localStorage.setItem('hermes_steps_done', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    runDiag(true);
    const iv = setInterval(() => runDiag(false), 5000);
    return () => clearInterval(iv);
  }, [runDiag]);

  // ── Wizard auto-advance (no longer needed — user clicks each step) ────────
  useEffect(() => {
    if (wizardDone) return;
    // If system already fully ready when wizard opens, skip to done
    if (wizardStep >= 1 && wizardStep < 11 && diag.sandbox && diag.checkApi && diag.setupApi && diag.sandboxRunning) {
      // mark all steps done in state
      const ids = ['code','packages','docker','image','build','perms','cleanup','systemd','apis','container'];
      setStepStates(prev => {
        const next = {...prev};
        ids.forEach(id => { if (!next[id]) next[id] = 'done'; });
        try { localStorage.setItem('hermes_step_states', JSON.stringify(next)); } catch {}
        return next;
      });
    }
  }, [diag.sandbox, diag.checkApi, diag.setupApi, diag.sandboxRunning, wizardStep, wizardDone]); // eslint-disable-line

  // ── Auto-start container when APIs are ready but container is stopped ─────
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current) return;
    if (diag.checking) return;
    if (!diag.sandbox || !diag.setupApi) return; // APIs not ready yet
    if (diag.sandboxRunning) return; // already running
    // All APIs online but container stopped — start it automatically
    autoStarted.current = true;
    runSetupStep('/start-container', 'Auto-starting sandbox container', 'container');
  }, [diag.checking, diag.sandbox, diag.setupApi, diag.sandboxRunning]); // eslint-disable-line

  // Auto-collapse left panel when sandbox is running
  const leftAutoCollapsed = useRef(false);
  useEffect(() => {
    if (diag.sandboxRunning && !leftAutoCollapsed.current) {
      leftAutoCollapsed.current = true;
      setLeftOpen(false);
      setView('scan'); // go straight to scan tab
    }
  }, [diag.sandboxRunning]); // eslint-disable-line

  // ── Run a setup-api step with SSE streaming ───────────────────────────────
  const runSetupStep = async (endpoint, label, stepId) => {
    if (fixRunning) return;
    setFixRunning(endpoint);
    setView('setup');
    setSetupLines([]);
    addSetup(`▶ ${label}`, 'head');
    let succeeded = false;
    try {
      const res = await fetch(`${SETUP_API}${endpoint}`, { method: 'POST', signal: AbortSignal.timeout(600000) });
      if (!res.ok && !res.body) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      const processChunk = (chunk) => {
        chunk.split('\n').filter(l => l.startsWith('data: ')).forEach(l => {
          try {
            const d = JSON.parse(l.slice(6));
            if (d.type === 'line')    addSetup(d.text, d.level || 'out');
            if (d.type === 'success') { addSetup(d.text || '✅ Done', 'ok'); succeeded = true; }
            if (d.type === 'error')   addSetup(d.text || '❌ Failed', 'err');
          } catch {}
        });
      };
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        processChunk(dec.decode(value));
      }
      if (!succeeded) succeeded = true; // stream ended without explicit error = success
      addSetup('', 'info');
      addSetup('✅ Complete — refreshing status...', 'ok');
      // Mark this step done (green) and persist
      if (stepId) {
        setStepsDone(prev => {
          const next = { ...prev, [stepId]: true };
          try { localStorage.setItem('hermes_steps_done', JSON.stringify(next)); } catch {}
          return next;
        });
      }
      // If container start succeeded, immediately mark it running in state (don't wait for poll)
      if (endpoint === '/start-container' && succeeded) {
        setDiag(prev => ({ ...prev, sandboxRunning: true }));
      }
      await runDiag();
      // Also re-check after delays in case docker inspect is briefly stale
      if (endpoint === '/start-container') {
        setTimeout(() => runDiag(), 3000);
        setTimeout(() => runDiag(), 8000);
      }
    } catch (e) {
      addSetup('', 'info');
      addSetup(`❌ Error: ${e.message}`, 'err');
      if (!diag.setupApi) {
        addSetup('', 'info');
        addSetup('⚠  Setup API (port 7790) is not running.', 'warn');
        addSetup('Fix: run this ONE time in your Kali terminal:', 'info');
        addSetup('  sudo bash ~/hermes-cyber-suite/install.sh', 'cmd');
        addSetup('After that, all buttons work automatically.', 'ok');
      }
    }
    setFixRunning(null);
  };

  // ── Start Docker container — via setup-api (same as the numbered buttons) ──
  const startContainer = () => runSetupStep('/start-container', 'Start Sandbox Container', 'container');

  // ── Run scan ──────────────────────────────────────────────────────────────
  const runScan = async (cmd) => {
    if (!diag.sandboxRunning || scanRunning || !cmd) return;
    setScanRunning(true);
    setView('scan');
    const startTs = new Date().toLocaleTimeString();
    setScanLines(o => [...o,
      { text: `─────────────────── NEW SCAN · ${startTs} ───────────────────`, type:'dim', badge:null, ts:startTs },
      { text: `$ ${cmd}`, type:'cmd', badge:'RUN', ts:startTs },
      { text: 'Running inside isolated container · host is never touched', type:'ok', badge:null, ts:startTs },
    ]);
    try {
      const res = await fetch(`${SANDBOX_API}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd }),
      });
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        dec.decode(value).split('\n').filter(l => l.startsWith('data: ')).forEach(l => {
          try {
            const d = JSON.parse(l.slice(6));
            if (d.type === 'line') {
              const skip = /^\s*SF:/.test(d.line) || (/^Service Info:/i.test(d.line) && d.line.length > 200);
              if (!skip) {
                const cls = classifyScanLine(d.line);
                setScanLines(o => [...o, { ...cls, ts: new Date().toLocaleTimeString() }]);
              }
            }
            if (d.type === 'done') {
              const code = d.code;
              setScanLines(o => [...o,
                { text: `Scan complete — exit code ${code}`, type: code===0?'done':'err', badge: code===0?'DONE':'ERR', ts: new Date().toLocaleTimeString() },
                { text: '🛡️  Container isolated · Host PC unaffected', type: 'dim', badge: null, ts: new Date().toLocaleTimeString() },
              ]);
            }
          } catch {}
        });
      }
    } catch (e) { addScan(`[!] ${e.message}`, 'err'); }
    setScanRunning(false);
  };

  // ── Derive smart diagnostics ──────────────────────────────────────────────
  const problems = [];
  const fixes    = [];

  if (!diag.checking) {
    if (!diag.sandbox) {
      problems.push({ icon: '🔴', text: 'Sandbox API offline (port 7788)', severity: 'critical' });
      fixes.push({ id: 'apis', label: '▶ Fix: Start APIs', desc: 'Starts Sandbox + Check APIs', endpoint: '/start-apis', color: GREEN });
    }
    if (!diag.checkApi) {
      problems.push({ icon: '🟠', text: 'Check API offline (port 7789)', severity: 'warn' });
      if (!fixes.find(f => f.id === 'apis'))
        fixes.push({ id: 'apis', label: '▶ Fix: Start APIs', desc: 'Starts all API services', endpoint: '/start-apis', color: GREEN });
    }
    if (!diag.setupApi) {
      problems.push({ icon: '🔴', text: 'Setup API offline (port 7790) — setup buttons unavailable', severity: 'critical' });
    }
    if (diag.sandbox && !diag.sandboxRunning) {
      problems.push({ icon: '🟡', text: 'Docker container not running', severity: 'info' });
    }
    if (!diag.setupApi) {
      fixes.push({
        id: 'manual', label: '📋 Copy install command', desc: 'Run once in terminal to fix everything',
        manual: 'sudo bash ~/hermes-cyber-suite/install.sh', color: ORANGE,
      });
    }
  }

  const allGood = !diag.checking && diag.sandbox && diag.checkApi && diag.setupApi;

  // ── Status badge ─────────────────────────────────────────────────────────
  const statusColor = diag.checking ? '#445566' : diag.sandboxRunning ? GREEN : problems.some(p=>p.severity==='critical') ? RED : ORANGE;
  const statusText  = diag.checking ? 'CHECKING...' : diag.sandboxRunning ? 'RUNNING ✓' : problems.length ? 'ISSUES FOUND' : 'STOPPED';

  const PortDot = ({ ok, label }) => (
    <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:10, color: ok===null?'#334455':ok?GREEN:RED }}>
      <span style={{ width:7, height:7, borderRadius:'50%', background:ok===null?'#334455':ok?GREEN:RED, boxShadow:ok?`0 0 6px ${GREEN}`:'none', display:'inline-block' }} />
      {label}
    </div>
  );

  const CopyCmd = ({ cmd }) => {
    const [copied, setCopied] = useState(false);
    const inputRef = useRef(null);
    const copy = () => {
      // Try modern clipboard API first
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(cmd).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }).catch(() => fallbackCopy());
      } else {
        fallbackCopy();
      }
    };
    const fallbackCopy = () => {
      // textarea trick — works on plain http://
      const ta = document.createElement('textarea');
      ta.value = cmd;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); } catch(e) {}
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    return (
      <div style={{ marginBottom:8 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6, background:'#0a0500', border:`1px solid #ffd74044`, borderRadius:6, padding:'6px 8px', marginBottom:4 }}>
          <input
            ref={inputRef}
            readOnly
            value={cmd}
            onClick={e => { e.target.select(); }}
            style={{ color:'#ffd740', fontSize:10, fontFamily:'monospace', flex:1, background:'transparent', border:'none', outline:'none', cursor:'text', minWidth:0 }}
          />
          <button onClick={copy} style={{
            flexShrink:0, padding:'5px 12px', background: copied ? '#003310' : '#1a0f00',
            border:`1px solid ${copied ? GREEN : ORANGE}`, color: copied ? GREEN : ORANGE,
            borderRadius:4, cursor:'pointer', fontSize:10, fontFamily:'monospace', fontWeight:700, whiteSpace:'nowrap',
          }}>
            {copied ? '✓ Copied!' : '📋 Copy'}
          </button>
        </div>
        <div style={{ fontSize:9, color:'#445566', paddingLeft:2 }}>Click Copy or click command to select → Ctrl+C</div>
      </div>
    );
  };

  const FixBtn = ({ fix }) => {
    const busy = fixRunning === fix.endpoint;
    if (fix.manual) {
      return (
        <div style={{ marginBottom:6 }}>
          <div style={{ fontSize:10, color:fix.color, fontWeight:700, marginBottom:5 }}>{fix.label}</div>
          <CopyCmd cmd={fix.manual} />
        </div>
      );
    }
    return (
      <button onClick={() => !busy && runSetupStep(fix.endpoint, fix.label.replace('▶ Fix: ',''))}
        disabled={!!fixRunning || !diag.setupApi}
        style={{ width:'100%', padding:'10px 14px', background: busy?'#001a0a':'#040c14', border:`1px solid ${fix.color}${busy?'':66}`, color:busy?GREEN:diag.setupApi?fix.color:'#334455', borderRadius:6, cursor: fixRunning||!diag.setupApi?'not-allowed':'pointer', fontSize:11, fontFamily:'monospace', textAlign:'left', marginBottom:6, opacity: !diag.setupApi?0.5:1 }}>
        <div style={{ fontWeight:700 }}>{busy ? '⏳ Running...' : fix.label}</div>
        <div style={{ color:'#445566', fontSize:9, marginTop:2 }}>{fix.desc}</div>
      </button>
    );
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.93)', zIndex:2000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:BG2, border:`2px solid ${statusColor}44`, borderRadius:12, width:'100%', maxWidth:1000, maxHeight:'93vh', display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* ── Header ── */}
        <div style={{ background:BG3, borderBottom:`1px solid ${BORDER}`, padding:'10px 18px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <div style={{ fontSize:12, color:CYAN, fontWeight:700, letterSpacing:2 }}>🛡️ SANDBOX — ISOLATED SCAN ENVIRONMENT</div>
            <div style={{ fontSize:9, color:'#334455', marginTop:1 }}>Tools run inside an isolated container — your host PC is never affected</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {/* Clickable status badge — opens Diagnostics tab */}
            <button onClick={()=>setView('diag')} style={{ background: `${statusColor}18`, border:`1px solid ${statusColor}66`, borderRadius:5, padding:'4px 10px', cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ display:'inline-block', width:7, height:7, borderRadius:'50%', background:statusColor, boxShadow:`0 0 8px ${statusColor}`, animation: problems.length && !diag.sandboxRunning ? 'pulse 1.5s infinite' : 'none' }} />
              <span style={{ fontSize:10, color:statusColor, fontFamily:'monospace', fontWeight:700 }}>{statusText}</span>
              {problems.length > 0 && !diag.sandboxRunning && <span style={{ fontSize:9, color:statusColor, opacity:0.7 }}>→ click to fix</span>}
            </button>
            <button onClick={runDiag} title="Refresh" style={{ background:'transparent', border:`1px solid ${BORDER}`, color:'#445566', padding:'3px 7px', borderRadius:3, cursor:'pointer', fontSize:10 }}>↻</button>
            <button onClick={onClose} style={{ background:'transparent', border:`1px solid ${BORDER}`, color:'#445566', padding:'4px 10px', borderRadius:4, cursor:'pointer', fontSize:12 }}>✕</button>
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ display:'flex', flex:1, overflow:'hidden', position:'relative' }}>

          {/* ── GUIDED WIZARD OVERLAY ── */}
          {!wizardDone && (() => {
            // ── 10 installer steps — endpoints match sandbox/setup-api.js ──
            const INSTALL_STEPS = [
              { id:'code',      icon:'📥', label:'Pull latest code',           desc:'Download latest updates from GitHub',
                endpoint:'/pull-code',       cmd:'cd ~/hermes-cyber-suite && git pull',
                tip:'Check internet connection. Run: cd ~/hermes-cyber-suite && git pull',
                check: s => s && s.repoExists },
              { id:'packages',  icon:'📦', label:'Install Node.js & npm',      desc:'Required to run all Hermes APIs',
                endpoint:'/install-node',    cmd:'sudo apt install -y nodejs npm',
                tip:'Run: sudo apt install -y nodejs npm',
                check: s => s && s.nodeOk && s.npmOk },
              { id:'docker',    icon:'🐳', label:'Install Docker engine',      desc:'Container engine for the isolated sandbox',
                endpoint:'/install-docker',  cmd:'sudo apt install -y docker.io && sudo systemctl start docker',
                tip:'Run: sudo apt install -y docker.io && sudo systemctl start docker',
                check: s => s && s.dockerInstalled && s.dockerRunning },
              { id:'image',     icon:'🏗️', label:'Build sandbox image',        desc:'Alpine Linux + nmap + nikto + tools',
                endpoint:'/build-sandbox',   cmd:'cd ~/hermes-cyber-suite/sandbox && sudo docker build -t hermes-sandbox:latest .',
                tip:'Run: cd ~/hermes-cyber-suite/sandbox && sudo docker build -t hermes-sandbox:latest .',
                check: s => s && s.sandboxImage },
              { id:'build',     icon:'⚛️', label:'Enable auto-start on boot',  desc:'Services restart automatically after reboot',
                endpoint:'/install-service', cmd:'sudo systemctl daemon-reload && sudo systemctl enable hermes-sandbox hermes-check hermes-setup',
                tip:'Run: sudo systemctl daemon-reload && sudo systemctl enable hermes-sandbox hermes-check hermes-setup',
                check: s => s && s.servicesSandbox && s.servicesCheck },
              { id:'perms',     icon:'🔐', label:'Start all APIs',             desc:'Sandbox API · Check API · Setup API',
                endpoint:'/start-apis',      cmd:'sudo systemctl restart hermes-sandbox hermes-check hermes-setup',
                tip:'Run: sudo systemctl restart hermes-sandbox hermes-check hermes-setup',
                check: s => s && s.servicesSandbox && s.servicesCheck && s.servicesSetup },
              { id:'cleanup',   icon:'🧹', label:'Launch sandbox container',   desc:'Start isolated Docker scan environment',
                endpoint:'/start-container', cmd:'sudo docker run -d --name hermes-sandbox-run --network host hermes-sandbox:latest',
                tip:'Run: sudo docker run -d --name hermes-sandbox-run --network host hermes-sandbox:latest',
                check: s => s && s.sandboxRunning },
              { id:'systemd',   icon:'⚙️', label:'Verify sandbox API',         desc:'Confirm API responds on port 7788',
                endpoint:'/start-apis',      cmd:'curl http://localhost:7788/health',
                tip:'Run: curl http://localhost:7788/health',
                check: s => s && s.servicesSandbox },
              { id:'apis',      icon:'🌐', label:'Verify check API',           desc:'Confirm API responds on port 7789',
                endpoint:'/start-apis',      cmd:'curl http://localhost:7789/health',
                tip:'Run: curl http://localhost:7789/health',
                check: s => s && s.servicesCheck },
              { id:'container', icon:'🛡️', label:'System ready — verify all',  desc:'Confirm Docker container is running',
                endpoint:'/start-container', cmd:'sudo docker ps | grep hermes',
                tip:'Run: sudo docker ps | grep hermes',
                check: s => s && s.sandboxRunning },
            ];

            // Auto-mark steps done based on system scan results
            // Only apply scan results to steps still in 'idle' state
            if (sysScan && scanDone) {
              INSTALL_STEPS.forEach(s => {
                if ((stepStates[s.id] || 'idle') === 'idle' && s.check && s.check(sysScan)) {
                  // Mark as done silently — system already has this
                  setStepStates(prev => {
                    if ((prev[s.id] || 'idle') === 'idle') {
                      const next = { ...prev, [s.id]: 'done' };
                      try { localStorage.setItem('hermes_step_states', JSON.stringify(next)); } catch {}
                      return next;
                    }
                    return prev;
                  });
                  setStepLogs(prev => ({
                    ...prev,
                    [s.id]: [{ text: '✅ Already installed — detected on your system', level: 'ok' }]
                  }));
                }
              });
            }

            // ── helper: run one step via setup-api SSE ───────────────────
            // setup-api sends JSON: { type: 'line'|'success'|'error', text, level }
            const runWizardStep = (step) => {
              if (stepStates[step.id] === 'running') return;
              saveStepState(step.id, 'running');
              setActiveStep(step.id);
              // Show immediate feedback so student knows the click registered
              setStepLogs(prev => ({ ...prev, [step.id]: [{ text: `▶ Starting: ${step.label}…`, level: 'head' }] }));

              // Use fetch+ReadableStream for POST (EventSource only does GET)
              fetch(`${SETUP_API}${step.endpoint}`, { method: 'POST' })
                .then(res => {
                  if (!res.ok) throw new Error(`HTTP ${res.status} — setup-api may not be running`);
                  const reader = res.body.getReader();
                  const decoder = new TextDecoder();
                  let buf = '';
                  const pump = () => reader.read().then(({ done, value }) => {
                    if (done) {
                      // Stream ended without explicit success — treat as done
                      saveStepState(step.id, st => st === 'running' ? 'done' : st);
                      setActiveStep(null);
                      return;
                    }
                    buf += decoder.decode(value, { stream: true });
                    // SSE frames separated by double-newline
                    const frames = buf.split('\n\n');
                    buf = frames.pop(); // keep incomplete frame
                    frames.forEach(frame => {
                      const dataLine = frame.split('\n').find(l => l.startsWith('data:'));
                      if (!dataLine) return;
                      const raw = dataLine.slice(5).trim();
                      let msg;
                      try { msg = JSON.parse(raw); } catch { msg = { type: 'line', text: raw, level: 'out' }; }

                      if (msg.type === 'success') {
                        setStepLogs(prev => ({ ...prev, [step.id]: [...(prev[step.id]||[]), { text: msg.text || '✅ Done', level: 'ok' }] }));
                        saveStepState(step.id, 'done');
                        setActiveStep(null);
                        const idx = INSTALL_STEPS.findIndex(x => x.id === step.id);
                        if (idx >= 0) saveWizard(idx + 2);
                      } else if (msg.type === 'error') {
                        setStepLogs(prev => ({ ...prev, [step.id]: [...(prev[step.id]||[]), { text: msg.text || '❌ Failed', level: 'err' }] }));
                        saveStepState(step.id, 'error');
                        setActiveStep(null);
                      } else {
                        setStepLogs(prev => ({ ...prev, [step.id]: [...(prev[step.id]||[]), { text: msg.text || raw, level: msg.level || 'out' }] }));
                      }
                    });
                    pump();
                  }).catch(() => { saveStepState(step.id, 'error'); setActiveStep(null); });
                  pump();
                })
                .catch(err => {
                  setStepLogs(prev => ({ ...prev, [step.id]: [{ text: `❌ Cannot reach setup-api: ${err.message}`, level: 'err' }, { text: 'Is the setup API running? Try: sudo node ~/hermes-cyber-suite/sandbox/setup-api.js', level: 'warn' }] }));
                  saveStepState(step.id, 'error');
                  setActiveStep(null);
                });
            };

            // ── per-step interactive installation screen — shown immediately ──
            const doneCount = INSTALL_STEPS.filter(s => stepStates[s.id] === 'done').length;
            const allStepsDone = doneCount === 10;
            const hasAnyFailed = INSTALL_STEPS.some(s => stepStates[s.id] === 'error');

            const resetWizard = () => {
              try {
                localStorage.removeItem('hermes_wizard_step');
                localStorage.removeItem('hermes_step_states');
              } catch {}
              setStepStates({});
              setStepLogs({});
              setActiveStep(null);
              saveWizard(1);
            };

            // First step the user should act on — gets the big highlighted RUN button
            const firstPendingIdx = INSTALL_STEPS.findIndex((s, i) => {
              const st = stepStates[s.id] || 'idle';
              const allPriorDone = INSTALL_STEPS.slice(0, i).every(p => stepStates[p.id] === 'done');
              const isLocked = i > 0 && !allPriorDone && st === 'idle';
              return (st === 'idle' || st === 'error') && !isLocked && activeStep !== s.id;
            });

            return (
              <div style={{ position:'absolute', inset:0, background:'rgba(6,9,16,0.97)', zIndex:20, overflowY:'auto', padding:'20px 0' }}>
                <div style={{ width:'100%', maxWidth:660, margin:'0 auto', padding:'0 16px' }}>

                  {/* Header */}
                  <div style={{ textAlign:'center', marginBottom:20 }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>🛡️</div>
                    <div style={{ fontSize:13, color: allStepsDone ? GREEN : hasAnyFailed ? RED : CYAN, fontWeight:700, letterSpacing:2, marginBottom:4 }}>
                      {allStepsDone ? '✅ SYSTEM READY' : hasAnyFailed ? '⚠ A STEP FAILED — SEE BELOW' : 'HERMES CYBER SUITE — SETUP'}
                    </div>
                    <div style={{ fontSize:9, color:'#445566', marginBottom:8 }}>
                      {allStepsDone
                        ? 'All 10 steps complete — ready to scan'
                        : 'Click ▶ RUN on each step in order — read the error and use 🔧 FIX if something fails'}
                    </div>
                    {/* System scan results panel */}
                    {!scanDone && (
                      <div style={{ margin:'8px auto 12px', maxWidth:500, padding:'8px 14px', background:'#050810', border:`1px solid ${CYAN}33`, borderRadius:6, fontFamily:'monospace', fontSize:8, color:`${CYAN}88` }}>
                        🔍 Scanning your system…
                      </div>
                    )}
                    {scanDone && sysScan && (
                      <div style={{ margin:'8px auto 12px', maxWidth:500, padding:'10px 14px', background:'#050810', border:`1px solid #1a2840`, borderRadius:6, fontFamily:'monospace', fontSize:8 }}>
                        <div style={{ color:'#445566', letterSpacing:1, marginBottom:6, fontSize:7 }}>🔍 SYSTEM DETECTED</div>
                        <div style={{ display:'flex', flexWrap:'wrap', gap:'6px 16px' }}>
                          <span style={{ color: sysScan.isKali ? GREEN : ORANGE }}>{sysScan.isKali ? '✅' : '⚠'} {sysScan.os || 'Unknown OS'}</span>
                          <span style={{ color: sysScan.nodeOk ? GREEN : RED }}>{sysScan.nodeOk ? '✅' : '❌'} Node.js {sysScan.node || 'not found'}</span>
                          <span style={{ color: sysScan.dockerInstalled ? GREEN : RED }}>{sysScan.dockerInstalled ? '✅' : '❌'} Docker {sysScan.dockerInstalled ? (sysScan.dockerRunning ? '(running)' : '(stopped)') : 'not found'}</span>
                          <span style={{ color: sysScan.gitOk ? GREEN : RED }}>{sysScan.gitOk ? '✅' : '❌'} Git {sysScan.git || 'not found'}</span>
                          <span style={{ color: sysScan.sandboxImage ? GREEN : '#445566' }}>{sysScan.sandboxImage ? '✅' : '○'} Sandbox image</span>
                          <span style={{ color: sysScan.sandboxRunning ? GREEN : '#445566' }}>{sysScan.sandboxRunning ? '✅' : '○'} Container</span>
                          {sysScan.diskFreeGB > 0 && <span style={{ color: sysScan.diskFreeGB > 5 ? '#445566' : ORANGE }}>💾 {sysScan.diskFreeGB}GB free</span>}
                        </div>
                      </div>
                    )}
                    {scanDone && !sysScan && (
                      <div style={{ margin:'8px auto 12px', maxWidth:500, padding:'6px 14px', background:'#050810', border:`1px solid ${RED}33`, borderRadius:6, fontFamily:'monospace', fontSize:8, color:`${RED}88` }}>
                        ⚠ Could not reach setup API for system scan — make sure setup-api is running
                      </div>
                    )}

                    {/* Reset button — bold red so students can always find it */}
                    <button onClick={resetWizard} style={{
                      background:'linear-gradient(135deg,#2a0008,#440010)',
                      border:`2px solid ${RED}`,
                      color:RED,
                      cursor:'pointer',
                      fontSize:10,
                      fontFamily:'monospace',
                      fontWeight:700,
                      padding:'7px 20px',
                      borderRadius:6,
                      letterSpacing:2,
                      boxShadow:`0 0 12px ${RED}44`,
                    }}>
                      ↺ RESET ALL STEPS
                    </button>
                    {/* progress bar */}
                    <div style={{ marginTop:12 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                        <span style={{ fontSize:8, color:'#334455', fontFamily:'monospace' }}>PROGRESS</span>
                        <span style={{ fontSize:8, color:CYAN, fontFamily:'monospace' }}>{doneCount} / 10 steps complete</span>
                      </div>
                      <div style={{ height:3, background:BORDER, borderRadius:2, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${(doneCount/10)*100}%`, background:`linear-gradient(90deg,${CYAN},${GREEN})`, transition:'width 0.5s', boxShadow:`0 0 6px ${GREEN}` }} />
                      </div>
                    </div>
                  </div>

                  {/* Step list */}
                  <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
                    {INSTALL_STEPS.map((s, i) => {
                      const st = stepStates[s.id] || 'idle';
                      const logs = stepLogs[s.id] || [];
                      const isActive = activeStep === s.id;
                      const allPriorDone = INSTALL_STEPS.slice(0, i).every(p => stepStates[p.id] === 'done');
                      // Step 1 (i=0) always unlocked; rest need all prior done
                      const locked = i > 0 && !allPriorDone && st === 'idle';
                      // isNext = this is THE step the user should click next
                      const isNext = i === firstPendingIdx && !isActive;

                      const borderCol = st==='done'?`${GREEN}55`:st==='error'?`${RED}55`:isActive?`${CYAN}66`:isNext?`${GREEN}55`:locked?'#0d1520':BORDER;
                      const rowBg    = st==='done'?`${GREEN}09`:st==='error'?`${RED}09`:isActive?`${CYAN}0d`:isNext?`${GREEN}08`:locked?'transparent':'transparent';
                      const cardOpacity = locked ? 0.35 : 1;

                      return (
                        <div key={s.id} style={{ background:BG3, border:`2px solid ${borderCol}`, borderRadius:10, overflow:'hidden', transition:'border-color 0.3s, box-shadow 0.3s, opacity 0.3s', boxShadow: isNext?`0 0 16px ${GREEN}33`:isActive?`0 0 16px ${CYAN}44`:'none', opacity: cardOpacity }}>

                          {/* Running progress bar across top */}
                          {isActive && (
                            <div style={{ height:2, background:`linear-gradient(90deg,${CYAN},${GREEN})`, backgroundSize:'200% 100%', animation:'shimmer 1.5s linear infinite' }} />
                          )}

                          {/* Step header row */}
                          <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px', background:rowBg, transition:'background 0.3s' }}>

                            {/* Status circle */}
                            <div style={{ width:32, height:32, borderRadius:'50%', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center',
                              background: st==='done'?GREEN:st==='error'?RED:isActive?`${CYAN}33`:isNext?`${GREEN}22`:'transparent',
                              border:`2px solid ${st==='done'?GREEN:st==='error'?RED:isActive?CYAN:isNext?GREEN:'#1e2a38'}`,
                              boxShadow: st==='done'?`0 0 10px ${GREEN}66`:isActive?`0 0 12px ${CYAN}88`:isNext?`0 0 10px ${GREEN}55`:st==='error'?`0 0 10px ${RED}66`:'none',
                              fontSize:14, transition:'all 0.3s',
                            }}>
                              {st==='done'  && <span style={{color:'#000',fontWeight:900,fontSize:14}}>✓</span>}
                              {st==='error' && <span style={{color:'#fff',fontWeight:900,fontSize:12}}>✗</span>}
                              {isActive     && <span style={{color:CYAN,fontSize:14,display:'inline-block',animation:'spin 1s linear infinite'}}>⟳</span>}
                              {(st==='idle' || !st) && !isActive && <span style={{color:isNext?GREEN:'#3a4a5a',fontSize:11,fontWeight:700}}>{i+1}</span>}
                            </div>

                            {/* Label & desc & command */}
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:11, fontFamily:'monospace', fontWeight: isNext||isActive||st!=='idle' ? 700 : 500,
                                color: st==='done'?GREEN:st==='error'?RED:isActive?CYAN:isNext?'#ccffcc':'#445566' }}>
                                {s.icon} {s.label}
                              </div>
                              <div style={{ fontSize:9, color: isActive?`${CYAN}88`:isNext?'#447744':'#2a3a4a', marginTop:2 }}>{s.desc}</div>
                              {/* Always-visible terminal command */}
                              {s.cmd && st !== 'done' && (
                                <div style={{
                                  marginTop:5,
                                  padding:'4px 8px',
                                  background:'#040810',
                                  border:`1px solid ${isNext?GREEN+'44':isActive?CYAN+'33':'#1a2840'}`,
                                  borderRadius:4,
                                  fontFamily:'monospace',
                                  fontSize:8,
                                  color: isNext?'#88ffaa':isActive?CYAN:'#2a4a3a',
                                  whiteSpace:'nowrap',
                                  overflow:'hidden',
                                  textOverflow:'ellipsis',
                                }}>
                                  $ {s.cmd}
                                </div>
                              )}
                            </div>

                            {/* Action buttons */}
                            <div style={{ display:'flex', gap:6, flexShrink:0, alignItems:'center' }}>
                              {/* ▶ RUN — big glowing button on the next step to run */}
                              {isNext && (
                                <button onClick={() => runWizardStep(s)} style={{
                                  padding:'8px 18px',
                                  background:`linear-gradient(135deg,#003322,#005533)`,
                                  border:`2px solid ${GREEN}`,
                                  color:GREEN, borderRadius:6, cursor:'pointer',
                                  fontSize:11, fontFamily:'monospace', fontWeight:900, letterSpacing:2,
                                  boxShadow:`0 0 14px ${GREEN}55`,
                                  animation:'pulse 2s ease-in-out infinite',
                                }}>▶ RUN</button>
                              )}
                              {/* Running spinner text */}
                              {isActive && (
                                <span style={{fontSize:9,color:CYAN,fontFamily:'monospace',letterSpacing:1}}>RUNNING…</span>
                              )}
                              {/* DONE + ↺ REDO */}
                              {st==='done' && !isActive && (
                                <div style={{display:'flex',alignItems:'center',gap:6}}>
                                  <span style={{fontSize:9,color:`${GREEN}99`,fontFamily:'monospace',letterSpacing:1}}>✓ DONE</span>
                                  <button onClick={() => runWizardStep(s)} style={{
                                    padding:'4px 8px', background:'transparent',
                                    border:`1px solid #223344`, color:'#334455',
                                    borderRadius:4, cursor:'pointer', fontSize:8, fontFamily:'monospace',
                                  }}>↺</button>
                                </div>
                              )}
                              {/* 🔧 FIX on error */}
                              {st==='error' && !isActive && (
                                <button onClick={() => runWizardStep(s)} style={{
                                  padding:'8px 16px',
                                  background:`linear-gradient(135deg,#330000,#550000)`,
                                  border:`2px solid ${RED}`, color:RED,
                                  borderRadius:6, cursor:'pointer', fontSize:11, fontFamily:'monospace', fontWeight:900,
                                  boxShadow:`0 0 12px ${RED}55`, letterSpacing:1,
                                }}>🔧 FIX</button>
                              )}
                              {/* 🔒 locked */}
                              {locked && (
                                <span style={{fontSize:10,color:'#1a2840'}}>🔒</span>
                              )}
                            </div>
                          </div>

                          {/* Live log stream — shown while running AND after done (last few lines) */}
                          {(isActive || (st==='done' && logs.length > 0)) && (
                            <div style={{ background:'#020406', borderTop:`1px solid ${isActive?CYAN+'22':GREEN+'22'}`, padding:'8px 16px', maxHeight:isActive?160:80, overflowY:'auto', fontFamily:'monospace', fontSize:8 }}>
                              {isActive && logs.length === 0
                                ? <div style={{color:`${CYAN}55`}}>⏳ Connecting to setup API…</div>
                                : (isActive ? logs : logs.slice(-4)).map((entry, li) => {
                                    const text  = typeof entry === 'string' ? entry : entry.text;
                                    const level = typeof entry === 'string' ? 'out' : (entry.level || 'out');
                                    const col   = { ok:GREEN, err:RED, warn:'#ffaa00', cmd:CYAN, head:CYAN, dim:'#334455', info:'#334455', out:'#3a5060' }[level] || '#3a5060';
                                    return <div key={li} style={{ color:col, lineHeight:1.8, whiteSpace:'pre-wrap', wordBreak:'break-all' }}>{text}</div>;
                                  })
                              }
                            </div>
                          )}

                          {/* Error panel — full log + WHY it failed + how to fix */}
                          {st==='error' && (
                            <div style={{ background:'#0d0204', borderTop:`1px solid ${RED}44` }}>
                              {/* What went wrong — last error lines */}
                              {logs.length > 0 && (() => {
                                const lastLines = logs.slice(-8);
                                return (
                                  <div style={{ padding:'8px 14px', maxHeight:120, overflowY:'auto', fontFamily:'monospace', fontSize:8 }}>
                                    <div style={{ color:`${RED}99`, fontSize:7, letterSpacing:1, marginBottom:4 }}>⚠ WHAT WENT WRONG</div>
                                    {lastLines.map((entry, li) => {
                                      const text = typeof entry === 'string' ? entry : entry.text;
                                      const level = typeof entry === 'string' ? 'out' : (entry.level || 'out');
                                      const lineColor = { ok:GREEN, err:RED, warn:'#ffaa00', cmd:`${CYAN}88`, dim:'#223344', info:'#445566', out:'#334455' }[level] || '#334455';
                                      return <div key={li} style={{ color:lineColor, lineHeight:1.7, whiteSpace:'pre-wrap', wordBreak:'break-all' }}>{text}</div>;
                                    })}
                                  </div>
                                );
                              })()}
                              {/* Manual fix tip */}
                              {s.tip && (
                                <div style={{ padding:'8px 14px', borderTop:`1px solid #330008`, background:'#0a0205' }}>
                                  <div style={{ color:`${RED}88`, fontSize:7, letterSpacing:1, marginBottom:4 }}>🔧 HOW TO FIX MANUALLY</div>
                                  <div style={{ color:'#ff6688', fontFamily:'monospace', fontSize:8, background:'#150008', padding:'6px 10px', borderRadius:4, border:`1px solid ${RED}33`, whiteSpace:'pre-wrap', wordBreak:'break-all' }}>
                                    {s.tip}
                                  </div>
                                  <div style={{ color:'#334455', fontSize:7, marginTop:4 }}>Open a terminal and run the command above, then click 🔧 FIX to retry</div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Summary last line when done */}
                          {st==='done' && logs.length > 0 && (() => {
                            const last = logs[logs.length - 1];
                            const text = typeof last === 'string' ? last : last.text;
                            return (
                              <div style={{ background:'#030508', borderTop:`1px solid ${BORDER}`, padding:'4px 14px', fontFamily:'monospace', fontSize:8, color:`${GREEN}88` }}>
                                ✓ {text}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>

                  {/* Final CTA */}
                  {allStepsDone ? (
                    <button onClick={() => { saveWizard(11); setLeftOpen(false); setView('scan'); }}
                      style={{ width:'100%', padding:'14px', background:`linear-gradient(135deg,#003318,#005528)`, border:`2px solid ${GREEN}`, color:GREEN, borderRadius:8, cursor:'pointer', fontSize:14, fontFamily:'monospace', fontWeight:700, letterSpacing:2, boxShadow:`0 0 20px ${GREEN}44` }}>
                      🚀 START SCANNING
                    </button>
                  ) : (
                    <div style={{ textAlign:'center', fontSize:9, color:'#1a2840', fontFamily:'monospace', padding:'8px 0' }}>
                      Complete all 10 steps to unlock scanning
                    </div>
                  )}
                  <div style={{textAlign:'center',marginTop:10}}>
                    <button onClick={() => saveWizard(11)} style={{ background:'transparent', border:'none', color:'#1a2840', cursor:'pointer', fontSize:9, fontFamily:'monospace' }}>
                      skip — I know what I'm doing
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── LEFT PANEL TOGGLE TAB ── */}
          <button onClick={() => setLeftOpen(o => !o)} title={leftOpen ? 'Hide setup panel' : 'Show setup / status panel'} style={{
            position:'absolute', left: leftOpen ? 270 : 0, top:'50%', transform:'translateY(-50%)',
            zIndex:10, background:BG3, border:`1px solid ${BORDER}`, borderLeft: leftOpen ? 'none' : `1px solid ${BORDER}`,
            borderRadius: leftOpen ? '0 6px 6px 0' : '0 6px 6px 0',
            color:'#445566', cursor:'pointer', padding:'8px 4px', fontSize:12, lineHeight:1,
            transition:'left 0.2s',
          }}>{leftOpen ? '◀' : '▶'}</button>

          {/* ── LEFT PANEL ── */}
          <div style={{ width: leftOpen ? 270 : 0, flexShrink:0, borderRight: leftOpen ? `1px solid ${BORDER}` : 'none', overflowY:'auto', overflowX:'hidden', display:'flex', flexDirection:'column', transition:'width 0.2s' }}>

            {/* PORT STATUS — collapsed when all online */}
            {(!diag.sandbox || !diag.checkApi || !diag.setupApi || diag.checking) && (
              <div style={{ padding:'10px 14px', borderBottom:`1px solid ${BORDER}` }}>
                <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:8 }}>API STATUS</div>
                <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                  <PortDot ok={diag.checking?null:diag.sandbox}   label={`Sandbox API — ${BASE}:7788`} />
                  <PortDot ok={diag.checking?null:diag.checkApi}  label={`Check API — ${BASE}:7789`} />
                  <PortDot ok={diag.checking?null:diag.setupApi}  label={`Setup API — ${BASE}:7790`} />
                </div>
              </div>
            )}

            {/* PROBLEMS + FIX BUTTONS */}
            <div style={{ padding:'12px 14px', borderBottom:`1px solid ${BORDER}` }}>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:10 }}>
                {diag.checking ? 'CHECKING...' : problems.length ? `${problems.length} PROBLEM${problems.length>1?'S':''} FOUND` : '✅ ALL SYSTEMS OK'}
              </div>

              {/* Problem list */}
              {problems.map((p,i) => (
                <div key={i} style={{ display:'flex', gap:6, alignItems:'flex-start', marginBottom:5, fontSize:10, color: p.severity==='critical'?RED:p.severity==='warn'?ORANGE:'#778899', lineHeight:1.4 }}>
                  <span style={{ flexShrink:0 }}>{p.icon}</span>
                  <span>{p.text}</span>
                </div>
              ))}

              {/* Fix buttons */}
              {fixes.length > 0 && (
                <div style={{ marginTop:10 }}>
                  <div style={{ fontSize:9, color:CYAN, letterSpacing:2, marginBottom:8 }}>ONE-CLICK FIXES</div>
                  {fixes.map(f => <FixBtn key={f.id} fix={f} />)}
                </div>
              )}

              {allGood && (
                <div style={{ color:GREEN, fontSize:11, textAlign:'center', padding:'8px 0' }}>
                  All APIs online ✓
                </div>
              )}
            </div>

            {/* SETUP STEPS — only show if something is not done */}
            <div style={{ padding:'12px 14px', borderBottom:`1px solid ${BORDER}` }}>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:10 }}>
                {diag.sandboxRunning ? 'SYSTEM STATUS' : 'FULL SETUP — CLICK EACH BUTTON IN ORDER'}
              </div>
              {[
                { id:'node',      icon:'1', label:'Install Node.js',        sub:'Required to run APIs',           endpoint:'/install-node',    color:CYAN   },
                { id:'docker',    icon:'2', label:'Install Docker',          sub:'Required for safe scanning',     endpoint:'/install-docker',  color:CYAN   },
                { id:'sandbox',   icon:'3', label:'Build Sandbox Image',     sub:'Builds Alpine container (local)',endpoint:'/build-sandbox',   color:CYAN   },
                { id:'apis',      icon:'4', label:'Start APIs',              sub:'Starts all 3 backend services',  endpoint:'/start-apis',      color:GREEN  },
                { id:'container', icon:'5', label:'Start Sandbox Container', sub:'Launches the Alpine container',  endpoint:'/start-container', color:GREEN  },
                { id:'autostart', icon:'6', label:'Auto-start on Boot',      sub:'Never need to restart manually', endpoint:'/install-service', color:ORANGE },
              ].map(s => {
                const busy    = fixRunning === s.endpoint;
                const done    = !!stepsDone[s.id];
                const canRun  = diag.setupApi && !fixRunning;
                const btnColor = done ? GREEN : s.color;
                return (
                  <button key={s.id}
                    onClick={() => canRun && runSetupStep(s.endpoint, s.label, s.id)}
                    disabled={!canRun}
                    style={{
                      width:'100%', marginBottom:6, padding:'9px 12px',
                      background: done ? '#001a08' : busy ? '#001a0a' : '#040810',
                      border:`1px solid ${done ? GREEN+'88' : canRun ? s.color+'66' : '#1a2840'}`,
                      color: done ? GREEN : busy ? GREEN : canRun ? s.color : '#2a3a4a',
                      borderRadius:6,
                      cursor: canRun ? 'pointer' : 'not-allowed',
                      fontSize:11, fontFamily:'monospace', fontWeight:700,
                      textAlign:'left', display:'flex', alignItems:'center', gap:10,
                      opacity: !diag.setupApi ? 0.4 : 1,
                      transition:'all 0.2s',
                    }}>
                    <span style={{
                      width:22, height:22, borderRadius:'50%',
                      background: (done || busy) ? GREEN+'22' : btnColor+'22',
                      border:`1px solid ${(done || busy) ? GREEN : btnColor}`,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize:10, flexShrink:0,
                      color: (done || busy) ? GREEN : btnColor,
                    }}>{busy ? '…' : done ? '✓' : s.icon}</span>
                    <span style={{ flex:1 }}>
                      <span style={{ display:'block' }}>{busy ? `Running — please wait...` : done ? `${s.label} ✓` : s.label}</span>
                      <span style={{ display:'block', fontSize:9, opacity:0.5, fontWeight:400, marginTop:1 }}>{done ? 'Completed — click to run again' : s.sub}</span>
                    </span>
                  </button>
                );
              })}
              {!diag.setupApi && (
                <div style={{ fontSize:10, color:ORANGE, marginTop:6, padding:'8px 10px', background:'#1a0800', borderRadius:5, border:`1px solid ${ORANGE}44`, lineHeight:1.6 }}>
                  ⚠ Setup API is offline.<br/>
                  Open a terminal and run:<br/>
                  <span style={{ color:CYAN, fontFamily:'monospace' }}>sudo bash ~/hermes-cyber-suite/install.sh</span><br/>
                  Then come back and click buttons 1–6 above.
                </div>
              )}
            </div>

            {/* SANDBOX CONTAINER STATUS */}
            <div style={{ padding:'12px 14px', borderBottom:`1px solid ${BORDER}` }}>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:8 }}>SANDBOX CONTAINER</div>
              {/* Auto-starting notice */}
              {!diag.sandboxRunning && diag.setupApi && fixRunning === '/start-container' && (
                <div style={{ fontSize:10, color:GREEN, padding:'6px 8px', background:'#001a08', borderRadius:5, border:`1px solid ${GREEN}44`, marginBottom:8, fontFamily:'monospace' }}>
                  ⏳ Auto-starting sandbox container...
                </div>
              )}
              <button onClick={startContainer} disabled={diag.sandboxRunning || !diag.setupApi || !!fixRunning}
                style={{
                  width:'100%', padding:'12px',
                  background: diag.sandboxRunning ? 'linear-gradient(135deg,#002a10,#004420)' : fixRunning==='/start-container' ? '#001508' : `linear-gradient(135deg,#003310,#005522)`,
                  border:`2px solid ${diag.sandboxRunning ? GREEN : fixRunning==='/start-container' ? GREEN+'44' : GREEN+'88'}`,
                  color: diag.sandboxRunning ? GREEN : fixRunning==='/start-container' ? GREEN+'88' : GREEN,
                  borderRadius:8,
                  cursor: (diag.sandboxRunning || !diag.setupApi || !!fixRunning) ? 'default' : 'pointer',
                  fontSize:13, fontFamily:'monospace', fontWeight:700,
                  opacity: !diag.setupApi ? 0.4 : 1,
                  boxShadow: diag.sandboxRunning ? `0 0 20px ${GREEN}44` : 'none',
                  transition:'all 0.3s',
                }}>
                {diag.sandboxRunning ? '✅ SANDBOX RUNNING' : fixRunning==='/start-container' ? '⏳ Starting container...' : '▶ START SANDBOX'}
              </button>
              <button onClick={() => fetch(`${SANDBOX_API}/stop`,{method:'POST'}).then(runDiag)}
                disabled={!diag.sandboxRunning}
                style={{ width:'100%', marginTop:5, padding:'7px', background:'transparent', border:`1px solid #ff446633`, color: diag.sandboxRunning ? RED : '#2a1020', borderRadius:5, cursor: diag.sandboxRunning ? 'pointer' : 'not-allowed', fontSize:10, fontFamily:'monospace' }}>
                ⏹ STOP SANDBOX
              </button>
            </div>

            {/* Left panel spacer — scan controls moved to right panel bottom */}
            <div style={{ flex:1 }} />
          </div>

          {/* ── RIGHT PANEL: tabbed terminal ── */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

            {/* Tab bar */}
            <div style={{ background:BG3, borderBottom:`1px solid ${BORDER}`, display:'flex', alignItems:'center', gap:0 }}>
              {[
                { id:'diag',  label:'📊 Diagnostics' },
                { id:'setup', label:'🔧 Setup Output' },
                { id:'scan',  label:'🔍 Scan Output' },
              ].map(t => (
                <button key={t.id} onClick={() => setView(t.id)}
                  style={{ padding:'8px 16px', background:'transparent', border:'none', borderBottom: view===t.id?`2px solid ${CYAN}`:'2px solid transparent', color:view===t.id?CYAN:'#334455', cursor:'pointer', fontSize:10, fontFamily:'monospace', letterSpacing:1 }}>
                  {t.label}
                </button>
              ))}
              <div style={{ flex:1 }} />
              {view === 'scan' && scanLines.length > 0 && (
                <button onClick={() => {
                  const ts = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
                  const defaultName = `hermes-scan-${ts}.txt`;
                  const fname = window.prompt('Save scan results as:', defaultName);
                  if (!fname) return;
                  const text = scanLines.map(l => `[${l.ts}] ${l.text}`).join('\n');
                  const blob = new Blob([text], { type: 'text/plain' });
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = fname.endsWith('.txt') ? fname : fname + '.txt';
                  a.click();
                  URL.revokeObjectURL(a.href);
                }} style={{ background:'transparent', border:'none', color:CYAN, cursor:'pointer', fontSize:9, padding:'0 8px' }}>💾 SAVE</button>
              )}
              <button onClick={()=>{if(view==='scan')setScanLines([]);else setSetupLines([]);}}
                style={{ background:'transparent', border:'none', color:'#334455', cursor:'pointer', fontSize:9, padding:'0 12px' }}>CLEAR</button>
            </div>

            {/* ── SYSTEM STATUS BAR — always visible, shows health at a glance ── */}
            <div style={{ display:'flex', alignItems:'center', gap:6, padding:'5px 14px', background:'#060910', borderBottom:`1px solid ${BORDER}`, flexShrink:0, flexWrap:'wrap' }}>
              {[
                { label:'Sandbox API',  ok: diag.sandbox },
                { label:'Check API',    ok: diag.checkApi },
                { label:'Setup API',    ok: diag.setupApi },
                { label:'Container',    ok: diag.sandboxRunning },
              ].map(s => (
                <div key={s.label} style={{ display:'flex', alignItems:'center', gap:4, padding:'2px 8px', borderRadius:3, background: s.ok ? `${GREEN}11` : `${RED}11`, border:`1px solid ${s.ok?GREEN+33:RED+22}` }}>
                  <span style={{ width:5, height:5, borderRadius:'50%', background: s.ok?GREEN:RED, boxShadow: s.ok?`0 0 4px ${GREEN}`:'none', display:'inline-block' }} />
                  <span style={{ fontSize:8, color: s.ok?GREEN:'#ff4466', fontFamily:'monospace', letterSpacing:1 }}>{s.label}</span>
                </div>
              ))}
              <div style={{ flex:1 }} />
              {problems.length > 0 && !leftOpen && (
                <button onClick={() => setLeftOpen(true)} style={{ fontSize:8, color:ORANGE, background:'transparent', border:`1px solid ${ORANGE}44`, borderRadius:3, padding:'2px 8px', cursor:'pointer', fontFamily:'monospace' }}>
                  ⚠ {problems.length} issue{problems.length>1?'s':''} — click ▶ for details
                </button>
              )}
              {problems.length === 0 && (
                <span style={{ fontSize:8, color:'#1a3020', fontFamily:'monospace' }}>● All systems operational</span>
              )}
            </div>

            {/* DIAGNOSTICS TAB */}
            {view === 'diag' && (
              <div style={{ flex:1, overflowY:'auto', padding:20, fontFamily:'monospace' }}>
                <div style={{ fontSize:11, color:CYAN, letterSpacing:2, marginBottom:16 }}>SYSTEM HEALTH REPORT</div>

                {diag.checking ? (
                  <div style={{ color:'#445566', fontSize:11 }}>⏳ Running diagnostics...</div>
                ) : (
                  <>
                    {/* API health table */}
                    <div style={{ background:BG3, border:`1px solid ${BORDER}`, borderRadius:8, marginBottom:16, overflow:'hidden' }}>
                      <div style={{ padding:'8px 14px', borderBottom:`1px solid ${BORDER}`, fontSize:9, color:'#445566', letterSpacing:2 }}>API SERVICES</div>
                      {[
                        { label:'Sandbox API',  port:7788, ok:diag.sandbox,   desc:'Docker scan runner' },
                        { label:'Check API',    port:7789, ok:diag.checkApi,  desc:'ASD E8 local checks' },
                        { label:'Setup API',    port:7790, ok:diag.setupApi,  desc:'One-click installer' },
                      ].map(row => (
                        <div key={row.port} style={{ display:'flex', alignItems:'center', padding:'10px 14px', borderBottom:`1px solid ${BORDER}`, gap:12 }}>
                          <span style={{ width:8, height:8, borderRadius:'50%', background:row.ok?GREEN:RED, boxShadow:row.ok?`0 0 6px ${GREEN}`:'none', display:'inline-block', flexShrink:0 }} />
                          <span style={{ color:'#c8d8e8', fontSize:11, width:120 }}>{row.label}</span>
                          <span style={{ color:'#445566', fontSize:10, width:60 }}>:{row.port}</span>
                          <span style={{ color:'#334455', fontSize:10, flex:1 }}>{row.desc}</span>
                          <span style={{ color:row.ok?GREEN:RED, fontSize:10, fontWeight:700 }}>{row.ok?'ONLINE':'OFFLINE'}</span>
                        </div>
                      ))}
                    </div>

                    {/* Docker container status */}
                    <div style={{ background:BG3, border:`1px solid ${BORDER}`, borderRadius:8, marginBottom:16, overflow:'hidden' }}>
                      <div style={{ padding:'8px 14px', borderBottom:`1px solid ${BORDER}`, fontSize:9, color:'#445566', letterSpacing:2 }}>DOCKER SANDBOX</div>
                      <div style={{ padding:'10px 14px', display:'flex', alignItems:'center', gap:12 }}>
                        <span style={{ width:8, height:8, borderRadius:'50%', background:diag.sandboxRunning?GREEN:ORANGE, display:'inline-block' }} />
                        <span style={{ color:'#c8d8e8', fontSize:11 }}>Container</span>
                        <span style={{ color:diag.sandboxRunning?GREEN:ORANGE, fontSize:10, fontWeight:700 }}>
                          {diag.sandboxRunning ? 'RUNNING ✓' : diag.sandbox ? 'STOPPED' : 'UNKNOWN (API offline)'}
                        </span>
                      </div>
                      {diag.sandboxStatus?.tools && (
                        <div style={{ padding:'0 14px 10px', fontSize:9, color:'#334455' }}>
                          Tools: {diag.sandboxStatus.tools}
                        </div>
                      )}
                    </div>

                    {/* Problems + recommended actions */}
                    {problems.length === 0 ? (
                      <div style={{ background:'#001a0a', border:`1px solid ${GREEN}44`, borderRadius:8, padding:'16px 18px', textAlign:'center' }}>
                        <div style={{ fontSize:20, marginBottom:8 }}>✅</div>
                        <div style={{ color:GREEN, fontSize:12 }}>All systems operational</div>
                        <div style={{ color:'#334455', fontSize:10, marginTop:4 }}>
                          {diag.sandboxRunning ? 'Sandbox is running — go scan something!' : 'Click ▶ START SANDBOX to begin'}
                        </div>
                      </div>
                    ) : (
                      <div style={{ background:'#140005', border:`1px solid ${RED}44`, borderRadius:8, overflow:'hidden' }}>
                        <div style={{ padding:'8px 14px', borderBottom:`1px solid ${RED}22`, fontSize:9, color:RED, letterSpacing:2 }}>ACTION REQUIRED</div>
                        {problems.map((p,i) => (
                          <div key={i} style={{ padding:'10px 14px', borderBottom:`1px solid #1a0010`, display:'flex', gap:10, alignItems:'flex-start' }}>
                            <span style={{ fontSize:14, flexShrink:0 }}>{p.icon}</span>
                            <div>
                              <div style={{ color:p.severity==='critical'?RED:ORANGE, fontSize:11 }}>{p.text}</div>
                              {p.severity==='critical' && !diag.setupApi && (
                                <div style={{ marginTop:6 }}>
                                  <CopyCmd cmd="sudo bash ~/hermes-cyber-suite/install.sh" />
                                </div>
                              )}
                              {p.severity==='critical' && diag.setupApi && (
                                <div style={{ color:'#445566', fontSize:10, marginTop:3 }}>
                                  → Click <span style={{ color:GREEN }}>▶ Fix: Start APIs</span> button on the left
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Connection info */}
                    <div style={{ marginTop:16, background:BG3, border:`1px solid ${BORDER}`, borderRadius:8, padding:'10px 14px' }}>
                      <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:6 }}>CONNECTION</div>
                      <div style={{ fontSize:10, color:'#445566' }}>
                        Host: <span style={{ color:'#c8d8e8' }}>{BASE}</span>
                        {BASE === 'http://127.0.0.1' ? <span style={{ color:CYAN }}> (local)</span> : <span style={{ color:ORANGE }}> (remote)</span>}
                      </div>
                      <div style={{ fontSize:9, color:'#334455', marginTop:4 }}>Change in 🔌 Connection Settings button</div>
                      {diag.sandboxRunning && (
                        <div style={{ marginTop:8, padding:'6px 10px', background:'#001a08', borderRadius:5, border:`1px solid ${GREEN}33` }}>
                          <div style={{ fontSize:9, color:GREEN, letterSpacing:1, marginBottom:2 }}>📁 SCAN RESULTS FOLDER</div>
                          <div style={{ fontSize:10, color:'#c8d8e8', fontFamily:'monospace' }}>~/hermes-scan-results/</div>
                          <div style={{ fontSize:9, color:'#334455', marginTop:2 }}>Files saved inside container at <span style={{color:CYAN}}>/results/</span> appear here on Kali</div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* SETUP OUTPUT TAB */}
            {view === 'setup' && (
              <div ref={setupRef} style={{ flex:1, overflowY:'auto', padding:14, fontFamily:'monospace', fontSize:10, lineHeight:1.8 }}>
                {setupLines.length === 0 ? (
                  <div style={{ color:'#1a2a3a', paddingTop:40, textAlign:'center' }}>
                    <div style={{ fontSize:28, marginBottom:10 }}>🔧</div>
                    <div style={{ color:'#2a3a4a', fontSize:11 }}>Click a Fix or Setup button on the left</div>
                    <div style={{ color:'#1a2a3a', fontSize:9, marginTop:4 }}>Live output appears here</div>
                  </div>
                ) : setupLines.map((l,i) => (
                  <div key={i} style={{ color:lc(l.type), display:'flex', gap:8 }}>
                    {l.type!=='dim' && <span style={{ color:'#1a2840', fontSize:8, flexShrink:0 }}>{l.ts}</span>}
                    <span style={{ wordBreak:'break-all', paddingLeft:l.type==='cmd'?6:0, borderLeft:l.type==='cmd'?`2px solid ${ORANGE}`:'' }}>{l.text}</span>
                  </div>
                ))}
              </div>
            )}

            {/* SCAN OUTPUT TAB */}
            {view === 'scan' && (
              <div ref={scanRef} style={{ flex:1, overflowY:'auto', padding:14, fontFamily:'monospace', fontSize:10, lineHeight:1.7 }}>
                {scanLines.length === 0 ? (
                  <div style={{ color:'#1a2a3a', paddingTop:40, textAlign:'center' }}>
                    <div style={{ fontSize:32, marginBottom:10 }}>🐳</div>
                    <div style={{ color:'#2a3a4a', fontSize:11 }}>
                      {diag.sandboxRunning ? 'Choose a quick scan below or type a custom command ↓' : 'Start the sandbox first, then scan'}
                    </div>
                  </div>
                ) : scanLines.map((l,i) => {
                  const isCmd    = l.type === 'cmd';
                  const isOpen   = l.type === 'open';
                  const isVuln   = l.type === 'vuln';
                  const isHead   = l.type === 'head';
                  const isTh     = l.type === 'th';
                  const isDone   = l.type === 'done';
                  const isClosed = l.type === 'closed';
                  const isScript = l.type === 'script';
                  const rowBg = isOpen ? '#001a0a' : isVuln ? '#1a0005' : isCmd ? '#0a0d18' : isHead ? '#00111a' : 'transparent';
                  const rowBorder = isOpen ? `1px solid ${GREEN}33` : isVuln ? `1px solid ${RED}33` : isHead ? `1px solid ${CYAN}22` : 'none';
                  const textColor = isOpen ? GREEN : isVuln ? RED : isHead ? CYAN : isTh ? '#445566' : isDone ? GREEN : isClosed ? '#ff6644' : isCmd ? '#ffd740' : isScript ? '#bb88ff' : lc(l.type);
                  const badgeColors = { OPEN:'#00ff88', CLOSED:'#ff6644', TARGET:'#00cfff', UP:'#00ff88', DONE:'#00ff88', VULN:'#ff4466', NOTE:'#ffaa00', ERR:'#ff4466', RUN:'#ffd740' };
                  return (
                    <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:8, padding:'1px 6px', borderRadius:3, background:rowBg, border:rowBorder, marginBottom: isHead||isDone ? 2 : 0 }}>
                      <span style={{ color:'#1a2840', fontSize:7, flexShrink:0, paddingTop:3, minWidth:52 }}>{l.ts}</span>
                      {l.badge && <span style={{ fontSize:7, color:badgeColors[l.badge]||CYAN, background:(badgeColors[l.badge]||CYAN)+'18', border:`1px solid ${(badgeColors[l.badge]||CYAN)}44`, borderRadius:2, padding:'1px 4px', flexShrink:0, marginTop:2, letterSpacing:1, fontWeight:700 }}>{l.badge}</span>}
                      <span style={{ color:textColor, wordBreak:'break-all', paddingLeft: isCmd?4:0, borderLeft: isCmd?`2px solid #ffd74066`:isScript?`2px solid #bb88ff44`:'' }}>{l.text}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── SCAN CONTROLS — always visible at bottom of right panel ── */}
            <div style={{ borderTop:`1px solid ${BORDER}`, background:BG3, padding:'10px 14px', display:'flex', flexDirection:'column', gap:8 }}>
              {/* Target + Quick Scans row */}
              <div style={{ display:'flex', gap:8, alignItems:'flex-start', flexWrap:'wrap' }}>
                <div style={{ display:'flex', flexDirection:'column', gap:4, minWidth:160 }}>
                  <div style={{ fontSize:8, color:'#334455', letterSpacing:2 }}>TARGET</div>
                  <input value={target} onChange={e=>setTarget(e.target.value)} placeholder="192.168.1.1"
                    style={{ background:BG, border:`1px solid ${BORDER}`, color:'#c8d8e8', padding:'5px 8px', borderRadius:4, fontSize:11, fontFamily:'monospace', outline:'none', width:160 }} />
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:4, flex:1 }}>
                  <div style={{ fontSize:8, color:'#334455', letterSpacing:2 }}>QUICK SCANS</div>
                  <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
                    {QUICK_SCANS.map(s => (
                      <button key={s.label} onClick={()=>{ runScan(s.cmd(target)); setView('scan'); }} disabled={!diag.sandboxRunning||scanRunning}
                        style={{ background:'#040810', border:`1px solid ${diag.sandboxRunning?BORDER+'cc':BORDER+'44'}`, color:diag.sandboxRunning?'#c8d8e8':'#2a3a4a', padding:'4px 8px', borderRadius:4, cursor:diag.sandboxRunning?'pointer':'not-allowed', fontSize:9, fontFamily:'monospace', whiteSpace:'nowrap' }}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Custom command textarea + run */}
              <div style={{ display:'flex', gap:8, alignItems:'flex-end' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:8, color:'#334455', letterSpacing:2, marginBottom:3 }}>CUSTOM COMMAND</div>
                  <textarea value={customCmd} onChange={e=>setCustomCmd(e.target.value)}
                    placeholder="nmap -sV -p 80,443 192.168.1.1   (Ctrl+Enter to run)"
                    rows={2}
                    style={{ width:'100%', boxSizing:'border-box', background:BG, border:`1px solid ${diag.sandboxRunning?CYAN+'44':BORDER}`, color:'#c8d8e8', padding:'6px 10px', borderRadius:4, fontSize:11, fontFamily:'monospace', outline:'none', resize:'vertical', lineHeight:1.5 }}
                    onKeyDown={e=>{ if(e.key==='Enter'&&e.ctrlKey&&customCmd){ e.preventDefault(); runScan(customCmd); setView('scan'); }}}
                  />
                </div>
                <button onClick={()=>{ if(customCmd){ runScan(customCmd); setView('scan'); }}}
                  disabled={!diag.sandboxRunning||scanRunning||!customCmd}
                  style={{ padding:'10px 18px', background: diag.sandboxRunning&&customCmd?`linear-gradient(135deg,#003310,#005522)`:'#040810', border:`2px solid ${diag.sandboxRunning&&customCmd?GREEN+'88':'#1a2840'}`, color: diag.sandboxRunning&&customCmd?GREEN:'#2a3a4a', borderRadius:6, cursor: diag.sandboxRunning&&customCmd?'pointer':'not-allowed', fontSize:13, fontFamily:'monospace', fontWeight:700, whiteSpace:'nowrap', transition:'all 0.2s', marginBottom:2 }}>
                  ▶ RUN
                </button>
              </div>

              {/* Footer info */}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:8, color:'#1a2840', fontFamily:'monospace' }}>⚠️ Only scan systems you own · Tools: nmap · nikto · dig · curl · whatweb</span>
                {scanRunning && <span style={{ fontSize:9, color:CYAN }}>⏳ Scan running...</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

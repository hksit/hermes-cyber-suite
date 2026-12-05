/**
 * SandboxManager.js
 * 4 setup buttons — click each one, it runs automatically.
 * After Step 4, START SANDBOX just works forever.
 */

import React, { useState, useEffect, useRef } from 'react';

// ── API base URLs — read from localStorage so Windows/Mac users
//    can point to their remote Kali VPS instead of 127.0.0.1
function getApiBase() {
  try {
    const saved = localStorage.getItem('hermes_api_host');
    if (saved) return saved.replace(/\/$/, '');
  } catch(e) {}
  return 'http://127.0.0.1';
}
const SANDBOX_API  = `${getApiBase()}:7788`;
const SETUP_API    = `${getApiBase()}:7790`;
const BG = '#080b14', BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';
const GREEN = '#00ff88', CYAN = '#00cfff', ORANGE = '#ffaa00', RED = '#ff4466';

const QUICK_SCANS = [
  { label: '🔍 Nmap Quick Scan',   cmd: t => `nmap -sV -F ${t}`,            tag: 'RECON' },
  { label: '🛡️  Nmap Vuln Scripts', cmd: t => `nmap -sV --script vuln ${t}`, tag: 'VULN'  },
  { label: '🌐 Subfinder',         cmd: t => `subfinder -d ${t}`,           tag: 'RECON' },
  { label: '🕵️  WhatWeb',          cmd: t => `whatweb ${t}`,                tag: 'WEB'   },
  { label: '🔥 Nikto Web Scan',    cmd: t => `nikto -h ${t}`,               tag: 'WEB'   },
  { label: '📡 DNS Recon',         cmd: t => `dnsrecon -d ${t}`,            tag: 'RECON' },
];

// Step states: 'idle' | 'running' | 'done' | 'error'
const STEPS = [
  { id: 'node',    icon: '1️⃣', label: 'Install Node.js',      color: CYAN   },
  { id: 'docker',  icon: '2️⃣', label: 'Install Docker',       color: CYAN   },
  { id: 'apis',    icon: '3️⃣', label: 'Start APIs',           color: GREEN  },
  { id: 'autostart',icon:'4️⃣', label: 'Auto-start on Boot',   color: ORANGE },
];

export default function SandboxManager({ onClose }) {
  const [sandboxStatus, setSandboxStatus] = useState(null);
  const [loading, setLoading]             = useState(true);
  const [stepState, setStepState]         = useState({ node:'idle', docker:'idle', apis:'idle', autostart:'idle' });
  const [activeStep, setActiveStep]       = useState(null);  // which step is streaming
  const [setupOutput, setSetupOutput]     = useState([]);     // setup terminal lines
  const [scanOutput, setScanOutput]       = useState([]);     // scan terminal lines
  const [running, setRunning]             = useState(false);
  const [target, setTarget]               = useState('localhost');
  const [customCmd, setCustomCmd]         = useState('');
  const setupRef = useRef(null);
  const scanRef  = useRef(null);

  const isOnline  = sandboxStatus?.available === true;
  const isOffline = !loading && sandboxStatus?.status === 'api_offline';

  // ── Poll sandbox status ──────────────────────────────────
  const checkStatus = async () => {
    try {
      const r = await fetch(`${SANDBOX_API}/status`, { signal: AbortSignal.timeout(3000) });
      setSandboxStatus(await r.json());
    } catch {
      setSandboxStatus({ available: false, status: 'api_offline' });
    }
    setLoading(false);
  };

  useEffect(() => {
    checkStatus();
    const iv = setInterval(checkStatus, 8000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => { if (setupRef.current) setupRef.current.scrollTop = setupRef.current.scrollHeight; }, [setupOutput]);
  useEffect(() => { if (scanRef.current)  scanRef.current.scrollTop  = scanRef.current.scrollHeight;  }, [scanOutput]);

  const addSetup = (text, type = 'info') => setSetupOutput(o => [...o, { text, type, ts: new Date().toLocaleTimeString() }]);
  const addScan  = (text, type = 'info') => setScanOutput(o  => [...o, { text, type, ts: new Date().toLocaleTimeString() }]);

  // ── Run a setup step via setup-api.js (SSE stream) ──────
  const runStep = async (stepId) => {
    if (stepState[stepId] === 'running') return;
    setActiveStep(stepId);
    setStepState(s => ({ ...s, [stepId]: 'running' }));
    setSetupOutput([]);

    const stepLabel = STEPS.find(s => s.id === stepId)?.label;
    addSetup(`▶ Running: ${stepLabel}`, 'head');
    addSetup('', 'info');

    // Map step → endpoint on the setup-api
    const endpoint = {
      node:      '/install-node',
      docker:    '/install-docker',
      apis:      '/start-apis',
      autostart: '/install-service',
    }[stepId];

    try {
      const res = await fetch(`${SETUP_API}${endpoint}`, {
        method: 'POST',
        signal: AbortSignal.timeout(180000), // 3 min
      });

      if (!res.ok && !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      // Stream SSE output
      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let success = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        decoder.decode(value).split('\n').filter(l => l.startsWith('data: ')).forEach(l => {
          try {
            const d = JSON.parse(l.slice(6));
            if (d.type === 'line')    addSetup(d.text, d.level || 'out');
            if (d.type === 'success') { success = true; addSetup(d.text || '✅ Done', 'ok'); }
            if (d.type === 'error')   addSetup(d.text || '❌ Failed', 'err');
          } catch {}
        });
      }

      setStepState(s => ({ ...s, [stepId]: success ? 'done' : 'error' }));
      if (stepId === 'apis') checkStatus(); // refresh after APIs start

    } catch (e) {
      // Setup API not running yet — show fallback install hint
      addSetup('', 'info');
      addSetup('⚠  Setup service not found on port 7790', 'err');
      addSetup('', 'info');
      addSetup('Run this ONE time in your terminal to enable all buttons:', 'info');
      addSetup('', 'info');
      addSetup('  cd ~/hermes-cyber-suite && sudo bash install.sh', 'cmd');
      addSetup('', 'info');
      addSetup('After that, all 4 buttons work automatically.', 'ok');
      setStepState(s => ({ ...s, [stepId]: 'error' }));
    }

    setActiveStep(null);
  };

  // ── Start Docker container (after APIs are running) ──────
  const startContainer = async () => {
    addSetup('▶ Starting Docker container...', 'head');
    addSetup('[*] First run pulls Kali image — 2–3 min on slow internet', 'warn');
    try {
      await fetch(`${SANDBOX_API}/start`, { method: 'POST', signal: AbortSignal.timeout(10000) });
      addSetup('[*] Start sent — waiting for container...', 'info');
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const r = await fetch(`${SANDBOX_API}/status`, { signal: AbortSignal.timeout(3000) });
          const s = await r.json();
          setSandboxStatus(s);
          if (s.available) {
            clearInterval(poll);
            addSetup('✅ Container running — sandbox ready!', 'ok');
          } else if (attempts > 36) {
            clearInterval(poll);
            addSetup('[!] Timeout — try Stop then Start again', 'err');
          } else {
            addSetup(`[*] Waiting... (${attempts * 5}s)`, 'dim');
          }
        } catch {}
      }, 5000);
    } catch (e) {
      addSetup('[!] Could not reach Sandbox API — run Step 3 first', 'err');
    }
  };

  // ── Run scan ─────────────────────────────────────────────
  const runScan = async (cmd) => {
    if (!isOnline || running || !cmd) return;
    setRunning(true);
    addScan(`$ ${cmd}`, 'cmd');
    addScan('Running in isolated container 🛡️', 'ok');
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
            if (d.type === 'line') addScan(d.line, 'out');
            if (d.type === 'done') { addScan(`✅ Done (exit ${d.code})`, 'ok'); addScan('Host PC unaffected.', 'dim'); }
          } catch {}
        });
      }
    } catch (e) { addScan(`[!] ${e.message}`, 'err'); }
    setRunning(false);
  };

  // ── Colours ──────────────────────────────────────────────
  const lineColor = t => ({ head:CYAN, ok:GREEN, err:RED, warn:ORANGE, cmd:'#ffd740', dim:'#334455', out:'#c8d8e8', info:'#778899' }[t] || '#c8d8e8');
  const statusColor = loading ? '#445566' : isOnline ? GREEN : isOffline ? RED : ORANGE;
  const statusText  = loading ? 'CHECKING...' : isOnline ? 'RUNNING ✓' : isOffline ? 'NOT SET UP' : 'STOPPED';

  // Step button appearance
  const stepBtn = (s) => {
    const st = stepState[s.id];
    const isRunningNow = activeStep === s.id;
    const col = st === 'done' ? GREEN : st === 'error' ? RED : st === 'running' ? CYAN : s.color;
    return {
      icon: st === 'done' ? '✅' : st === 'error' ? '❌' : isRunningNow ? '⏳' : s.icon,
      label: isRunningNow ? `Running ${s.label}...` : s.label,
      col,
      disabled: isRunningNow || activeStep !== null,
    };
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.93)', zIndex:2000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:BG2, border:`2px solid ${isOffline?RED+'44':CYAN+'44'}`, borderRadius:12, width:'100%', maxWidth:980, maxHeight:'92vh', display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* ── Header ── */}
        <div style={{ background:BG3, borderBottom:`1px solid ${BORDER}`, padding:'11px 20px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <div style={{ fontSize:13, color:CYAN, fontWeight:700, letterSpacing:2 }}>🛡️ DOCKER SANDBOX — ISOLATED SCAN ENVIRONMENT</div>
            <div style={{ fontSize:9, color:'#334455', marginTop:1 }}>Tools run inside Docker — your host PC is never affected</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ display:'inline-block', width:7, height:7, borderRadius:'50%', background:statusColor, boxShadow:`0 0 8px ${statusColor}` }} />
            <span style={{ fontSize:10, color:statusColor, fontFamily:'monospace' }}>{statusText}</span>
            <button onClick={checkStatus} style={{ background:'transparent', border:`1px solid ${BORDER}`, color:'#445566', padding:'3px 7px', borderRadius:3, cursor:'pointer', fontSize:10 }}>↻</button>
            <button onClick={onClose}    style={{ background:'transparent', border:`1px solid ${BORDER}`, color:'#445566', padding:'4px 10px', borderRadius:4, cursor:'pointer', fontSize:12 }}>✕</button>
          </div>
        </div>

        {/* ── Body: 3 columns ── */}
        <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

          {/* ── Col 1: Setup steps + scan controls ── */}
          <div style={{ width:260, flexShrink:0, borderRight:`1px solid ${BORDER}`, padding:14, overflowY:'auto', display:'flex', flexDirection:'column', gap:10 }}>

            {/* SETUP STEPS */}
            <div style={{ background:'#040c14', border:`1px solid ${CYAN}22`, borderRadius:8, padding:12 }}>
              <div style={{ fontSize:9, color:CYAN+'66', letterSpacing:2, marginBottom:12 }}>SETUP — CLICK EACH BUTTON IN ORDER</div>

              {STEPS.map(s => {
                const b = stepBtn(s);
                return (
                  <button key={s.id} onClick={() => runStep(s.id)} disabled={b.disabled}
                    style={{
                      width:'100%', marginBottom:8, padding:'11px 14px',
                      background: stepState[s.id]==='done' ? '#001a0a' : stepState[s.id]==='error' ? '#1a0005' : '#040810',
                      border:`1px solid ${b.col}${stepState[s.id]==='idle'?'44':'88'}`,
                      color: b.col, borderRadius:6,
                      cursor: b.disabled ? 'not-allowed' : 'pointer',
                      fontSize:12, fontFamily:'monospace', fontWeight:700,
                      textAlign:'left', display:'flex', alignItems:'center', gap:10,
                      opacity: b.disabled && activeStep !== s.id ? 0.6 : 1,
                      transition:'all .2s',
                    }}>
                    <span style={{ fontSize:16 }}>{b.icon}</span>
                    <span>{b.label}</span>
                  </button>
                );
              })}

              <div style={{ fontSize:9, color:'#2a3a4a', lineHeight:1.6, marginTop:4 }}>
                Each button runs automatically — watch the terminal →
              </div>
            </div>

            {/* START CONTAINER (after setup done) */}
            <div style={{ background:'#040810', border:`1px solid ${GREEN}33`, borderRadius:8, padding:12 }}>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:8 }}>SANDBOX CONTAINER</div>
              <button onClick={startContainer} disabled={isOnline || isOffline}
                style={{
                  width:'100%', padding:'10px',
                  background: isOnline ? '#001a0a' : isOffline ? '#0a0005' : `linear-gradient(135deg,#003310,#005522)`,
                  border:`1px solid ${isOnline?GREEN+'44':isOffline?'#1a1020':GREEN}`,
                  color: isOnline ? GREEN+'66' : isOffline ? '#334455' : GREEN,
                  borderRadius:6, cursor:(isOnline||isOffline)?'not-allowed':'pointer',
                  fontSize:12, fontFamily:'monospace', fontWeight:700,
                }}>
                {isOnline ? '✅ SANDBOX RUNNING' : isOffline ? '▶ START SANDBOX  (run setup first ↑)' : '▶ START SANDBOX'}
              </button>
              <button onClick={() => fetch(`${SANDBOX_API}/stop`,{method:'POST'}).then(checkStatus)}
                disabled={isOffline}
                style={{ width:'100%', marginTop:6, padding:'7px', background:'transparent', border:`1px solid #ff446633`, color:isOffline?'#2a1020':RED, borderRadius:5, cursor:isOffline?'not-allowed':'pointer', fontSize:10, fontFamily:'monospace' }}>
                ⏹ STOP SANDBOX
              </button>
            </div>

            {/* Target */}
            <div>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:5 }}>SCAN TARGET</div>
              <input value={target} onChange={e=>setTarget(e.target.value)} placeholder="localhost / 192.168.1.1"
                style={{ width:'100%', boxSizing:'border-box', background:BG, border:`1px solid ${BORDER}`, color:'#c8d8e8', padding:'6px 10px', borderRadius:4, fontSize:11, fontFamily:'monospace' }} />
              <div style={{ fontSize:8, color:'#1a2a3a', marginTop:3 }}>⚠️ Only scan systems you own or have written permission to test</div>
            </div>

            {/* Quick scans */}
            <div>
              <div style={{ fontSize:9, color:'#334455', letterSpacing:2, marginBottom:5 }}>QUICK SCANS</div>
              {QUICK_SCANS.map(s => (
                <button key={s.label} onClick={()=>runScan(s.cmd(target))} disabled={!isOnline||running}
                  style={{ width:'100%', marginBottom:3, background:'#040810', border:`1px solid ${BORDER}`, color:isOnline?'#c8d8e8':'#2a3a4a', padding:'5px 10px', borderRadius:4, cursor:isOnline?'pointer':'not-allowed', fontSize:9, fontFamily:'monospace', textAlign:'left', display:'flex', justifyContent:'space-between' }}>
                  <span>{s.label}</span><span style={{ fontSize:8, color:'#334455' }}>{s.tag}</span>
                </button>
              ))}
              <input value={customCmd} onChange={e=>setCustomCmd(e.target.value)} placeholder="custom command..."
                style={{ width:'100%', boxSizing:'border-box', background:BG, border:`1px solid ${BORDER}`, color:'#c8d8e8', padding:'5px 10px', borderRadius:4, fontSize:10, fontFamily:'monospace', marginTop:4 }}
                onKeyDown={e=>{if(e.key==='Enter'&&customCmd)runScan(customCmd);}} />
            </div>
          </div>

          {/* ── Col 2: Setup terminal ── */}
          <div style={{ width:340, borderRight:`1px solid ${BORDER}`, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <div style={{ padding:'7px 12px', borderBottom:`1px solid ${BORDER}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <span style={{ fontSize:9, color: activeStep ? CYAN : '#334455', fontFamily:'monospace', letterSpacing:1 }}>
                {activeStep ? `RUNNING STEP...` : 'SETUP OUTPUT'}
              </span>
              <button onClick={()=>setSetupOutput([])} style={{ background:'transparent', border:'none', color:'#334455', cursor:'pointer', fontSize:9 }}>CLEAR</button>
            </div>
            <div ref={setupRef} style={{ flex:1, overflowY:'auto', padding:12, fontFamily:'monospace', fontSize:10, lineHeight:1.8 }}>
              {setupOutput.length === 0 && (
                <div style={{ color:'#1a2a3a', paddingTop:30, textAlign:'center' }}>
                  <div style={{ fontSize:28, marginBottom:10 }}>🔧</div>
                  <div style={{ color:'#2a3a4a', fontSize:11 }}>Click a setup button</div>
                  <div style={{ color:'#1a2a3a', fontSize:9, marginTop:4 }}>Output appears here automatically</div>
                </div>
              )}
              {setupOutput.map((l,i) => (
                <div key={i} style={{ color:lineColor(l.type), display:'flex', gap:8 }}>
                  {l.type!=='dim' && <span style={{ color:'#1a2840', fontSize:8, flexShrink:0 }}>{l.ts}</span>}
                  <span style={{ wordBreak:'break-all', paddingLeft:l.type==='cmd'?6:0, borderLeft:l.type==='cmd'?`2px solid ${ORANGE}`:'' }}>{l.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Col 3: Scan terminal ── */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <div style={{ padding:'7px 12px', borderBottom:`1px solid ${BORDER}`, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                {running && <span style={{ display:'inline-block', width:6, height:6, borderRadius:'50%', background:CYAN, boxShadow:`0 0 6px ${CYAN}` }} />}
                <span style={{ fontSize:9, color:running?CYAN:'#334455', fontFamily:'monospace', letterSpacing:1 }}>{running?'SCAN RUNNING...':'SCAN OUTPUT'}</span>
              </div>
              <button onClick={()=>setScanOutput([])} style={{ background:'transparent', border:'none', color:'#334455', cursor:'pointer', fontSize:9 }}>CLEAR</button>
            </div>
            <div ref={scanRef} style={{ flex:1, overflowY:'auto', padding:12, fontFamily:'monospace', fontSize:10, lineHeight:1.8 }}>
              {scanOutput.length === 0 && (
                <div style={{ color:'#1a2a3a', paddingTop:30, textAlign:'center' }}>
                  <div style={{ fontSize:28, marginBottom:10 }}>🐳</div>
                  <div style={{ color:'#2a3a4a', fontSize:11 }}>
                    {isOnline ? 'Choose a scan from the left ←' : 'Complete setup first, then start sandbox'}
                  </div>
                </div>
              )}
              {scanOutput.map((l,i) => (
                <div key={i} style={{ color:lineColor(l.type), display:'flex', gap:8 }}>
                  <span style={{ color:'#1a2840', fontSize:8, flexShrink:0 }}>{l.ts}</span>
                  <span style={{ wordBreak:'break-all' }}>{l.text}</span>
                </div>
              ))}
            </div>
            <div style={{ borderTop:`1px solid ${BORDER}`, padding:'4px 12px', background:BG3 }}>
              <span style={{ fontSize:8, color:'#1a2840', fontFamily:'monospace' }}>Allowed tools: nmap · subfinder · whatweb · nikto · masscan · dnsrecon · amass · curl</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

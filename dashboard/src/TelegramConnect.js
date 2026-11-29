/**
 * Hermes Agent — Telegram Bot Connector
 * Each student connects their own personal Telegram bot.
 * No shared server — messages go directly from the browser to Telegram's API.
 *
 * HOW IT WORKS:
 *   Student creates a free bot with @BotFather → gets a Token
 *   Student sends /start to their bot → gets their Chat ID
 *   Student pastes both into this panel → Done ✓
 *   Hermes sends alerts, CVEs, lab completions straight to their Telegram
 */

import React, { useState, useEffect } from 'react';

const BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';
const STORAGE_KEY = 'hermes_telegram';

// ── Telegram API helpers ──────────────────────────────────────────
export function loadTelegramConfig() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
  catch { return null; }
}

export function saveTelegramConfig(cfg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export async function sendTelegram(text, parseMode = 'HTML') {
  const cfg = loadTelegramConfig();
  if (!cfg?.token || !cfg?.chatId || !cfg?.enabled) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text,
        parse_mode: parseMode,
        disable_web_page_preview: true,
      }),
    });
    return res.ok;
  } catch { return false; }
}

// Pre-built message templates
export const TG = {
  labStart: (lab, unit) =>
    `🔬 <b>Lab Started</b>\n📚 ${lab}\n🎓 Unit: ${unit}\n⏰ ${new Date().toLocaleTimeString()}\n\n<i>Good luck! Remember — only test systems you own or have written authorisation to test.</i>`,

  labDone: (lab, unit, duration) =>
    `✅ <b>Lab Complete!</b>\n📚 ${lab}\n🎓 Unit: ${unit}\n⏱ Duration: ${duration}\n\n<b>Well done!</b> Add your findings to the Report Generator.`,

  toolInstalled: (toolName) =>
    `🔧 <b>Tool Installed</b>\n⚙️ ${toolName} is ready\n⏰ ${new Date().toLocaleTimeString()}`,

  cveAlert: (id, score, desc) =>
    `🚨 <b>Critical CVE Alert</b>\n🆔 <code>${id}</code>\n📊 CVSS: <b>${score}</b>\n📝 ${desc.slice(0, 120)}...\n\n🔗 <a href="https://nvd.nist.gov/vuln/detail/${id}">View on NVD ↗</a>`,

  reportReady: (target, findings) =>
    `📋 <b>Pentest Report Ready</b>\n🎯 Target: ${target}\n🔍 Findings: ${findings}\n⏰ ${new Date().toLocaleTimeString()}\n\n<i>Download from the Hermes dashboard.</i>`,

  updateDone: (cveCount, kevCount) =>
    `🔄 <b>System Updated</b>\n🛡 ${cveCount} critical CVEs loaded\n⚠️ ${kevCount} CISA KEVs active\n⏰ ${new Date().toLocaleTimeString()}`,

  aiAnswer: (question, answer) =>
    `🧠 <b>Hermes AI Answer</b>\n\n<b>Q:</b> ${question.slice(0, 100)}\n\n<b>A:</b> ${answer.slice(0, 500)}${answer.length > 500 ? '...' : ''}`,

  customAlert: (msg) =>
    `⚡ <b>Hermes Alert</b>\n${msg}\n⏰ ${new Date().toLocaleTimeString()}`,

  scanComplete: (tool, target, findings, warnings, topLines) => {
    const sev = findings === 0 && warnings === 0 ? '🟢 CLEAN'
      : warnings > 0 && findings === 0 ? '🟡 WARNINGS'
      : findings > 0 ? '🔴 FINDINGS' : '🟢 CLEAN';
    const top = topLines.slice(0, 4).map(l => `  <code>${l.replace(/</g,'&lt;').slice(0,80)}</code>`).join('\n');
    return `🔍 <b>Scan Complete — ${tool}</b>\n🎯 Target: <code>${target}</code>\n📊 Status: ${sev}\n✅ Findings: <b>${findings}</b>  ⚠️ Warnings: <b>${warnings}</b>\n\n<b>Key results:</b>\n${top || '  <i>No notable findings</i>'}\n\n⏰ ${new Date().toLocaleTimeString()} · Hermes Cyber Suite`;
  },
};

// ── Setup Guide Component ─────────────────────────────────────────
function SetupGuide() {
  const steps = [
    {
      num: '01',
      title: 'Create your bot',
      icon: '🤖',
      content: (
        <span>
          Open Telegram → search <code style={{background:'#060810',padding:'1px 6px',borderRadius:3,color:'#00cfff'}}>@BotFather</code> → send <code style={{background:'#060810',padding:'1px 6px',borderRadius:3,color:'#00ff88'}}>/newbot</code> → follow prompts → copy your <strong>Bot Token</strong>
        </span>
      ),
    },
    {
      num: '02',
      title: 'Get your Chat ID',
      icon: '💬',
      content: (
        <span>
          Open your new bot in Telegram → send <code style={{background:'#060810',padding:'1px 6px',borderRadius:3,color:'#00ff88'}}>/start</code> → then visit:<br/>
          <code style={{background:'#060810',padding:'2px 8px',borderRadius:3,color:'#00cfff',fontSize:10}}>https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code><br/>
          Find <code style={{background:'#060810',padding:'1px 5px',borderRadius:3,color:'#ff88cc'}}>"chat":{"{"}"id": 123456789{"}"}</code> — that number is your Chat ID
        </span>
      ),
    },
    {
      num: '03',
      title: 'Paste both below',
      icon: '📋',
      content: 'Enter your Bot Token and Chat ID in the fields below, then click TEST to verify the connection.',
    },
  ];

  return (
    <div style={{marginBottom:16}}>
      <div style={{fontSize:11,color:'#445566',fontFamily:'monospace',letterSpacing:1,marginBottom:10}}>SETUP GUIDE — 3 STEPS</div>
      {steps.map(s => (
        <div key={s.num} style={{display:'flex',gap:12,marginBottom:10,alignItems:'flex-start'}}>
          <div style={{minWidth:28,height:28,background:'#001520',border:'1px solid #00cfff44',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,color:'#00cfff',fontFamily:'monospace',fontWeight:700,flexShrink:0}}>
            {s.num}
          </div>
          <div style={{flex:1}}>
            <div style={{fontSize:11,color:'#ddeeff',fontFamily:'monospace',fontWeight:700,marginBottom:3}}>{s.icon} {s.title}</div>
            <div style={{fontSize:11,color:'#556677',lineHeight:1.7}}>{s.content}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Telegram Panel ───────────────────────────────────────────
export default function TelegramConnect({ onClose }) {
  const [cfg, setCfg] = useState(() => loadTelegramConfig() || { token: '', chatId: '', enabled: false, name: '' });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [sending, setSending] = useState(null); // which demo button is sending
  const [showToken, setShowToken] = useState(false);
  const [showGuide, setShowGuide] = useState(!loadTelegramConfig()?.token);

  const save = (patch) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    saveTelegramConfig(next);
  };

  const testConnection = async () => {
    if (!cfg.token || !cfg.chatId) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.chatId,
          text: `✅ <b>Hermes Agent Connected!</b>\n\n🔗 Your Telegram is now linked to the Hermes Cybersecurity Control Center.\n\n🎓 You'll receive:\n• Lab start/complete notifications\n• Critical CVE alerts\n• Tool installation updates\n• AI Assistant answers\n• System update confirmations\n\n⏰ Connected at: ${new Date().toLocaleString()}\n\n<i>Hermes Agent — TAFE Certificate IV Cyber Security</i>`,
          parse_mode: 'HTML',
        }),
      });
      if (res.ok) {
        setTestResult({ ok: true, msg: '✓ Message sent! Check your Telegram.' });
        save({ enabled: true });
      } else {
        const err = await res.json();
        setTestResult({ ok: false, msg: err.description || `HTTP ${res.status}` });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: e.message });
    } finally {
      setTesting(false);
    }
  };

  const sendDemo = async (type) => {
    setSending(type);
    let msg = '';
    if (type === 'cve')    msg = TG.cveAlert('CVE-2024-12345', '9.8', 'Remote code execution vulnerability in Apache HTTP Server allowing unauthenticated attackers to execute arbitrary commands');
    if (type === 'lab')    msg = TG.labDone('Lab 2: Metasploit Vulnerability Assessment', 'VU23215', '42 min');
    if (type === 'report') msg = TG.reportReady('192.168.1.100 (DVWA)', '5 findings (1 CRITICAL, 2 HIGH)');
    if (type === 'update') msg = TG.updateDone(12, 847);
    await sendTelegram(msg);
    setTimeout(() => setSending(null), 1500);
  };

  const isConfigured = cfg.token && cfg.chatId;

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.88)',zIndex:1200,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{background:BG2,border:`1px solid #2aabee44`,borderRadius:12,width:'100%',maxWidth:620,maxHeight:'90vh',display:'flex',flexDirection:'column',overflow:'hidden'}}>

        {/* Header */}
        <div style={{background:'#080c18',borderBottom:`1px solid ${BORDER}`,padding:'14px 20px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{color:'#2aabee',fontFamily:'monospace',fontWeight:700,fontSize:14,letterSpacing:2,display:'flex',alignItems:'center',gap:8}}>
              <span style={{fontSize:20}}>✈️</span> TELEGRAM CONNECT
            </div>
            <div style={{color:'#445566',fontFamily:'monospace',fontSize:9,marginTop:2}}>
              Connect your personal Telegram — receive alerts, CVEs &amp; lab notifications anywhere
            </div>
          </div>
          <button onClick={onClose} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#445566',padding:'5px 10px',borderRadius:4,cursor:'pointer',fontSize:13}}>✕</button>
        </div>

        {/* Status bar */}
        <div style={{padding:'8px 20px',borderBottom:`1px solid ${BORDER}`,background:'#070a12',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,fontSize:11,fontFamily:'monospace'}}>
            <div style={{width:8,height:8,borderRadius:'50%',background:cfg.enabled?'#2aabee':'#334455',boxShadow:cfg.enabled?'0 0 6px #2aabee':''}}/>
            <span style={{color:cfg.enabled?'#2aabee':'#445566'}}>
              {cfg.enabled ? `Connected${cfg.name ? ` — @${cfg.name}` : ''}` : 'Not connected'}
            </span>
          </div>
          {cfg.enabled && (
            <button onClick={()=>save({enabled:false})} style={{background:'transparent',border:'1px solid #ff444433',color:'#ff5252',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>
              DISCONNECT
            </button>
          )}
        </div>

        <div style={{flex:1,overflowY:'auto',padding:'16px 20px'}}>

          {/* Setup guide toggle */}
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
            <div style={{fontSize:11,color:'#445566',fontFamily:'monospace',letterSpacing:1}}>
              {isConfigured ? '✓ BOT CONFIGURED' : '📋 HOW TO SET UP'}
            </div>
            <button onClick={()=>setShowGuide(g=>!g)} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#445566',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>
              {showGuide ? 'HIDE GUIDE ▲' : 'SHOW GUIDE ▼'}
            </button>
          </div>

          {showGuide && <SetupGuide />}

          {/* Token input */}
          <div style={{marginBottom:12}}>
            <div style={{fontSize:9,color:'#334455',fontFamily:'monospace',letterSpacing:1,marginBottom:4}}>BOT TOKEN (from @BotFather)</div>
            <div style={{display:'flex',gap:6}}>
              <input
                type={showToken ? 'text' : 'password'}
                value={cfg.token}
                onChange={e => save({ token: e.target.value.trim(), enabled: false })}
                placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz"
                style={{flex:1,background:'#060810',border:`1px solid ${cfg.token?'#2aabee44':BORDER}`,color:'#c8d8e8',padding:'8px 12px',borderRadius:4,fontSize:11,fontFamily:'monospace'}}
              />
              <button onClick={()=>setShowToken(s=>!s)} style={{background:BG3,border:`1px solid ${BORDER}`,color:'#445566',padding:'6px 10px',borderRadius:4,cursor:'pointer',fontSize:12}}>
                {showToken ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          {/* Chat ID input */}
          <div style={{marginBottom:12}}>
            <div style={{fontSize:9,color:'#334455',fontFamily:'monospace',letterSpacing:1,marginBottom:4}}>CHAT ID (your personal ID)</div>
            <input
              type="text"
              value={cfg.chatId}
              onChange={e => save({ chatId: e.target.value.trim(), enabled: false })}
              placeholder="123456789"
              style={{width:'100%',background:'#060810',border:`1px solid ${cfg.chatId?'#2aabee44':BORDER}`,color:'#c8d8e8',padding:'8px 12px',borderRadius:4,fontSize:11,fontFamily:'monospace'}}
            />
          </div>

          {/* Bot name (optional) */}
          <div style={{marginBottom:16}}>
            <div style={{fontSize:9,color:'#334455',fontFamily:'monospace',letterSpacing:1,marginBottom:4}}>YOUR NAME / STUDENT ID (optional — shown in alerts)</div>
            <input
              type="text"
              value={cfg.name}
              onChange={e => save({ name: e.target.value })}
              placeholder="e.g. Alex or S12345"
              style={{width:'100%',background:'#060810',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'8px 12px',borderRadius:4,fontSize:11,fontFamily:'monospace'}}
            />
          </div>

          {/* Test button */}
          <button
            onClick={testConnection}
            disabled={!cfg.token || !cfg.chatId || testing}
            style={{
              width:'100%',padding:'10px',borderRadius:6,cursor:!cfg.token||!cfg.chatId?'default':'pointer',
              background:!cfg.token||!cfg.chatId?BG3:'linear-gradient(135deg,#2aabee33,#2aabee11)',
              border:`1px solid ${!cfg.token||!cfg.chatId?BORDER:'#2aabee'}`,
              color:!cfg.token||!cfg.chatId?'#334455':'#2aabee',
              fontFamily:'monospace',fontWeight:700,fontSize:12,letterSpacing:1,marginBottom:10,
            }}>
            {testing ? '⟳ TESTING CONNECTION...' : '⚡ TEST &amp; CONNECT'}
          </button>

          {/* Test result */}
          {testResult && (
            <div style={{padding:'8px 12px',borderRadius:6,marginBottom:12,fontSize:11,fontFamily:'monospace',
              background:testResult.ok?'#00ff8808':'#ff525208',
              border:`1px solid ${testResult.ok?'#00ff8830':'#ff525230'}`,
              color:testResult.ok?'#00ff88':'#ff5252',
            }}>
              {testResult.msg}
            </div>
          )}

          {/* Demo notifications — only show when connected */}
          {cfg.enabled && (
            <div style={{borderTop:`1px solid ${BORDER}`,paddingTop:14,marginTop:4}}>
              <div style={{fontSize:11,color:'#445566',fontFamily:'monospace',letterSpacing:1,marginBottom:10}}>SEND TEST NOTIFICATION</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                {[
                  {type:'cve',   icon:'🚨', label:'CVE Alert',      color:'#ff5252'},
                  {type:'lab',   icon:'✅', label:'Lab Complete',    color:'#00ff88'},
                  {type:'report',icon:'📋', label:'Report Ready',    color:'#b39ddb'},
                  {type:'update',icon:'🔄', label:'System Update',   color:'#2aabee'},
                ].map(d => (
                  <button key={d.type} onClick={()=>sendDemo(d.type)} disabled={sending===d.type}
                    style={{padding:'8px',borderRadius:6,cursor:'pointer',fontFamily:'monospace',fontSize:10,letterSpacing:1,
                      background:`${d.color}11`,border:`1px solid ${d.color}44`,color:d.color,
                      display:'flex',alignItems:'center',justifyContent:'center',gap:6,
                      opacity:sending===d.type?0.5:1,
                    }}>
                    {sending===d.type ? '⟳ SENDING...' : `${d.icon} ${d.label}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* What you receive */}
          <div style={{marginTop:16,background:BG3,border:`1px solid #2aabee22`,borderRadius:8,padding:14}}>
            <div style={{fontSize:10,color:'#2aabee',fontFamily:'monospace',letterSpacing:1,marginBottom:8}}>📬 WHAT YOU'LL RECEIVE</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:4}}>
              {[
                ['🚨','Critical CVE alerts'],
                ['⚠️','CISA KEV warnings'],
                ['🔧','Tool install updates'],
                ['✅','Lab completions'],
                ['📋','Report ready alerts'],
                ['🔄','System update done'],
                ['🧠','AI Assistant answers'],
                ['⚡','Custom alerts'],
              ].map(([icon,label]) => (
                <div key={label} style={{fontSize:10,color:'#445566',fontFamily:'monospace',display:'flex',gap:6,alignItems:'center'}}>
                  <span>{icon}</span><span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{borderTop:`1px solid ${BORDER}`,padding:'10px 20px',background:'#070a12',fontSize:9,color:'#334455',fontFamily:'monospace'}}>
          🔒 Bot token stored only in your browser's localStorage — never committed to GitHub or shared.
          &nbsp;|&nbsp; Each student has their own private bot connection.
        </div>
      </div>
    </div>
  );
}

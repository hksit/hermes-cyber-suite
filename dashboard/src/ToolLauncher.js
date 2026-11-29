/**
 * Hermes Agent — Tool Launcher Panel
 * Students enter a target (URL, IP, domain) and get one-click
 * commands for each running tool. Results are shown inline and
 * can be sent straight to the AI Assistant for explanation.
 */
import React, { useState } from 'react';

const BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';

// ── Per-tool quick actions ────────────────────────────────────────
// Each action generates a command string and an AI prompt
const TOOL_ACTIONS = {
  nmap: [
    { label: '🔍 Quick Scan',       color: '#00cfff', cmd: t => `nmap -sV -T4 ${t}`,                    ai: t => `Run nmap -sV -T4 ${t} and explain every open port found, what service is running, and any risks.` },
    { label: '🔒 Full Port Scan',   color: '#ffaa00', cmd: t => `nmap -p- -T4 ${t}`,                   ai: t => `Explain the results of: nmap -p- -T4 ${t}. List all open ports and what attackers could target.` },
    { label: '🛡️ Vuln Scan',        color: '#ff5252', cmd: t => `nmap --script vuln ${t}`,             ai: t => `I ran nmap --script vuln on ${t}. Explain each vulnerability found and how to fix it. Use MITRE ATT&CK IDs where applicable.` },
    { label: '🧩 OS Detection',     color: '#bb88ff', cmd: t => `nmap -O ${t}`,                        ai: t => `Explain what nmap -O tells us about ${t} — what OS, what version, and why that matters for pentesting.` },
  ],
  wireshark: [
    { label: '📡 Capture on eth0',  color: '#ff88cc', cmd: t => `tshark -i eth0 -c 100 host ${t}`,    ai: t => `I captured 100 packets to/from ${t} with tshark. What protocols should I look for and what would be suspicious?` },
    { label: '🔑 Find Passwords',   color: '#ff5252', cmd: t => `tshark -i eth0 -Y "http.request.method == POST" host ${t}`, ai: t => `Show me how to find plaintext passwords in HTTP POST traffic to ${t} using Wireshark/tshark filters.` },
    { label: '📊 HTTP Traffic',     color: '#00cfff', cmd: t => `tshark -i eth0 -Y "http" host ${t}`, ai: t => `Explain how to analyse HTTP traffic to ${t} in Wireshark — what to look for in requests and responses.` },
  ],
  metasploit: [
    { label: '🔎 Search Exploits',  color: '#ff4466', cmd: t => `msfconsole -q -x "search type:exploit ${t}"`,           ai: t => `What Metasploit exploits are available for ${t}? List the most critical ones with their CVEs and MITRE ATT&CK techniques.` },
    { label: '🏴 Run Autopwn',      color: '#ff5252', cmd: t => `msfconsole -q -x "use auxiliary/scanner/portscan/tcp; set RHOSTS ${t}; run"`, ai: t => `Guide me step by step through using Metasploit to test ${t} for vulnerabilities. Include only ethical, authorized testing steps.` },
    { label: '📋 List Payloads',    color: '#ffaa00', cmd: t => `msfconsole -q -x "show payloads"`,                       ai: t => `Explain the different Metasploit payload types (staged, stageless, meterpreter) and when to use each when testing ${t}.` },
  ],
  sqlmap: [
    { label: '💉 Test for SQLi',    color: '#ff4466', cmd: t => `sqlmap -u "${t}" --batch --level=3`,  ai: t => `I am testing ${t} for SQL injection with sqlmap. Explain what SQL injection is, how to interpret sqlmap results, and how to fix vulnerabilities found.` },
    { label: '🗃️ Dump Database',   color: '#ff5252', cmd: t => `sqlmap -u "${t}" --dump --batch`,     ai: t => `Explain what sqlmap --dump does on ${t}, what data it extracts, and why SQL injection is so dangerous for student web apps.` },
    { label: '🔐 Bypass Login',     color: '#ffaa00', cmd: t => `sqlmap -u "${t}/login" --data="user=admin&pass=test" --batch`, ai: t => `Explain how SQLi can bypass login forms like ${t}/login, and demonstrate the fix with parameterised queries.` },
  ],
  burp: [
    { label: '🕷️ Spider Site',      color: '#ffaa00', cmd: t => `# In Burp Suite: Target → Site map → right-click ${t} → Spider this host`, ai: t => `Guide me through spidering ${t} in Burp Suite. What should I look for in the site map to find attack surfaces?` },
    { label: '🔁 Intercept Request',color: '#00cfff', cmd: t => `# In Burp Suite: Turn Intercept ON, browse to ${t}, modify request`, ai: t => `Explain how to intercept and modify HTTP requests to ${t} in Burp Suite, and what parameters to test for injection.` },
    { label: '💥 Intruder Attack',  color: '#ff5252', cmd: t => `# In Burp Suite: Send request to Intruder, set payload position on ${t}`, ai: t => `Explain how to use Burp Intruder to fuzz parameters on ${t} for vulnerabilities like XSS, SQLi, and IDOR.` },
  ],
  subfinder: [
    { label: '🌐 Find Subdomains',  color: '#00cfff', cmd: t => `subfinder -d ${t}`,                  ai: t => `I ran subfinder on ${t}. Explain how subdomain enumeration helps pentesters find attack surfaces and what to do with the results.` },
    { label: '🔗 With DNSX',        color: '#00ff88', cmd: t => `subfinder -d ${t} | dnsx`,           ai: t => `Explain how to use subfinder + dnsx together on ${t} to find live subdomains and what each one might expose.` },
  ],
  whatweb: [
    { label: '🕵️ Fingerprint Site', color: '#00cfff', cmd: t => `whatweb ${t}`,                       ai: t => `I ran whatweb on ${t}. Explain what the technology fingerprinting results mean and what vulnerabilities those technologies might have.` },
    { label: '📋 Aggressive Scan',  color: '#ffaa00', cmd: t => `whatweb -a 3 ${t}`,                  ai: t => `Explain what whatweb aggressive mode (-a 3) reveals about ${t} and how attackers use this information.` },
  ],
  hydra: [
    { label: '🔓 Test SSH Login',   color: '#ff4466', cmd: t => `hydra -l admin -P /usr/share/wordlists/rockyou.txt ssh://${t}`, ai: t => `Explain how Hydra brute-forces SSH on ${t}, what rockyou.txt is, and how to protect against this attack.` },
    { label: '🌐 Test Web Login',   color: '#ff5252', cmd: t => `hydra -l admin -P /usr/share/wordlists/rockyou.txt ${t} http-post-form "/login:user=^USER^&pass=^PASS^:Invalid"`, ai: t => `Guide me through using Hydra to test a web login form at ${t} and explain how rate limiting and account lockout prevent this.` },
  ],
  john: [
    { label: '🔨 Crack Hash',       color: '#ff4466', cmd: t => `john --wordlist=/usr/share/wordlists/rockyou.txt ${t}`,  ai: t => `Explain how John the Ripper cracks password hashes. What hash types does it support and how do salted hashes make cracking harder?` },
    { label: '🔍 Identify Hash',    color: '#ffaa00', cmd: t => `john --list=formats | grep -i ${t}`, ai: t => `Explain the most common password hash formats — MD5, SHA1, bcrypt, NTLM — and which are secure and which are weak.` },
  ],
  aircrack: [
    { label: '📶 Capture Handshake',color: '#bb88ff', cmd: t => `# Monitor mode: airmon-ng start wlan0\n# Capture: airodump-ng wlan0mon --bssid ${t} -c 6 -w capture`, ai: t => `Explain the WPA2 4-way handshake attack process targeting BSSID ${t} — how airodump-ng captures it and how aircrack-ng cracks it.` },
    { label: '🔑 Crack WPA2',       color: '#ff5252', cmd: t => `aircrack-ng capture*.cap -w /usr/share/wordlists/rockyou.txt`,  ai: t => `Explain how to crack a WPA2 handshake with aircrack-ng. What makes a WiFi password strong enough to resist this attack?` },
  ],
  hermes: [
    { label: '🧠 Ask Hermes AI',    color: '#00ff88', cmd: t => `# Talk to AI Assistant about: ${t}`, ai: t => `You are Hermes, an AI security expert. The student wants to investigate: ${t}. Give a step-by-step ethical pentesting plan using MITRE ATT&CK framework.` },
  ],
  docker: [
    { label: '🐳 List Containers',  color: '#00cfff', cmd: () => `docker ps -a`,                      ai: () => `Explain what docker ps -a shows and how Docker containers are used to safely sandbox pentesting tools.` },
    { label: '🛡️ Run Kali Image',   color: '#00ff88', cmd: () => `docker run -it kalilinux/kali-rolling bash`, ai: () => `Explain how to use a Kali Linux Docker container for pentesting labs and what tools come pre-installed.` },
  ],
};

// ── Password strength checker ─────────────────────────────────────
function checkPassword(pw) {
  if (!pw) return null;
  let score = 0;
  const checks = [
    { label: 'At least 8 characters',  pass: pw.length >= 8 },
    { label: 'At least 12 characters', pass: pw.length >= 12 },
    { label: 'Uppercase letters',      pass: /[A-Z]/.test(pw) },
    { label: 'Lowercase letters',      pass: /[a-z]/.test(pw) },
    { label: 'Numbers',                pass: /[0-9]/.test(pw) },
    { label: 'Special characters',     pass: /[^A-Za-z0-9]/.test(pw) },
    { label: 'Not a common word',      pass: !['password','admin','letmein','qwerty','123456','abc123','welcome','monkey','dragon'].includes(pw.toLowerCase()) },
  ];
  score = checks.filter(c => c.pass).length;
  const level = score <= 2 ? 'WEAK' : score <= 4 ? 'MEDIUM' : score <= 5 ? 'STRONG' : 'VERY STRONG';
  const color = score <= 2 ? '#ff5252' : score <= 4 ? '#ffaa00' : score <= 5 ? '#00cfff' : '#00ff88';
  const crack = score <= 2 ? 'Crackable in seconds' : score <= 4 ? 'Crackable in minutes–hours' : score <= 5 ? 'Takes days–months' : 'Takes years or more';
  return { checks, score, level, color, crack };
}

// ── Main Component ────────────────────────────────────────────────
export default function ToolLauncher({ runningTools, onAskAI, onShowAI }) {
  const [target, setTarget] = useState('');
  const [mode, setMode]     = useState('tools'); // tools | password
  const [password, setPw]   = useState('');
  const [showPw, setShowPw] = useState(false);
  const [copied, setCopied] = useState('');

  const hasTarget = target.trim().length > 0;
  const pwResult  = checkPassword(password);

  const copyCmd = (cmd, id) => {
    navigator.clipboard.writeText(cmd).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(''), 2000);
    });
  };

  const askAI = (aiPrompt) => {
    onAskAI(aiPrompt);
    onShowAI();
  };

  // Tools that are running and have actions defined
  const activeTools = runningTools.filter(id => TOOL_ACTIONS[id]);

  return (
    <div style={{ background: BG2, border: `1px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ background: '#080c18', borderBottom: `1px solid ${BORDER}`, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#00cfff', fontFamily: 'monospace', fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>⚡ TOOL LAUNCHER</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['tools', 'password'].map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              padding: '3px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 9,
              fontFamily: 'monospace', letterSpacing: 1,
              background: mode === m ? '#00cfff22' : 'transparent',
              border: `1px solid ${mode === m ? '#00cfff' : '#334455'}`,
              color: mode === m ? '#00cfff' : '#445566',
            }}>
              {m === 'tools' ? '🔧 TOOLS' : '🔐 PASSWORD'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: 14 }}>

        {/* ── TOOLS MODE ── */}
        {mode === 'tools' && (
          <div>
            {/* Target input */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 5 }}>TARGET (URL, IP, or Domain)</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={target}
                  onChange={e => setTarget(e.target.value)}
                  placeholder="e.g. 192.168.1.1  or  example.com  or  https://site.com"
                  style={{
                    flex: 1, background: '#060810',
                    border: `1px solid ${hasTarget ? '#00cfff44' : BORDER}`,
                    color: '#c8d8e8', padding: '8px 12px',
                    borderRadius: 4, fontSize: 11, fontFamily: 'monospace',
                  }}
                  onKeyDown={e => e.key === 'Enter' && e.target.blur()}
                />
                {target && (
                  <button onClick={() => setTarget('')} style={{ background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '6px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>✕</button>
                )}
              </div>
              {!hasTarget && (
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', marginTop: 4 }}>
                  ⚠️ Only test systems you own or have written authorisation to test
                </div>
              )}
            </div>

            {/* No running tools message */}
            {activeTools.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#334455', fontFamily: 'monospace', fontSize: 11 }}>
                No tools running yet — install and start a tool above to see actions here
              </div>
            )}

            {/* Per-tool action blocks */}
            {activeTools.map(toolId => {
              const actions = TOOL_ACTIONS[toolId];
              const tool = { nmap:'🔍 Nmap', wireshark:'📡 Wireshark', metasploit:'💣 Metasploit', sqlmap:'🗄️ SQLMap', burp:'🔥 Burp Suite', subfinder:'🌐 Subfinder', whatweb:'🕵️ WhatWeb', hydra:'🔓 Hydra', john:'🔨 John', aircrack:'📶 Aircrack-ng', hermes:'🧠 Hermes', docker:'🐳 Docker' }[toolId] || toolId;

              return (
                <div key={toolId} style={{ marginBottom: 12, background: BG3, border: `1px solid ${BORDER}`, borderRadius: 6, overflow: 'hidden' }}>
                  <div style={{ padding: '7px 12px', borderBottom: `1px solid ${BORDER}`, fontSize: 10, color: '#c8d8e8', fontFamily: 'monospace', fontWeight: 700 }}>
                    {tool}
                  </div>
                  <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {actions.map((action, i) => {
                      const cmd = action.cmd(target || '<target>');
                      const cmdId = `${toolId}-${i}`;
                      return (
                        <div key={i} style={{ background: '#060810', border: `1px solid ${action.color}22`, borderLeft: `2px solid ${action.color}`, borderRadius: 4, padding: '8px 10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontSize: 11, color: action.color, fontFamily: 'monospace', fontWeight: 700 }}>{action.label}</span>
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button onClick={() => copyCmd(cmd, cmdId)} style={{
                                background: copied === cmdId ? '#00ff8822' : BG3,
                                border: `1px solid ${copied === cmdId ? '#00ff88' : '#334455'}`,
                                color: copied === cmdId ? '#00ff88' : '#445566',
                                padding: '2px 8px', borderRadius: 3, cursor: 'pointer', fontSize: 9, fontFamily: 'monospace',
                              }}>
                                {copied === cmdId ? '✓ COPIED' : '📋 COPY'}
                              </button>
                              <button
                                onClick={() => askAI(action.ai(target || 'the target'))}
                                disabled={!hasTarget}
                                style={{
                                  background: hasTarget ? '#001a2a' : BG3,
                                  border: `1px solid ${hasTarget ? '#00ff8844' : '#334455'}`,
                                  color: hasTarget ? '#00ff88' : '#334455',
                                  padding: '2px 8px', borderRadius: 3,
                                  cursor: hasTarget ? 'pointer' : 'default',
                                  fontSize: 9, fontFamily: 'monospace',
                                }}
                                title={hasTarget ? 'Ask AI to explain this' : 'Enter a target first'}
                              >
                                🧠 ASK AI
                              </button>
                            </div>
                          </div>
                          <code style={{ fontSize: 9, color: '#445566', display: 'block', wordBreak: 'break-all', lineHeight: 1.6 }}>{cmd}</code>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Quick AI prompts even without tools */}
            <div style={{ marginTop: 10, padding: '10px 12px', background: BG3, border: `1px solid #00ff8822`, borderRadius: 6 }}>
              <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 8 }}>🧠 ASK AI DIRECTLY (no tool needed)</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  { label: 'How do I hack a website?', q: `Explain ethically how web application pentesting works. Cover OWASP Top 10, tools used, and what authorisation is needed. TAFE Cert IV context.` },
                  { label: 'What is SQL injection?',   q: `Explain SQL injection for a TAFE cyber security student — what it is, how it works with an example, and how to prevent it.` },
                  { label: 'How to stay anonymous?',  q: `Explain the tools pentesters use to cover their tracks (VPN, Tor, proxychains) and why authorised testers still need to log their activities.` },
                  { label: 'Write a pentest report',  q: `Help me write a professional penetration testing report introduction for a TAFE assignment. Include scope, methodology, and executive summary sections.` },
                  { label: `Check ${target || 'site'} for vulns`, q: `What are the first steps to check ${target || 'a target website'} for security vulnerabilities? List tools and techniques in order.` },
                ].map(({ label, q }) => (
                  <button key={label} onClick={() => askAI(q)} style={{
                    background: '#001a0a', border: '1px solid #00ff8822', color: '#00ff88',
                    padding: '4px 10px', borderRadius: 4, cursor: 'pointer',
                    fontSize: 10, fontFamily: 'monospace',
                  }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── PASSWORD CHECKER MODE ── */}
        {mode === 'password' && (
          <div>
            <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 6 }}>TEST YOUR PASSWORD STRENGTH</div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPw(e.target.value)}
                placeholder="Type a password to test..."
                style={{
                  flex: 1, background: '#060810',
                  border: `1px solid ${pwResult ? pwResult.color + '44' : BORDER}`,
                  color: '#c8d8e8', padding: '8px 12px',
                  borderRadius: 4, fontSize: 12, fontFamily: 'monospace',
                  letterSpacing: showPw ? 'normal' : 3,
                }}
              />
              <button onClick={() => setShowPw(s => !s)} style={{ background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '6px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
                {showPw ? '🙈' : '👁'}
              </button>
            </div>

            {pwResult && (
              <div>
                {/* Strength bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: pwResult.color, fontFamily: 'monospace' }}>{pwResult.level}</span>
                  <span style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace' }}>{pwResult.crack}</span>
                </div>
                <div style={{ height: 6, background: BORDER, borderRadius: 3, marginBottom: 14, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(pwResult.score / 7) * 100}%`, background: pwResult.color, borderRadius: 3, transition: 'width .3s' }} />
                </div>

                {/* Checklist */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
                  {pwResult.checks.map(c => (
                    <div key={c.label} style={{ fontSize: 10, fontFamily: 'monospace', color: c.pass ? '#00ff88' : '#334455', display: 'flex', gap: 6 }}>
                      <span>{c.pass ? '✓' : '✗'}</span>
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>

                {/* Ask AI about this password */}
                <button onClick={() => askAI(`A student is testing a password with these properties: length=${password.length}, has uppercase=${/[A-Z]/.test(password)}, has numbers=${/[0-9]/.test(password)}, has special chars=${/[^A-Za-z0-9]/.test(password)}. The strength checker rated it "${pwResult.level}". Explain WHY this password is ${pwResult.level}, how long it would take to crack with tools like Hashcat or John the Ripper, and give 3 tips to make it stronger.`)}
                  style={{
                    width: '100%', background: '#001a0a', border: '1px solid #00ff8844',
                    color: '#00ff88', padding: '8px', borderRadius: 6,
                    cursor: 'pointer', fontSize: 11, fontFamily: 'monospace', letterSpacing: 1,
                  }}>
                  🧠 ASK AI: Why is this password {pwResult.level.toLowerCase()}?
                </button>

                <div style={{ marginTop: 10, fontSize: 9, color: '#334455', fontFamily: 'monospace', lineHeight: 1.7 }}>
                  ℹ️ This check runs locally in your browser — your password is never sent anywhere.
                </div>
              </div>
            )}

            {!password && (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#334455', fontFamily: 'monospace', fontSize: 10, lineHeight: 1.8 }}>
                Type any password above to see its strength<br />
                Used in TAFE unit VU23215 — Authentication & Credential Security
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

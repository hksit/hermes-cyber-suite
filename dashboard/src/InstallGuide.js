/**
 * Hermes Agent — Installation Guide Modal
 * Shows OS-specific setup instructions (Windows/WSL2, Linux, macOS)
 * with auto-detection and copy-to-clipboard commands.
 */
import React, { useState } from 'react';

const BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';

function CopyCmd({ cmd }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(cmd).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div style={{ position: 'relative', marginBottom: 10 }}>
      <pre style={{
        background: '#060810', border: `1px solid ${BORDER}`, borderRadius: 6,
        padding: '10px 44px 10px 14px', margin: 0,
        fontSize: 11, fontFamily: 'monospace', color: '#c8d8e8',
        whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.7,
      }}>{cmd}</pre>
      <button onClick={copy} style={{
        position: 'absolute', top: 8, right: 8,
        background: copied ? '#00ff8822' : '#0d1525',
        border: `1px solid ${copied ? '#00ff88' : '#334455'}`,
        color: copied ? '#00ff88' : '#445566',
        padding: '3px 8px', borderRadius: 4, cursor: 'pointer',
        fontSize: 9, fontFamily: 'monospace', letterSpacing: 1,
      }}>{copied ? '✓ COPIED' : 'COPY'}</button>
    </div>
  );
}

function Step({ num, title, children }) {
  return (
    <div style={{ display: 'flex', gap: 14, marginBottom: 18 }}>
      <div style={{
        minWidth: 28, height: 28, borderRadius: '50%',
        background: '#001a2a', border: '1px solid #00cfff44',
        color: '#00cfff', fontFamily: 'monospace', fontWeight: 700, fontSize: 12,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>{num}</div>
      <div style={{ flex: 1 }}>
        <div style={{ color: '#c8d8e8', fontWeight: 700, fontSize: 12, marginBottom: 6, fontFamily: 'monospace' }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

function Note({ children, color = '#00cfff' }) {
  return (
    <div style={{
      background: `${color}08`, border: `1px solid ${color}33`,
      borderLeft: `3px solid ${color}`, borderRadius: 6,
      padding: '10px 14px', marginBottom: 14,
      fontSize: 11, color: '#c8d8e8', lineHeight: 1.6, fontFamily: 'monospace',
    }}>{children}</div>
  );
}

const TABS = [
  { id: 'windows', icon: '🪟', label: 'Windows' },
  { id: 'linux',   icon: '🐧', label: 'Linux' },
  { id: 'mac',     icon: '🍎', label: 'macOS' },
];

function detectOS() {
  const ua = navigator.userAgent;
  if (/Windows/.test(ua)) return 'windows';
  if (/Mac/.test(ua)) return 'mac';
  return 'linux';
}

export default function InstallGuide({ onClose }) {
  const [os, setOs] = useState(detectOS);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.88)', zIndex: 1400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: BG2, border: `1px solid #00cfff44`, borderRadius: 12, width: '100%', maxWidth: 680, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ background: '#080c18', borderBottom: `1px solid ${BORDER}`, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#00cfff', fontFamily: 'monospace', fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>
              🚀 INSTALLATION GUIDE
            </div>
            <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 9, marginTop: 2 }}>
              Step-by-step setup for Windows · Linux · macOS
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>

        {/* OS Tabs */}
        <div style={{ display: 'flex', gap: 6, padding: '14px 20px 0', background: '#070a12', borderBottom: `1px solid ${BORDER}` }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setOs(t.id)} style={{
              padding: '8px 16px', borderRadius: '6px 6px 0 0', cursor: 'pointer',
              fontFamily: 'monospace', fontSize: 11, fontWeight: os === t.id ? 700 : 400,
              background: os === t.id ? BG2 : 'transparent',
              border: os === t.id ? `1px solid #00cfff44` : '1px solid transparent',
              borderBottom: os === t.id ? `1px solid ${BG2}` : '1px solid transparent',
              color: os === t.id ? '#00cfff' : '#445566',
              marginBottom: os === t.id ? -1 : 0,
            }}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>

          {/* ══ WINDOWS ══ */}
          {os === 'windows' && (
            <div>
              <Note>
                💡 Hermes runs inside <strong>WSL2</strong> (Windows Subsystem for Linux) — a full Ubuntu environment built into Windows 10 &amp; 11. The dashboard opens in your normal Chrome or Edge browser.
              </Note>

              <Step num={1} title="Enable WSL2 — open PowerShell as Administrator">
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace', marginBottom: 6 }}>
                  Right-click the Start button → <strong style={{ color: '#c8d8e8' }}>Windows PowerShell (Admin)</strong> or <strong style={{ color: '#c8d8e8' }}>Terminal (Admin)</strong>, then run:
                </div>
                <CopyCmd cmd="wsl --install" />
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace' }}>
                  Restart your computer when prompted. Ubuntu will install automatically.
                </div>
                <Note color="#ffd740">
                  🏫 On TAFE lab machines WSL2 is usually already installed. Skip to Step 2 and open <strong>Ubuntu</strong> from the Start Menu.
                </Note>
              </Step>

              <Step num={2} title="Open Ubuntu from the Start Menu">
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace', lineHeight: 1.7 }}>
                  After restarting, search for <strong style={{ color: '#c8d8e8' }}>Ubuntu</strong> in the Start Menu and open it.<br />
                  First time only: create a username and password (e.g. <code style={{ color: '#00ff88' }}>student</code> / <code style={{ color: '#00ff88' }}>student</code>).
                </div>
              </Step>

              <Step num={3} title="Install Node.js and Git">
                <CopyCmd cmd={`curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -\nsudo apt-get install -y nodejs git`} />
              </Step>

              <Step num={4} title="Clone Hermes and launch the dashboard">
                <CopyCmd cmd={`git clone https://github.com/hksit/hermes-cyber-suite.git\ncd hermes-cyber-suite/dashboard\nnpm install\nnpm start`} />
                <Note color="#00ff88">
                  ✅ Open <strong>http://localhost:3000</strong> in Chrome or Edge. Hermes will load!
                </Note>
              </Step>

              <div style={{ background: BG3, border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
                <div style={{ fontSize: 10, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>NEXT TIME — just run this in Ubuntu:</div>
                <CopyCmd cmd="cd hermes-cyber-suite/dashboard && npm start" />
              </div>

              {/* Troubleshooting */}
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 10, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>TROUBLESHOOTING</div>
                {[
                  ['wsl --install not recognised', 'Update Windows — requires Windows 10 v2004+ or Windows 11'],
                  ['Ubuntu not in Start Menu', 'Open Microsoft Store → search "Ubuntu" → Install'],
                  ['Port 3000 already in use', 'Run: npm start -- --port 3001  then open localhost:3001'],
                  ['npm: command not found', 'Re-run the Node.js install command in Step 3'],
                  ['Dashboard not loading', "Don't close the Ubuntu terminal — npm start must keep running"],
                ].map(([prob, fix]) => (
                  <div key={prob} style={{ display: 'flex', gap: 10, marginBottom: 8, fontSize: 10, fontFamily: 'monospace', lineHeight: 1.6 }}>
                    <span style={{ color: '#ff5252', minWidth: 180 }}>✗ {prob}</span>
                    <span style={{ color: '#445566' }}>→ {fix}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══ LINUX ══ */}
          {os === 'linux' && (
            <div>
              <Note>🐧 Linux is the best platform for Hermes — all security tools run natively with no virtualisation overhead.</Note>

              <Step num={1} title="Install Node.js and Git">
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace', marginBottom: 6 }}>Ubuntu / Debian / Kali:</div>
                <CopyCmd cmd="sudo apt update && sudo apt install -y nodejs npm git" />
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace', marginBottom: 6 }}>Fedora / RHEL / Rocky:</div>
                <CopyCmd cmd="sudo dnf install -y nodejs npm git" />
              </Step>

              <Step num={2} title="Clone and launch">
                <CopyCmd cmd={`git clone https://github.com/hksit/hermes-cyber-suite.git\ncd hermes-cyber-suite/dashboard\nnpm install\nnpm start`} />
                <Note color="#00ff88">✅ Open http://localhost:3000 in your browser.</Note>
              </Step>
            </div>
          )}

          {/* ══ MACOS ══ */}
          {os === 'mac' && (
            <div>
              <Note>🍎 macOS works well with Hermes. Most tools are available via Homebrew or Docker.</Note>

              <Step num={1} title="Install Homebrew (if not already installed)">
                <CopyCmd cmd='/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"' />
              </Step>

              <Step num={2} title="Install Node.js and Git">
                <CopyCmd cmd="brew install node git" />
              </Step>

              <Step num={3} title="Clone and launch">
                <CopyCmd cmd={`git clone https://github.com/hksit/hermes-cyber-suite.git\ncd hermes-cyber-suite/dashboard\nnpm install\nnpm start`} />
                <Note color="#00ff88">✅ Open http://localhost:3000 in Safari or Chrome.</Note>
              </Step>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ borderTop: `1px solid ${BORDER}`, padding: '10px 20px', background: '#070a12', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace' }}>
            Full manual: hksit.github.io/hermes-cyber-suite/manual.html
          </div>
          <a href="https://hksit.github.io/hermes-cyber-suite/manual.html#installation" target="_blank" rel="noreferrer"
            style={{ fontSize: 9, color: '#445566', fontFamily: 'monospace', textDecoration: 'none' }}>
            Open full manual ↗
          </a>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';

const BG   = '#080b14';
const CYAN  = '#00cfff';
const GREEN = '#00ff88';
const BORDER = '#1a2840';

export default function WelcomeScreen({ onDone }) {
  const [name, setName] = useState('');
  const [step, setStep] = useState(0); // 0=intro, 1=name, 2=ready
  const [typed, setTyped] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  const INTRO = 'Welcome to Hermes Cyber Suite — your cybersecurity training platform.';

  // Typewriter effect for intro text
  useEffect(() => {
    if (step !== 0) return;
    setTyped('');
    let i = 0;
    const t = setInterval(() => {
      setTyped(INTRO.slice(0, i + 1));
      i++;
      if (i >= INTRO.length) {
        clearInterval(t);
        setTimeout(() => setStep(1), 600);
      }
    }, 28);
    return () => clearInterval(t);
  }, [step]);

  // Blinking cursor
  useEffect(() => {
    const t = setInterval(() => setShowCursor(c => !c), 500);
    return () => clearInterval(t);
  }, []);

  const handleStart = () => {
    const n = name.trim() || 'Student';
    localStorage.setItem('hermes_student_name', n);
    localStorage.setItem('hermes_welcomed', 'true');
    setStep(2);
    setTimeout(() => onDone(n), 1800);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleStart();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: BG,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: 'monospace', zIndex: 9999,
      transition: 'opacity 0.6s',
      opacity: step === 2 ? 0 : 1,
    }}>

      {/* Animated grid background */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: `
          linear-gradient(${CYAN} 1px, transparent 1px),
          linear-gradient(90deg, ${CYAN} 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        pointerEvents: 'none',
      }} />

      {/* Logo */}
      <div style={{ marginBottom: 32, textAlign: 'center' }}>
        <div style={{
          width: 72, height: 72, margin: '0 auto 16px',
          background: `linear-gradient(135deg, ${GREEN}, ${CYAN})`,
          borderRadius: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 36, boxShadow: `0 0 40px ${GREEN}44`,
        }}>⚡</div>
        <div style={{ fontSize: 11, letterSpacing: 6, color: GREEN, fontWeight: 700 }}>HERMES CYBER SUITE</div>
        <div style={{ fontSize: 8, letterSpacing: 3, color: '#1a2e3e', marginTop: 4 }}>CYBERSECURITY TRAINING PLATFORM</div>
      </div>

      {/* Main card */}
      <div style={{
        width: '100%', maxWidth: 480,
        background: '#050810',
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: '32px 36px',
        boxShadow: `0 0 60px #00cfff11`,
        position: 'relative',
      }}>

        {/* Corner accents */}
        {[['topLeft','0,0,0,8'], ['topRight','0,0,8,0'], ['bottomLeft','8,0,0,0'], ['bottomRight','0,8,0,0']].map(([pos]) => (
          <div key={pos} style={{
            position: 'absolute',
            [pos.includes('top') ? 'top' : 'bottom']: -1,
            [pos.includes('Left') ? 'left' : 'right']: -1,
            width: 12, height: 12,
            borderTop: pos.includes('top') ? `2px solid ${CYAN}` : 'none',
            borderBottom: pos.includes('bottom') ? `2px solid ${CYAN}` : 'none',
            borderLeft: pos.includes('Left') ? `2px solid ${CYAN}` : 'none',
            borderRight: pos.includes('Right') ? `2px solid ${CYAN}` : 'none',
          }} />
        ))}

        {/* Intro text */}
        {step === 0 && (
          <div style={{ color: '#c8d8e8', fontSize: 13, lineHeight: 1.7, minHeight: 48 }}>
            {typed}<span style={{ opacity: showCursor ? 1 : 0, color: CYAN }}>█</span>
          </div>
        )}

        {/* Name input */}
        {step >= 1 && step < 2 && (
          <div>
            <div style={{ color: '#445566', fontSize: 8, letterSpacing: 2, marginBottom: 20 }}>
              STUDENT IDENTIFICATION
            </div>

            <div style={{ color: '#c8d8e8', fontSize: 13, marginBottom: 24, lineHeight: 1.7 }}>
              {INTRO}
            </div>

            <div style={{ color: '#445566', fontSize: 9, letterSpacing: 1, marginBottom: 8 }}>
              Enter your name to begin
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input
                autoFocus
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Your name..."
                maxLength={40}
                style={{
                  flex: 1,
                  background: '#080b14',
                  border: `1px solid ${name ? CYAN : BORDER}`,
                  borderRadius: 6,
                  color: '#c8d8e8',
                  fontFamily: 'monospace',
                  fontSize: 13,
                  padding: '10px 14px',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
              />
              <button
                onClick={handleStart}
                style={{
                  background: `linear-gradient(135deg, ${GREEN}22, ${CYAN}22)`,
                  border: `1px solid ${GREEN}`,
                  borderRadius: 6,
                  color: GREEN,
                  fontFamily: 'monospace',
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '10px 20px',
                  cursor: 'pointer',
                  letterSpacing: 1,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.target.style.background = `${GREEN}22`; e.target.style.boxShadow = `0 0 20px ${GREEN}44`; }}
                onMouseLeave={e => { e.target.style.background = `linear-gradient(135deg, ${GREEN}22, ${CYAN}22)`; e.target.style.boxShadow = 'none'; }}
              >
                START →
              </button>
            </div>

            <div style={{ color: '#1a2e3e', fontSize: 8, marginTop: 10 }}>
              Press Enter to continue • Name is optional
            </div>
          </div>
        )}

        {/* Ready */}
        {step === 2 && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
            <div style={{ color: GREEN, fontSize: 14, fontWeight: 700, letterSpacing: 2 }}>
              WELCOME, {(name.trim() || 'STUDENT').toUpperCase()}
            </div>
            <div style={{ color: '#445566', fontSize: 9, marginTop: 8, letterSpacing: 1 }}>
              Loading your environment...
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {step < 2 && (
        <div style={{ marginTop: 24, color: '#1a2e3e', fontSize: 8, letterSpacing: 2, textAlign: 'center' }}>
          TAFE CYBERSECURITY PROGRAM • FOR AUTHORIZED USE ONLY
        </div>
      )}
    </div>
  );
}

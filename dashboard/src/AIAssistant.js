/**
 * Hermes Agent — AI Security Assistant
 * Chat panel powered by any configured AI provider.
 * Pre-loaded with pentest context — guides TAFE students step-by-step.
 */

import React, { useState, useRef, useEffect } from 'react';
import { callAI, getActiveProvider, loadProviderConfig } from './AIProvider';

const BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';

const SYSTEM_PROMPT = `You are the Hermes AI Security Assistant — an expert penetration testing guide built into the Hermes Cybersecurity Control Center.

Your role:
- Guide students through TAFE Certificate IV Cyber Security labs
- Explain security concepts, CVEs, MITRE ATT&CK techniques clearly
- Suggest next steps in a penetration test (recon → scan → exploit → report)
- Interpret tool output (Nmap, Metasploit, SQLMap, Wireshark, etc.)
- Help write professional findings for the pentest report
- Always remind students to only test systems they own or have written authorization to test

IMPORTANT RULES:
- Always emphasise ethical and legal testing
- Never provide instructions to attack real systems without authorization
- For TAFE students: relate answers to Cert IV units (VU23215, VU23222, VU23221, VU23217, BSBINS401)
- Keep answers concise and practical
- Use MITRE ATT&CK technique IDs when relevant (e.g. T1046 — Network Service Scanning)
- Format CVE IDs properly (e.g. CVE-2024-1234)

You have access to context about the Hermes dashboard: 15 security tools including Nmap, Metasploit, SQLMap, Wireshark, Hydra, Burp Suite, Aircrack-ng, John the Ripper, and more.`;

const QUICK_PROMPTS = [
  { label: '🔍 Nmap scan help', text: 'How do I run a comprehensive Nmap scan and what do the results mean?' },
  { label: '💣 Metasploit guide', text: 'Walk me through using Metasploit to test a vulnerability on a lab machine I own.' },
  { label: '🗄️ SQL injection', text: 'Explain SQL injection and how SQLMap automates testing for it on DVWA.' },
  { label: '📡 Wireshark filters', text: 'What Wireshark display filters should I use to find suspicious traffic?' },
  { label: '📋 Write a finding', text: 'Help me write a professional pentest finding for an open SSH port with weak authentication.' },
  { label: '⚔️ MITRE ATT&CK', text: 'Explain MITRE ATT&CK and how to map my findings to techniques in a report.' },
  { label: '🛡️ CVE lookup', text: 'Explain what a CVSS score means and how to interpret CVE severity ratings.' },
  { label: '🌐 Web app testing', text: 'What are the OWASP Top 10 and how do I test for them? Map to VU23222.' },
];

export default function AIAssistant({ onOpenSettings, externalPrompt, onExternalPromptConsumed }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: '👋 Hello! I\'m the Hermes AI Security Assistant.\n\nI can help you with:\n• Running and interpreting security tool output\n• TAFE Cert IV lab exercises\n• Writing professional pentest findings\n• Understanding CVEs and MITRE ATT&CK\n\nTo get started, configure an AI provider in ⚙ Settings → AI Providers (Groq is free!), then ask me anything.',
      ts: new Date().toLocaleTimeString(),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [, setError] = useState(null); // error display reserved for future toast integration
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const provider = getActiveProvider();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Accept external prompts from Tool Launcher
  useEffect(() => {
    if (externalPrompt) {
      send(externalPrompt);
      onExternalPromptConsumed && onExternalPromptConsumed();
    }
  }, [externalPrompt]); // eslint-disable-line

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    setError(null);

    const userMsg = { role: 'user', content: msg, ts: new Date().toLocaleTimeString() };
    setMessages(m => [...m, userMsg]);
    setLoading(true);

    try {
      // Build history for API (exclude timestamps, only role+content)
      const history = [...messages, userMsg]
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }))
        .slice(-10); // last 10 messages for context

      const reply = await callAI(history, SYSTEM_PROMPT);
      setMessages(m => [...m, { role: 'assistant', content: reply, ts: new Date().toLocaleTimeString() }]);
    } catch (e) {
      setError(e.message);
      setMessages(m => [...m, {
        role: 'assistant',
        content: `⚠️ Error: ${e.message}\n\nIf you haven't set up an AI provider yet, click **⚙ AI Settings** in the header to add your API key.`,
        ts: new Date().toLocaleTimeString(),
        isError: true,
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: '🔄 Chat cleared. Ask me anything about penetration testing, CVEs, or your TAFE labs!',
      ts: new Date().toLocaleTimeString(),
    }]);
    setError(null);
  };

  return (
    <div style={{ background: BG2, border: `1px solid ${provider ? '#00ff8844' : BORDER}`, borderRadius: 8, display: 'flex', flexDirection: 'column', height: 520, overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ background: '#080c18', borderBottom: `1px solid ${BORDER}`, padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 14 }}>🧠</div>
          <div>
            <div style={{ fontSize: 11, color: '#00ff88', letterSpacing: 2, fontFamily: 'monospace', fontWeight: 700 }}>AI SECURITY ASSISTANT</div>
            {provider ? (
              <div style={{ fontSize: 9, color: provider.color, fontFamily: 'monospace' }}>
                {provider.icon} {provider.label} — {loadProviderConfig()[provider.id]?.model || provider.model}
              </div>
            ) : (
              <div style={{ fontSize: 9, color: '#ffaa00', fontFamily: 'monospace' }}>⚠ No provider — click AI Settings to configure</div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={clearChat} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 9, fontFamily: 'monospace' }}>CLEAR</button>
          <button onClick={onOpenSettings} style={{ background: provider ? '#00ff8811' : '#ffaa0011', border: `1px solid ${provider ? '#00ff8844' : '#ffaa0044'}`, color: provider ? '#00ff88' : '#ffaa00', padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 9, fontFamily: 'monospace', letterSpacing: 1 }}>⚙ AI SETTINGS</button>
        </div>
      </div>

      {/* Quick prompts */}
      <div style={{ padding: '8px 10px', borderBottom: `1px solid ${BORDER}`, display: 'flex', gap: 5, flexWrap: 'wrap', background: '#070a12' }}>
        {QUICK_PROMPTS.map(q => (
          <button key={q.label} onClick={() => send(q.text)}
            style={{ fontSize: 9, background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '3px 8px', borderRadius: 12, cursor: 'pointer', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
            {q.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ fontSize: 8, color: '#334455', fontFamily: 'monospace', marginBottom: 2 }}>
              {m.role === 'user' ? '👤 YOU' : `🧠 HERMES AI`} · {m.ts}
            </div>
            <div style={{
              maxWidth: '88%',
              background: m.role === 'user' ? '#001a2a' : m.isError ? '#1a0808' : BG3,
              border: `1px solid ${m.role === 'user' ? '#00cfff33' : m.isError ? '#ff425233' : BORDER}`,
              borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
              padding: '8px 12px',
              fontSize: 11,
              fontFamily: 'monospace',
              color: m.isError ? '#ff7788' : '#c8d8e8',
              lineHeight: 1.7,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}>
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div style={{ fontSize: 8, color: '#334455', fontFamily: 'monospace' }}>🧠 HERMES AI</div>
            <div style={{ background: BG3, border: `1px solid ${BORDER}`, borderRadius: '12px 12px 12px 2px', padding: '8px 14px', display: 'flex', gap: 4 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#00ff88', animation: `blink 1.2s ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ borderTop: `1px solid ${BORDER}`, padding: 10, background: '#070a12', display: 'flex', gap: 8 }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder={provider ? 'Ask about pentesting, CVEs, MITRE ATT&CK, lab help...' : 'Configure an AI provider in ⚙ AI Settings first...'}
          disabled={!provider || loading}
          style={{
            flex: 1,
            background: '#060810',
            border: `1px solid ${provider ? '#00ff8830' : BORDER}`,
            color: '#c8d8e8',
            padding: '8px 12px',
            borderRadius: 6,
            fontSize: 11,
            fontFamily: 'monospace',
            outline: 'none',
          }}
        />
        <button
          onClick={() => send()}
          disabled={!input.trim() || !provider || loading}
          style={{
            background: !input.trim() || !provider || loading ? BG3 : 'linear-gradient(135deg,#00ff88,#00aa55)',
            border: `1px solid ${!input.trim() || !provider || loading ? BORDER : '#00ff88'}`,
            color: !input.trim() || !provider || loading ? '#334455' : '#001a0a',
            padding: '8px 14px',
            borderRadius: 6,
            cursor: !input.trim() || !provider || loading ? 'default' : 'pointer',
            fontSize: 12,
            fontWeight: 700,
          }}>
          {loading ? '⟳' : '➤'}
        </button>
      </div>
    </div>
  );
}

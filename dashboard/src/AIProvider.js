/**
 * Hermes Agent — AI Provider Manager
 * Pluggable AI backend: users add their own API keys.
 * Supports: OpenAI, Gemini, Groq, Ollama (local), Claude, Custom MCP
 * Keys stored in localStorage only — never sent anywhere except chosen provider.
 */

import React, { useState, useEffect, useRef } from 'react';

const BG = '#080b14', BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';

// ── Provider catalogue ────────────────────────────────────────────
export const PROVIDERS = [
  {
    id: 'groq',
    name: 'Groq',
    label: 'Groq (Free & Fast)',
    icon: '⚡',
    color: '#ff6b35',
    free: true,
    keyLabel: 'API Key',
    keyPlaceholder: 'gsk_...',
    signupUrl: 'https://console.groq.com',
    model: 'llama3-8b-8192',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    type: 'openai-compat',
    description: 'Free tier — 14,400 req/day. Best for TAFE students. Fast llama3.',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    label: 'Google Gemini',
    icon: '✨',
    color: '#4285f4',
    free: true,
    keyLabel: 'API Key',
    keyPlaceholder: 'AIza...',
    signupUrl: 'https://aistudio.google.com',
    model: 'gemini-1.5-flash',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
    type: 'gemini',
    description: 'Free tier — 15 req/min, 1M tokens/day. Great CVE summaries.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    label: 'OpenAI GPT-4',
    icon: '🤖',
    color: '#10a37f',
    free: false,
    keyLabel: 'API Key',
    keyPlaceholder: 'sk-...',
    signupUrl: 'https://platform.openai.com',
    model: 'gpt-4o-mini',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    type: 'openai-compat',
    description: 'Paid. GPT-4o-mini is affordable. Best reasoning for complex pentests.',
  },
  {
    id: 'claude',
    name: 'Claude',
    label: 'Anthropic Claude',
    icon: '🧡',
    color: '#d4573c',
    free: false,
    keyLabel: 'API Key',
    keyPlaceholder: 'sk-ant-...',
    signupUrl: 'https://console.anthropic.com',
    model: 'claude-haiku-3-5',
    endpoint: 'https://api.anthropic.com/v1/messages',
    type: 'anthropic',
    description: 'Paid. Claude Haiku is fast and affordable. Excellent security analysis.',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    label: 'Ollama (Local AI)',
    icon: '🦙',
    color: '#8b5cf6',
    free: true,
    keyLabel: 'Server URL',
    keyPlaceholder: 'http://localhost:11434',
    signupUrl: 'https://ollama.ai',
    model: 'llama3',
    endpoint: 'http://localhost:11434/api/chat',
    type: 'ollama',
    description: 'Free & offline. Run AI on your own machine. No internet needed.',
  },
  {
    id: 'custom-mcp',
    name: 'Custom MCP',
    label: 'Custom MCP Server',
    icon: '🔌',
    color: '#00ff88',
    free: true,
    keyLabel: 'MCP Server URL',
    keyPlaceholder: 'https://your-mcp-server.com',
    signupUrl: null,
    model: '',
    endpoint: '',
    type: 'mcp',
    description: 'Connect any MCP-compatible server. Shodan, VirusTotal, custom tools.',
  },
];

// ── Storage helpers ───────────────────────────────────────────────
const STORAGE_KEY = 'hermes_ai_providers';

export function loadProviderConfig() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
}

export function saveProviderConfig(cfg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function getActiveProvider() {
  const cfg = loadProviderConfig();
  return cfg.active ? PROVIDERS.find(p => p.id === cfg.active) : null;
}

export function getProviderKey(id) {
  return loadProviderConfig()[id]?.key || '';
}

// ── AI call dispatcher ────────────────────────────────────────────
export async function callAI(messages, systemPrompt) {
  const cfg = loadProviderConfig();
  const pid = cfg.active;
  if (!pid) throw new Error('No AI provider configured. Open ⚙ Settings → AI Providers.');

  const provider = PROVIDERS.find(p => p.id === pid);
  if (!provider) throw new Error('Unknown provider.');

  const key = cfg[pid]?.key || '';
  const model = cfg[pid]?.model || provider.model;

  if (provider.type === 'openai-compat') {
    // OpenAI / Groq share same API shape
    const res = await fetch(provider.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 800,
        temperature: 0.4,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.choices?.[0]?.message?.content || '(no response)';
  }

  if (provider.type === 'gemini') {
    const url = `${provider.endpoint}?key=${key}`;
    const body = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      generationConfig: { maxOutputTokens: 800, temperature: 0.4 },
    };
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '(no response)';
  }

  if (provider.type === 'anthropic') {
    const res = await fetch(provider.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        messages,
        max_tokens: 800,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.content?.[0]?.text || '(no response)';
  }

  if (provider.type === 'ollama') {
    const baseUrl = key || 'http://localhost:11434';
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        stream: false,
      }),
    });
    if (!res.ok) throw new Error(`Ollama: HTTP ${res.status} — is Ollama running?`);
    const data = await res.json();
    return data.message?.content || '(no response)';
  }

  if (provider.type === 'mcp') {
    // Generic MCP call — POST to /v1/chat endpoint
    const url = `${key || provider.endpoint}/v1/chat`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'system', content: systemPrompt }, ...messages] }),
    });
    if (!res.ok) throw new Error(`MCP server: HTTP ${res.status}`);
    const data = await res.json();
    return data.content || data.message || data.response || JSON.stringify(data);
  }

  throw new Error('Unsupported provider type.');
}

// ── Settings Panel Component ──────────────────────────────────────
export default function AIProviderSettings({ onClose }) {
  const [cfg, setCfg] = useState(loadProviderConfig);
  const [testing, setTesting] = useState(null); // provider id being tested
  const [testResults, setTestResults] = useState({});
  const [showKeys, setShowKeys] = useState({});

  const setActive = (id) => {
    const next = { ...cfg, active: cfg.active === id ? null : id };
    setCfg(next);
    saveProviderConfig(next);
  };

  const setKey = (id, val) => {
    const next = { ...cfg, [id]: { ...(cfg[id] || {}), key: val } };
    setCfg(next);
    saveProviderConfig(next);
  };

  const setModel = (id, val) => {
    const next = { ...cfg, [id]: { ...(cfg[id] || {}), model: val } };
    setCfg(next);
    saveProviderConfig(next);
  };

  const testProvider = async (p) => {
    setTesting(p.id);
    setTestResults(r => ({ ...r, [p.id]: null }));
    try {
      // Save current, temporarily activate this provider
      const saved = cfg.active;
      const tempCfg = { ...cfg, active: p.id };
      saveProviderConfig(tempCfg);
      const reply = await callAI(
        [{ role: 'user', content: 'Reply with exactly: CONNECTION_OK' }],
        'You are a test agent. Reply only as instructed.'
      );
      saveProviderConfig({ ...tempCfg, active: saved });
      setTestResults(r => ({ ...r, [p.id]: { ok: true, msg: reply.slice(0, 60) } }));
    } catch (e) {
      setTestResults(r => ({ ...r, [p.id]: { ok: false, msg: e.message.slice(0, 80) } }));
    } finally {
      setTesting(null);
    }
  };

  const activeProvider = PROVIDERS.find(p => p.id === cfg.active);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.88)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: BG2, border: `1px solid #00ff8844`, borderRadius: 12, width: '100%', maxWidth: 760, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ background: '#080c18', borderBottom: `1px solid ${BORDER}`, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#00ff88', fontFamily: 'monospace', fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>⚙ AI PROVIDER SETTINGS</div>
            <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 9, marginTop: 2 }}>Add your API key — Hermes uses whichever provider you activate</div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>

        {/* Active status */}
        <div style={{ padding: '10px 20px', borderBottom: `1px solid ${BORDER}`, background: '#070a12' }}>
          {activeProvider ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontFamily: 'monospace' }}>
              <span style={{ color: '#00ff88' }}>●</span>
              <span style={{ color: '#00ff88' }}>Active: {activeProvider.icon} {activeProvider.label}</span>
              <span style={{ color: '#445566' }}>— AI Assistant is enabled</span>
            </div>
          ) : (
            <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#ffaa00' }}>
              ○ No active provider — click <strong>ACTIVATE</strong> on any provider below to enable the AI Assistant
            </div>
          )}
        </div>

        {/* Provider list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px' }}>
          {PROVIDERS.map(p => {
            const isActive = cfg.active === p.id;
            const key = cfg[p.id]?.key || '';
            const model = cfg[p.id]?.model || p.model;
            const result = testResults[p.id];
            const isTesting = testing === p.id;
            const showKey = showKeys[p.id];

            return (
              <div key={p.id} style={{
                background: isActive ? `${p.color}08` : BG3,
                border: `1px solid ${isActive ? p.color + '55' : BORDER}`,
                borderLeft: `3px solid ${isActive ? p.color : '#1a2840'}`,
                borderRadius: 8, padding: 14, marginBottom: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 20 }}>{p.icon}</span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#ddeeff', fontFamily: 'monospace' }}>{p.label}</span>
                        {p.free && <span style={{ fontSize: 9, background: '#00ff8822', border: '1px solid #00ff8844', color: '#00ff88', padding: '1px 6px', borderRadius: 10 }}>FREE</span>}
                        {isActive && <span style={{ fontSize: 9, background: `${p.color}22`, border: `1px solid ${p.color}44`, color: p.color, padding: '1px 6px', borderRadius: 10 }}>ACTIVE</span>}
                      </div>
                      <div style={{ fontSize: 10, color: '#445566', marginTop: 2, fontFamily: 'monospace' }}>{p.description}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {p.signupUrl && (
                      <a href={p.signupUrl} target="_blank" rel="noreferrer" style={{ fontSize: 9, background: BG, border: `1px solid ${BORDER}`, color: '#445566', padding: '4px 8px', borderRadius: 4, textDecoration: 'none', fontFamily: 'monospace', letterSpacing: 1 }}>GET KEY ↗</a>
                    )}
                    <button
                      onClick={() => testProvider(p)}
                      disabled={!key || isTesting}
                      style={{ fontSize: 9, background: BG, border: `1px solid ${!key ? BORDER : '#00cfff44'}`, color: !key ? '#334455' : '#00cfff', padding: '4px 8px', borderRadius: 4, cursor: key ? 'pointer' : 'default', fontFamily: 'monospace', letterSpacing: 1 }}>
                      {isTesting ? '⟳ TESTING...' : '⚡ TEST'}
                    </button>
                    <button
                      onClick={() => setActive(p.id)}
                      style={{
                        fontSize: 9, padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontFamily: 'monospace', letterSpacing: 1, fontWeight: 700,
                        background: isActive ? `${p.color}22` : BG,
                        border: `1px solid ${isActive ? p.color : '#445566'}`,
                        color: isActive ? p.color : '#c8d8e8',
                      }}>
                      {isActive ? '✓ ACTIVE' : 'ACTIVATE'}
                    </button>
                  </div>
                </div>

                {/* Key input row */}
                <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 9, color: '#334455', marginBottom: 3, fontFamily: 'monospace', letterSpacing: 1 }}>{p.keyLabel.toUpperCase()}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={key}
                        onChange={e => setKey(p.id, e.target.value)}
                        placeholder={p.keyPlaceholder}
                        style={{ flex: 1, background: '#060810', border: `1px solid ${key ? p.color + '44' : BORDER}`, color: '#c8d8e8', padding: '6px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }}
                      />
                      <button onClick={() => setShowKeys(s => ({ ...s, [p.id]: !s[p.id] }))}
                        style={{ background: BG, border: `1px solid ${BORDER}`, color: '#445566', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>
                        {showKey ? '🙈' : '👁'}
                      </button>
                    </div>
                  </div>
                  {p.id !== 'custom-mcp' && (
                    <div style={{ minWidth: 160 }}>
                      <div style={{ fontSize: 9, color: '#334455', marginBottom: 3, fontFamily: 'monospace', letterSpacing: 1 }}>MODEL</div>
                      <input
                        value={model}
                        onChange={e => setModel(p.id, e.target.value)}
                        style={{ width: '100%', background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '6px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }}
                      />
                    </div>
                  )}
                </div>

                {/* Test result */}
                {result && (
                  <div style={{ marginTop: 8, fontSize: 10, fontFamily: 'monospace', color: result.ok ? '#00ff88' : '#ff5252', background: result.ok ? '#00ff8808' : '#ff425208', border: `1px solid ${result.ok ? '#00ff8830' : '#ff425230'}`, borderRadius: 4, padding: '4px 10px' }}>
                    {result.ok ? '✓ Connection OK' : '✗ Error'}: {result.msg}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ borderTop: `1px solid ${BORDER}`, padding: '10px 20px', background: '#070a12', fontSize: 9, color: '#334455', fontFamily: 'monospace' }}>
          🔒 API keys are stored only in your browser's localStorage — never transmitted anywhere except your chosen provider.
          &nbsp;|&nbsp; Keys are never committed to GitHub (not in source code).
        </div>
      </div>
    </div>
  );
}

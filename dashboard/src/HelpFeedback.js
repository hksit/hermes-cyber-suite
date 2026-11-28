/**
 * Hermes Agent — Help & Feedback Panel
 * Students can report bugs, request features, and upload screenshots.
 * Submissions go directly to github.com/hksit/hermes-cyber-suite as GitHub Issues.
 *
 * Anonymous mode: creates issue via public GitHub API (no token needed)
 * Authenticated mode: student pastes a GitHub PAT for richer submissions
 */

import React, { useState, useRef } from 'react';

const BG2 = '#090d18', BG3 = '#0d1525', BORDER = '#1a2840';
const REPO_OWNER = 'hksit';
const REPO_NAME  = 'hermes-cyber-suite';

// ── Category definitions ──────────────────────────────────────────
const CATEGORIES = [
  { id: 'bug',         icon: '🐛', label: 'Bug Report',         color: '#ff5252', ghLabel: 'bug',         desc: 'Something is broken or not working correctly' },
  { id: 'feature',     icon: '✨', label: 'Feature Request',    color: '#00cfff', ghLabel: 'enhancement', desc: 'Suggest a new feature or improvement' },
  { id: 'lab',         icon: '🎓', label: 'Lab Issue',          color: '#ffaa00', ghLabel: 'lab-help',    desc: 'Problem with a TAFE lab exercise or instructions' },
  { id: 'ai',          icon: '🧠', label: 'AI Feedback',        color: '#00ff88', ghLabel: 'ai-feedback', desc: 'AI Assistant gave wrong or unhelpful answers' },
  { id: 'tool',        icon: '🔧', label: 'Tool Problem',       color: '#bb88ff', ghLabel: 'tool-issue',  desc: 'Issue with a specific security tool' },
  { id: 'improvement', icon: '💡', label: 'Improvement Idea',   color: '#ffd740', ghLabel: 'improvement', desc: 'General idea to make Hermes better' },
];

// ── Screenshot uploader ───────────────────────────────────────────
function ScreenshotUploader({ screenshots, onChange }) {
  const fileRef = useRef(null);

  const handleFiles = (files) => {
    Array.from(files).slice(0, 3 - screenshots.length).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = e => {
        onChange(prev => [...prev, {
          name: file.name,
          dataUrl: e.target.result,
          size: (file.size / 1024).toFixed(1),
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = e => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  };

  const remove = idx => onChange(prev => prev.filter((_, i) => i !== idx));

  return (
    <div>
      <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 6 }}>
        SCREENSHOTS (optional — max 3)
      </div>

      {/* Drop zone */}
      {screenshots.length < 3 && (
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${BORDER}`, borderRadius: 8, padding: '20px 16px',
            textAlign: 'center', cursor: 'pointer', marginBottom: 10,
            background: '#060810', transition: 'border-color .2s',
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#00cfff44'}
          onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}
        >
          <div style={{ fontSize: 24, marginBottom: 6 }}>📷</div>
          <div style={{ fontSize: 11, color: '#445566', fontFamily: 'monospace' }}>
            Drop screenshots here or <span style={{ color: '#00cfff' }}>click to browse</span>
          </div>
          <div style={{ fontSize: 9, color: '#334455', marginTop: 4, fontFamily: 'monospace' }}>
            PNG, JPG, GIF — max 3 images
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }}
            onChange={e => handleFiles(e.target.files)} />
        </div>
      )}

      {/* Preview thumbnails */}
      {screenshots.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {screenshots.map((s, i) => (
            <div key={i} style={{ position: 'relative', width: 120 }}>
              <img src={s.dataUrl} alt={s.name}
                style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 6, border: `1px solid ${BORDER}`, display: 'block' }} />
              <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.name} ({s.size}KB)
              </div>
              <button onClick={() => remove(i)} style={{
                position: 'absolute', top: 2, right: 2,
                background: 'rgba(0,0,0,.7)', border: '1px solid #ff444444',
                color: '#ff5252', width: 18, height: 18, borderRadius: '50%',
                cursor: 'pointer', fontSize: 10, padding: 0, lineHeight: '16px', textAlign: 'center',
              }}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Build GitHub issue body ───────────────────────────────────────
function buildIssueBody({ category, title, description, steps, expected, actual, studentId, systemInfo, screenshots }) {
  const cat = CATEGORIES.find(c => c.id === category);
  const lines = [
    `## ${cat.icon} ${cat.label}`,
    '',
    `**Submitted from:** Hermes Agent Cybersecurity Suite`,
    studentId ? `**Student / Name:** ${studentId}` : '**Student / Name:** Anonymous',
    `**Date:** ${new Date().toLocaleString('en-AU')}`,
    `**System:** ${systemInfo}`,
    '',
    '---',
    '',
    '## Description',
    description,
    '',
  ];

  if (steps.trim()) {
    lines.push('## Steps to Reproduce', steps, '');
  }
  if (expected.trim()) {
    lines.push('## Expected Behaviour', expected, '');
  }
  if (actual.trim()) {
    lines.push('## Actual Behaviour', actual, '');
  }
  if (screenshots.length > 0) {
    lines.push('## Screenshots');
    screenshots.forEach((s, i) => {
      lines.push(`![Screenshot ${i + 1}](${s.dataUrl})`);
    });
    lines.push('');
  }

  lines.push('---');
  lines.push('*Submitted via Hermes Agent built-in feedback form*');

  return lines.join('\n');
}

// ── Main Help & Feedback Component ───────────────────────────────
export default function HelpFeedback({ onClose }) {
  const [step, setStep]           = useState('category'); // category | form | submitting | done | error
  const [category, setCategory]   = useState('');
  const [title, setTitle]         = useState('');
  const [description, setDesc]    = useState('');
  const [steps, setSteps]         = useState('');
  const [expected, setExpected]   = useState('');
  const [actual, setActual]       = useState('');
  const [studentId, setStudentId] = useState('');
  const [ghToken, setGhToken]     = useState('');
  const [screenshots, setScreenshots] = useState([]);
  const [result, setResult]       = useState(null);
  const [showToken, setShowToken] = useState(false);

  const cat = CATEGORIES.find(c => c.id === category);
  const isBug = category === 'bug' || category === 'tool' || category === 'lab';

  const systemInfo = `${navigator.userAgent.split(') ')[0]})` .slice(0,80);

  const submit = async () => {
    if (!title.trim() || !description.trim()) return;
    setStep('submitting');

    const body = buildIssueBody({ category, title, description, steps, expected, actual, studentId, systemInfo, screenshots });
    const labels = [cat.ghLabel, 'student-feedback'];

    try {
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github+json',
      };
      if (ghToken.trim()) {
        headers['Authorization'] = `Bearer ${ghToken.trim()}`;
      }

      const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/issues`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: `[${cat.label}] ${title}`, body, labels }),
      });

      if (res.ok) {
        const data = await res.json();
        setResult({ ok: true, url: data.html_url, number: data.number });
        setStep('done');
      } else if (res.status === 401 || res.status === 403) {
        // No token / insufficient permissions — create as anonymous via public proxy note
        setResult({
          ok: false,
          manualUrl: `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new`,
          reason: 'GitHub requires authentication to create issues. Use the button below to open GitHub and paste your feedback.',
          body,
          issueTitle: `[${cat.label}] ${title}`,
        });
        setStep('error');
      } else {
        const err = await res.json().catch(() => ({}));
        setResult({ ok: false, reason: err.message || `HTTP ${res.status}`, body, issueTitle: `[${cat.label}] ${title}` });
        setStep('error');
      }
    } catch (e) {
      setResult({ ok: false, reason: e.message, body, issueTitle: `[${cat.label}] ${title}` });
      setStep('error');
    }
  };

  const reset = () => {
    setStep('category'); setCategory(''); setTitle(''); setDesc('');
    setSteps(''); setExpected(''); setActual(''); setStudentId('');
    setScreenshots([]); setResult(null);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.88)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: BG2, border: `1px solid #ffd74044`, borderRadius: 12, width: '100%', maxWidth: 680, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ background: '#080c18', borderBottom: `1px solid ${BORDER}`, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#ffd740', fontFamily: 'monospace', fontWeight: 700, fontSize: 14, letterSpacing: 2 }}>
              💬 HELP &amp; FEEDBACK
            </div>
            <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 9, marginTop: 2 }}>
              Report bugs · Request features · Upload screenshots · Goes to GitHub
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {step !== 'category' && step !== 'done' && step !== 'error' && (
              <button onClick={() => setStep('category')} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 10, fontFamily: 'monospace' }}>
                ← BACK
              </button>
            )}
            <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}>✕</button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>

          {/* ── STEP 1: Choose category ── */}
          {step === 'category' && (
            <div>
              <div style={{ fontSize: 13, color: '#c8d8e8', marginBottom: 16, fontFamily: 'monospace' }}>
                What would you like to do?
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {CATEGORIES.map(c => (
                  <button key={c.id} onClick={() => { setCategory(c.id); setStep('form'); }}
                    style={{
                      background: BG3, border: `1px solid ${c.color}33`,
                      borderLeft: `3px solid ${c.color}`,
                      borderRadius: 8, padding: 14, cursor: 'pointer',
                      textAlign: 'left', transition: 'all .15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = `${c.color}08`}
                    onMouseLeave={e => e.currentTarget.style.background = BG3}
                  >
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{c.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#ddeeff', fontFamily: 'monospace', marginBottom: 4 }}>{c.label}</div>
                    <div style={{ fontSize: 10, color: '#445566', lineHeight: 1.5 }}>{c.desc}</div>
                  </button>
                ))}
              </div>

              {/* Quick links */}
              <div style={{ marginTop: 20, padding: 14, background: BG3, border: `1px solid ${BORDER}`, borderRadius: 8 }}>
                <div style={{ fontSize: 10, color: '#445566', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>QUICK RESOURCES</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { label: '📖 Online Manual', url: `https://hksit.github.io/${REPO_NAME}/manual.html` },
                    { label: '🎓 Student Lab Guide', url: `https://github.com/${REPO_OWNER}/${REPO_NAME}/blob/main/STUDENT-GUIDE.md` },
                    { label: '🐛 Existing Issues', url: `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues` },
                    { label: '⭐ GitHub Repo', url: `https://github.com/${REPO_OWNER}/${REPO_NAME}` },
                  ].map(l => (
                    <a key={l.label} href={l.url} target="_blank" rel="noreferrer"
                      style={{ fontSize: 10, background: '#060810', border: `1px solid ${BORDER}`, color: '#445566', padding: '5px 10px', borderRadius: 4, textDecoration: 'none', fontFamily: 'monospace' }}>
                      {l.label} ↗
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Feedback form ── */}
          {step === 'form' && cat && (
            <div>
              {/* Category badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <span style={{ fontSize: 20 }}>{cat.icon}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: cat.color, fontFamily: 'monospace' }}>{cat.label}</span>
              </div>

              {/* Title */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>TITLE <span style={{ color: '#ff5252' }}>*</span></div>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder={`Brief summary of your ${cat.label.toLowerCase()}...`}
                  style={{ width: '100%', background: '#060810', border: `1px solid ${title ? cat.color + '44' : BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace' }} />
              </div>

              {/* Description */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>DESCRIPTION <span style={{ color: '#ff5252' }}>*</span></div>
                <textarea value={description} onChange={e => setDesc(e.target.value)} rows={4}
                  placeholder={isBug ? 'What went wrong? What did you expect to happen?' : 'Describe your idea or feedback in detail...'}
                  style={{ width: '100%', background: '#060810', border: `1px solid ${description ? cat.color + '44' : BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace', resize: 'vertical' }} />
              </div>

              {/* Bug-specific fields */}
              {isBug && (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>STEPS TO REPRODUCE (optional)</div>
                    <textarea value={steps} onChange={e => setSteps(e.target.value)} rows={3}
                      placeholder="1. Click Install All&#10;2. Open Nmap&#10;3. See error..."
                      style={{ width: '100%', background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace', resize: 'vertical' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>EXPECTED (optional)</div>
                      <textarea value={expected} onChange={e => setExpected(e.target.value)} rows={2}
                        placeholder="What should happen..."
                        style={{ width: '100%', background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace', resize: 'vertical' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>ACTUAL (optional)</div>
                      <textarea value={actual} onChange={e => setActual(e.target.value)} rows={2}
                        placeholder="What actually happens..."
                        style={{ width: '100%', background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace', resize: 'vertical' }} />
                    </div>
                  </div>
                </>
              )}

              {/* Screenshot uploader */}
              <div style={{ marginBottom: 14 }}>
                <ScreenshotUploader screenshots={screenshots} onChange={setScreenshots} />
              </div>

              {/* Student ID */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 4 }}>YOUR NAME / STUDENT ID (optional)</div>
                <input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="e.g. Alex or S12345 — leave blank to submit anonymously"
                  style={{ width: '100%', background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 12, fontFamily: 'monospace' }} />
              </div>

              {/* GitHub token (optional) */}
              <div style={{ marginBottom: 16, padding: 12, background: BG3, border: `1px solid ${BORDER}`, borderRadius: 8 }}>
                <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 6 }}>GITHUB TOKEN (optional — allows direct submission)</div>
                <div style={{ fontSize: 10, color: '#445566', marginBottom: 8, lineHeight: 1.6 }}>
                  Add a GitHub Personal Access Token to submit directly. Without it, you'll get a link to open GitHub and paste your feedback.<br />
                  <a href="https://github.com/settings/tokens/new?scopes=public_repo&description=Hermes+Feedback" target="_blank" rel="noreferrer"
                    style={{ color: '#00cfff', fontSize: 10 }}>Create a free token (public_repo scope only) ↗</a>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type={showToken ? 'text' : 'password'} value={ghToken} onChange={e => setGhToken(e.target.value)}
                    placeholder="ghp_... (optional)"
                    style={{ flex: 1, background: '#060810', border: `1px solid ${ghToken ? '#00cfff44' : BORDER}`, color: '#c8d8e8', padding: '6px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }} />
                  <button onClick={() => setShowToken(s => !s)} style={{ background: BG2, border: `1px solid ${BORDER}`, color: '#445566', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>
                    {showToken ? '🙈' : '👁'}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button onClick={submit} disabled={!title.trim() || !description.trim()}
                style={{
                  width: '100%', padding: '12px', borderRadius: 6,
                  cursor: !title.trim() || !description.trim() ? 'default' : 'pointer',
                  background: !title.trim() || !description.trim() ? BG3 : `linear-gradient(135deg,${cat.color}33,${cat.color}11)`,
                  border: `1px solid ${!title.trim() || !description.trim() ? BORDER : cat.color}`,
                  color: !title.trim() || !description.trim() ? '#334455' : cat.color,
                  fontFamily: 'monospace', fontWeight: 700, fontSize: 12, letterSpacing: 1,
                }}>
                {cat.icon} SUBMIT {cat.label.toUpperCase()} TO GITHUB
              </button>
            </div>
          )}

          {/* ── STEP 3: Submitting ── */}
          {step === 'submitting' && (
            <div style={{ textAlign: 'center', paddingTop: 40 }}>
              <div style={{ fontSize: 36, marginBottom: 16, animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</div>
              <div style={{ color: '#c8d8e8', fontFamily: 'monospace', fontSize: 13, marginBottom: 8 }}>Submitting to GitHub...</div>
              <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 10 }}>github.com/{REPO_OWNER}/{REPO_NAME}/issues</div>
            </div>
          )}

          {/* ── STEP 4: Done ── */}
          {step === 'done' && result?.ok && (
            <div style={{ textAlign: 'center', paddingTop: 20 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
              <div style={{ color: '#00ff88', fontFamily: 'monospace', fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
                Feedback Submitted!
              </div>
              <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 11, marginBottom: 20 }}>
                Issue #{result.number} created on GitHub
              </div>
              <a href={result.url} target="_blank" rel="noreferrer"
                style={{ display: 'inline-block', background: '#00ff8811', border: '1px solid #00ff8844', color: '#00ff88', padding: '10px 20px', borderRadius: 6, textDecoration: 'none', fontFamily: 'monospace', fontSize: 12, marginBottom: 20 }}>
                View Issue on GitHub ↗
              </a>
              <div style={{ background: BG3, border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14, marginTop: 10, fontSize: 11, color: '#445566', fontFamily: 'monospace', lineHeight: 1.8 }}>
                Thank you! 🎓 Your feedback helps improve Hermes for all TAFE students.<br />
                We'll review your submission and update you on GitHub.
              </div>
              <button onClick={reset} style={{ marginTop: 16, background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '8px 20px', borderRadius: 6, cursor: 'pointer', fontFamily: 'monospace', fontSize: 11 }}>
                SUBMIT ANOTHER
              </button>
            </div>
          )}

          {/* ── STEP 5: Error / no token fallback ── */}
          {step === 'error' && result && (
            <div style={{ paddingTop: 10 }}>
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>⚠️</div>
                <div style={{ color: '#ffaa00', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                  Direct submission requires a GitHub token
                </div>
                <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 10 }}>
                  {result.reason}
                </div>
              </div>

              {/* Open GitHub with pre-filled title */}
              <a href={`https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?title=${encodeURIComponent(result.issueTitle || '')}&labels=${cat?.ghLabel || ''}`}
                target="_blank" rel="noreferrer"
                style={{ display: 'block', textAlign: 'center', background: '#ffaa0011', border: '1px solid #ffaa0044', color: '#ffaa00', padding: '12px', borderRadius: 6, textDecoration: 'none', fontFamily: 'monospace', fontSize: 12, marginBottom: 14 }}>
                📝 OPEN GITHUB ISSUE (paste text below) ↗
              </a>

              {/* Copyable issue body */}
              <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 6 }}>YOUR FEEDBACK (copy &amp; paste into GitHub)</div>
              <textarea readOnly value={result.body}
                style={{ width: '100%', height: 180, background: '#060810', border: `1px solid ${BORDER}`, color: '#c8d8e8', padding: '8px 12px', borderRadius: 4, fontSize: 10, fontFamily: 'monospace', resize: 'vertical' }}
                onClick={e => e.target.select()} />
              <div style={{ fontSize: 9, color: '#00cfff', fontFamily: 'monospace', marginTop: 4 }}>Click the text box to select all, then Ctrl+C / Cmd+C to copy</div>

              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button onClick={() => setStep('form')} style={{ flex: 1, background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '8px', borderRadius: 6, cursor: 'pointer', fontFamily: 'monospace', fontSize: 11 }}>
                  ← BACK TO FORM
                </button>
                <button onClick={reset} style={{ flex: 1, background: BG3, border: `1px solid ${BORDER}`, color: '#445566', padding: '8px', borderRadius: 6, cursor: 'pointer', fontFamily: 'monospace', fontSize: 11 }}>
                  START OVER
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ borderTop: `1px solid ${BORDER}`, padding: '10px 20px', background: '#070a12', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 9, color: '#334455', fontFamily: 'monospace' }}>
            Feedback goes to github.com/{REPO_OWNER}/{REPO_NAME}/issues
          </div>
          <a href={`https://github.com/${REPO_OWNER}/${REPO_NAME}/issues`} target="_blank" rel="noreferrer"
            style={{ fontSize: 9, color: '#445566', fontFamily: 'monospace', textDecoration: 'none' }}>
            View all issues ↗
          </a>
        </div>
      </div>
    </div>
  );
}

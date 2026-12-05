// ThreatFeed.js — Live threat intelligence panel for Hermes dashboard
// Shows: latest CVEs · MITRE stats · CISA known exploited · tool versions
// Data refreshed daily by auto-update/update.sh

import React, { useState, useEffect } from 'react';

const REFRESH_MS = 60 * 60 * 1000; // re-check every hour in-session

// NVD public API — no key needed, free
const NVD_API = 'https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=8&cvssV3Severity=CRITICAL';
const CISA_API = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

const SEV_COLOR = { // eslint-disable-line no-unused-vars
  CRITICAL: '#ff1744',
  HIGH:     '#ff5252',
  MEDIUM:   '#ffd740',
  LOW:      '#69f0ae',
  INFO:     '#4fc3f7',
};

function Badge({ label, color }) {
  return (
    <span style={{
      background: color + '22',
      color,
      border: `1px solid ${color}55`,
      borderRadius: 10,
      padding: '1px 10px',
      fontSize: 10,
      fontFamily: 'monospace',
      fontWeight: 'bold',
      letterSpacing: 1,
    }}>{label}</span>
  );
}

function StatBox({ value, label, color }) {
  return (
    <div style={{
      background: '#0d1525',
      border: `1px solid ${color}33`,
      borderRadius: 8,
      padding: '10px 16px',
      textAlign: 'center',
      minWidth: 80,
    }}>
      <div style={{ fontSize: 24, fontWeight: 900, color, fontFamily: 'monospace' }}>{value}</div>
      <div style={{ fontSize: 9, color: '#445566', fontFamily: 'monospace', letterSpacing: 1 }}>{label}</div>
    </div>
  );
}

export default function ThreatFeed() {
  const [cves, setCves]         = useState([]);
  const [cisa, setCisa]         = useState([]);
  const [stats, setStats]       = useState({ mitre: 0, cisaTotal: 0 });
  const [loading, setLoading]   = useState(true);
  const [lastUpdate, setLast]   = useState('');
  const [tab, setTab]           = useState('cve'); // cve | cisa | mitre

  const fetchAll = async () => {
    setLoading(true);
    try {
      // ── CVE feed ──────────────────────────────────────────
      const nvdRes = await fetch(NVD_API).catch(() => null);
      if (nvdRes && nvdRes.ok) {
        const nvd = await nvdRes.json();
        const parsed = (nvd.vulnerabilities || []).map(item => {
          const cve   = item.cve || {};
          const descs = cve.descriptions || [];
          const desc  = (descs.find(d => d.lang === 'en') || descs[0] || {}).value || '';
          const m     = cve.metrics || {};
          let score   = '';
          for (const k of ['cvssMetricV31','cvssMetricV30','cvssMetricV2']) {
            if (m[k]?.[0]?.cvssData?.baseScore) { score = m[k][0].cvssData.baseScore; break; }
          }
          return {
            id:          cve.id || '',
            published:   (cve.published || '').slice(0,10),
            score,
            description: desc.slice(0, 180),
          };
        });
        setCves(parsed);
      }

      // ── CISA KEV feed ─────────────────────────────────────
      const cisaRes = await fetch(CISA_API).catch(() => null);
      if (cisaRes && cisaRes.ok) {
        const data = await cisaRes.json();
        const vulns = (data.vulnerabilities || []);
        const latest = [...vulns]
          .sort((a,b) => (b.dateAdded||'').localeCompare(a.dateAdded||''))
          .slice(0, 10);
        setCisa(latest);
        setStats(s => ({ ...s, cisaTotal: vulns.length }));
      }

    } catch(e) {
      console.warn('ThreatFeed fetch error', e);
    }
    setLast(new Date().toLocaleString());
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const tabStyle = active => ({
    padding: '4px 14px',
    borderRadius: 10,
    border: active ? '1px solid #00cfff' : '1px solid #1a2840',
    background: active ? '#001520' : 'transparent',
    color: active ? '#00cfff' : '#445566',
    fontFamily: 'monospace',
    fontSize: 10,
    cursor: 'pointer',
    letterSpacing: 1,
  });

  return (
    <div style={{ background: '#080b14', border: '1px solid #1a2840', borderRadius: 8, margin: '12px 12px 0', overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ background: '#090d18', borderBottom: '1px solid #1a2840', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: loading ? '#ffaa00' : '#00ff88', display: 'inline-block', animation: loading ? 'pulse 1s infinite' : 'none' }} />
          <span style={{ color: '#00cfff', fontFamily: 'monospace', fontWeight: 'bold', fontSize: 12, letterSpacing: 2 }}>🛡 LIVE THREAT INTELLIGENCE</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <StatBox value={cves.length}         label="CRITICAL CVEs"    color="#ff1744" />
          <StatBox value={stats.cisaTotal}     label="CISA EXPLOITED"  color="#ff5252" />
          <StatBox value={cisa.length > 0 ? (cisa[0].dateAdded || '—') : '—'} label="LATEST KEV"    color="#ffd740" />
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ color: '#445566', fontSize: 9, fontFamily: 'monospace' }}>Updated: {lastUpdate || '...'}</div>
          <button onClick={fetchAll} style={{ marginTop: 2, background: 'transparent', border: '1px solid #1a2840', color: '#445566', borderRadius: 4, padding: '2px 8px', cursor: 'pointer', fontSize: 9, fontFamily: 'monospace' }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: '8px 16px', display: 'flex', gap: 8, borderBottom: '1px solid #1a2840' }}>
        <button style={tabStyle(tab==='cve')}   onClick={()=>setTab('cve')}>🔴 CRITICAL CVEs</button>
        <button style={tabStyle(tab==='cisa')}  onClick={()=>setTab('cisa')}>⚠️ CISA EXPLOITED</button>
        <button style={tabStyle(tab==='mitre')} onClick={()=>setTab('mitre')}>⚔️ MITRE ATT&CK</button>
      </div>

      {/* Content */}
      <div style={{ maxHeight: 320, overflowY: 'auto', padding: '8px 16px' }}>

        {loading && (
          <div style={{ color: '#445566', fontFamily: 'monospace', fontSize: 11, padding: '20px 0', textAlign: 'center' }}>
            🔄 Fetching live threat data...
          </div>
        )}

        {/* CVE Tab */}
        {!loading && tab === 'cve' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'monospace' }}>
            <thead>
              <tr style={{ color: '#445566', fontSize: 9, letterSpacing: 1 }}>
                <th style={{ textAlign:'left', padding: '4px 8px' }}>CVE ID</th>
                <th style={{ textAlign:'left', padding: '4px 8px' }}>DATE</th>
                <th style={{ textAlign:'center', padding: '4px 8px' }}>CVSS</th>
                <th style={{ textAlign:'left', padding: '4px 8px' }}>DESCRIPTION</th>
              </tr>
            </thead>
            <tbody>
              {cves.map((c,i) => (
                <tr key={i} style={{ borderTop: '1px solid #0d1525' }}>
                  <td style={{ padding: '6px 8px', color: '#ff5252', whiteSpace: 'nowrap' }}>
                    <a href={`https://nvd.nist.gov/vuln/detail/${c.id}`} target="_blank" rel="noreferrer"
                       style={{ color: '#ff5252', textDecoration: 'none' }}>{c.id}</a>
                  </td>
                  <td style={{ padding: '6px 8px', color: '#445566', whiteSpace: 'nowrap' }}>{c.published}</td>
                  <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                    <Badge label={c.score || '—'} color={parseFloat(c.score) >= 9 ? '#ff1744' : '#ff5252'} />
                  </td>
                  <td style={{ padding: '6px 8px', color: '#8899aa' }}>{c.description}</td>
                </tr>
              ))}
              {cves.length === 0 && <tr><td colSpan={4} style={{ color:'#445566', padding: '12px 8px' }}>No data — check internet connection</td></tr>}
            </tbody>
          </table>
        )}

        {/* CISA Tab */}
        {!loading && tab === 'cisa' && (
          <div>
            <div style={{ color: '#ff5252', fontFamily: 'monospace', fontSize: 10, marginBottom: 8 }}>
              ⚠️ These vulnerabilities are actively being exploited in the wild right now.
            </div>
            {cisa.map((v,i) => (
              <div key={i} style={{ background: '#0d1525', borderRadius: 6, padding: '8px 12px', marginBottom: 6, border: '1px solid #1a2840' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <Badge label="EXPLOITED" color="#ff1744" />
                  <span style={{ color: '#ff5252', fontFamily: 'monospace', fontSize: 11, fontWeight: 'bold' }}>{v.cveID}</span>
                  <span style={{ color: '#c8d8e8', fontFamily: 'monospace', fontSize: 11 }}>{v.vendorProject} — {v.product}</span>
                  <span style={{ marginLeft: 'auto', color: '#445566', fontSize: 9 }}>Added: {v.dateAdded}</span>
                </div>
                <div style={{ color: '#8899aa', fontSize: 10, fontFamily: 'monospace', marginBottom: 2 }}>{v.shortDescription}</div>
                <div style={{ color: '#ffd740', fontSize: 9, fontFamily: 'monospace' }}>
                  Action: {v.requiredAction} — Due: {v.dueDate}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MITRE Tab */}
        {!loading && tab === 'mitre' && (
          <div style={{ fontFamily: 'monospace' }}>
            <div style={{ color: '#c8d8e8', fontSize: 12, marginBottom: 12 }}>
              The MITRE ATT&CK® framework maps real-world adversary techniques.
              Hermes Agent loads all techniques as skills automatically.
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
              {[
                ['Reconnaissance','T1590','Find info before attacking'],
                ['Initial Access','T1190','Exploit public-facing apps'],
                ['Execution','T1059','Run malicious code'],
                ['Persistence','T1098','Maintain access over time'],
                ['Privilege Escalation','T1548','Gain higher permissions'],
                ['Defense Evasion','T1027','Avoid detection'],
                ['Credential Access','T1552','Steal passwords/tokens'],
                ['Discovery','T1046','Map the network'],
                ['Lateral Movement','T1021','Move through systems'],
                ['Collection','T1119','Gather target data'],
                ['Exfiltration','T1041','Extract stolen data'],
                ['Impact','T1486','Ransomware / disruption'],
              ].map(([tactic, example, desc], i) => (
                <div key={i} style={{ background:'#0d1525', border:'1px solid #1a2840', borderRadius:6, padding:'8px 12px', minWidth:160 }}>
                  <div style={{ color:'#00cfff', fontSize:10, fontWeight:'bold', marginBottom:2 }}>{tactic}</div>
                  <div style={{ color:'#ff5252', fontSize:9 }}>{example}</div>
                  <div style={{ color:'#445566', fontSize:9, marginTop:2 }}>{desc}</div>
                </div>
              ))}
            </div>
            <div style={{ background:'#0a0f1e', borderRadius:6, padding:'10px 14px', border:'1px solid #1a2840' }}>
              <div style={{ color:'#00ff88', fontSize:10, marginBottom:4 }}>💡 For students — TAFE unit VU23215</div>
              <div style={{ color:'#8899aa', fontSize:10 }}>
                Each finding you add to the Report Generator should reference a MITRE technique ID (e.g. T1190).
                Visit <a href="https://attack.mitre.org" target="_blank" rel="noreferrer" style={{color:'#00cfff'}}>attack.mitre.org</a> to look up techniques by name.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

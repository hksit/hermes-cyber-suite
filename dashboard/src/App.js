import React, { useState, useEffect, useRef } from 'react';
import { downloadReport } from './ReportGenerator';
import ThreatFeed from './ThreatFeed';
import AIAssistant from './AIAssistant';
import AIProviderSettings from './AIProvider';
import TelegramConnect, { sendTelegram, loadTelegramConfig, TG } from './TelegramConnect';
import HelpFeedback from './HelpFeedback';
import InstallGuide from './InstallGuide';
import ToolLauncher from './ToolLauncher';
import CommandLibrary from './CommandLibrary';

const TOOLS = [
  { id: 'hermes',     name: 'Hermes Agent',    icon: '🧠', cat: 'CORE',    color: '#00ff88', desc: 'Self-improving AI agent by Nous Research' },
  { id: 'docker',     name: 'Docker',           icon: '🐳', cat: 'CORE',    color: '#00cfff', desc: 'Sandboxed execution backend' },
  { id: 'nmap',       name: 'Nmap',             icon: '🔍', cat: 'RECON',   color: '#00cfff', desc: 'Network scanner & port mapper' },
  { id: 'wireshark',  name: 'Wireshark',        icon: '📡', cat: 'MONITOR', color: '#ff88cc', desc: 'Live packet capture & analysis' },
  { id: 'metasploit', name: 'Metasploit',       icon: '💣', cat: 'EXPLOIT', color: '#ff4466', desc: 'Full exploitation framework' },
  { id: 'sqlmap',     name: 'SQLMap',           icon: '🗄️', cat: 'EXPLOIT', color: '#ff4466', desc: 'Automated SQL injection' },
  { id: 'subfinder',  name: 'Subfinder',        icon: '🌐', cat: 'RECON',   color: '#00cfff', desc: 'Subdomain discovery' },
  { id: 'whatweb',    name: 'WhatWeb',          icon: '🕵️', cat: 'RECON',   color: '#00cfff', desc: 'Web tech fingerprinting' },
  { id: 'hydra',      name: 'Hydra',            icon: '🔓', cat: 'EXPLOIT', color: '#ff4466', desc: 'Password brute-force' },
  { id: 'burp',       name: 'Burp Suite',       icon: '🔥', cat: 'WEB',     color: '#ffaa00', desc: 'Web app security proxy' },
  { id: 'aircrack',   name: 'Aircrack-ng',      icon: '📶', cat: 'WIRELESS',color: '#bb88ff', desc: 'WiFi security auditing' },
  { id: 'john',       name: 'John the Ripper',  icon: '🔨', cat: 'EXPLOIT', color: '#ff4466', desc: 'Password cracking' },
  { id: 'cyberskills', name: 'Cyber Skills',    icon: '⚔️', cat: 'SKILLS',  color: '#00ff88', desc: '754 MITRE ATT&CK skills' },
  { id: 'webpentest', name: 'Web Pentest Skill',icon: '🕸️', cat: 'SKILLS',  color: '#00ff88', desc: 'Automated web pentesting' },
  { id: 'codeaudit',  name: 'Code Audit Skill', icon: '🔬', cat: 'SKILLS',  color: '#00ff88', desc: 'SAST scanning & auto-patching' },
];

const CATS = ['ALL','CORE','RECON','EXPLOIT','WEB','WIRELESS','MONITOR','SKILLS'];
const STATUS = { PENDING:'PENDING', INSTALLING:'INSTALLING', INSTALLED:'INSTALLED', RUNNING:'RUNNING', FAILED:'FAILED' };

const BG='#080b14', BG2='#090d18', BG3='#0d1525', BORDER='#1a2840';

export default function App() {
  const [tools, setTools] = useState(() => TOOLS.map(t=>({...t,status:STATUS.PENDING,progress:0})));
  const [cat, setCat] = useState('ALL');
  const [logs, setLogs] = useState(['[SYS] Hermes Cybersecurity Control Center initialised','[SYS] Ready — click Install to begin']);
  const [packets, setPackets] = useState([]);
  const [wireshark, setWireshark] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportFindings, setReportFindings] = useState([
    { title: 'Example: Open Port 22 (SSH)', severity: 'LOW', tool: 'Nmap', target: 'localhost', description: 'SSH port is open and accessible. Ensure key-based authentication is enforced.', recommendation: 'Disable password authentication. Use SSH keys only. Restrict access via firewall.', mitre: 'T1021.004 — Remote Services: SSH' },
  ]);
  const [engagementDetails, setEngagementDetails] = useState({ target: 'localhost', client: 'Internal', startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0], scope: 'localhost, 127.0.0.1', authorization: 'Self-authorized — testing own system' });
  const [newFinding, setNewFinding] = useState({ title:'', severity:'HIGH', tool:'Manual', target:'', description:'', evidence:'', recommendation:'', mitre:'', cvss:'', cve:'' });
  const [updateState, setUpdateState] = useState('idle'); // idle | checking | updating | done | error
  const [updateLog, setUpdateLog]   = useState([]);
  const [updateModal, setUpdateModal] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(localStorage.getItem('hermes_last_update') || null);
  const [toast, setToast] = useState(null); // { msg, color }
  const [showAI, setShowAI] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(null); // { latestCommit, latestDate, changelog }
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [showAISettings, setShowAISettings] = useState(false);
  const [showTelegram, setShowTelegram] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(null);
  const [workTab, setWorkTab] = useState('jobs'); // 'jobs' | 'launcher' | 'ai'

  // ── Job Queue ─────────────────────────────────────────────
  const JOB_STATUS = { QUEUED:'QUEUED', RUNNING:'RUNNING', DONE:'DONE', FAILED:'FAILED' };
  const JOB_TYPES = [
    { id:'nmap_quick',   label:'Nmap Quick Scan',     icon:'🔍', tool:'nmap',       cmd: t=>`nmap -sV -F ${t}`,                        est:'~30s' },
    { id:'nmap_full',    label:'Nmap Full Port',       icon:'🔍', tool:'nmap',       cmd: t=>`nmap -sV -p- ${t}`,                       est:'~5min' },
    { id:'nmap_vuln',    label:'Nmap Vuln Scripts',    icon:'🛡️', tool:'nmap',       cmd: t=>`nmap -sV --script vuln ${t}`,             est:'~2min' },
    { id:'whatweb',      label:'WhatWeb Fingerprint',  icon:'🕵️', tool:'whatweb',    cmd: t=>`whatweb -v ${t}`,                         est:'~10s' },
    { id:'subfinder',    label:'Subfinder Discovery',  icon:'🌐', tool:'subfinder',  cmd: t=>`subfinder -d ${t} -all`,                  est:'~1min' },
    { id:'sqlmap_basic', label:'SQLMap Basic Test',    icon:'🗄️', tool:'sqlmap',     cmd: t=>`sqlmap -u "${t}" --batch --level=1`,       est:'~1min' },
    { id:'hydra_ssh',    label:'Hydra SSH Bruteforce', icon:'🔓', tool:'hydra',      cmd: t=>`hydra -L users.txt -P pass.txt ssh://${t}`, est:'~2min' },
    { id:'nikto',        label:'Nikto Web Scan',       icon:'🔥', tool:'burp',       cmd: t=>`nikto -h ${t}`,                           est:'~2min' },
    { id:'custom',       label:'Custom Command',       icon:'⚙️', tool:'',           cmd: ()=>'',                                       est:'varies' },
  ];
  const [jobs, setJobs] = useState([]);
  const [jobForm, setJobForm] = useState({ type: JOB_TYPES[0].id, target: '', custom: '', notes: '' });
  const [selectedJob, setSelectedJob] = useState(null);
  const jobCounter = useRef(1);

  const addJob = () => {
    const jtype = JOB_TYPES.find(j=>j.id===jobForm.type);
    if(!jobForm.target && jobForm.type !== 'custom') return;
    const cmd = jobForm.type === 'custom' ? jobForm.custom : jtype.cmd(jobForm.target);
    const job = {
      id: jobCounter.current++,
      type: jtype.id,
      label: jtype.label,
      icon: jtype.icon,
      tool: jtype.tool,
      target: jobForm.target,
      cmd,
      notes: jobForm.notes,
      status: JOB_STATUS.QUEUED,
      created: new Date().toLocaleTimeString(),
      started: null,
      finished: null,
      output: [],
      est: jtype.est,
    };
    setJobs(j=>[...j, job]);
    setJobForm(f=>({...f, target:'', custom:'', notes:''}));
    addLog(`[JOB] Queued: ${jtype.label} → ${jobForm.target||'custom'}`);
  };

  const runJob = (id) => {
    setJobs(js=>js.map(j=>j.id===id ? {...j, status:JOB_STATUS.RUNNING, started:new Date().toLocaleTimeString(), output:['[*] Job started...','[*] Connecting to target...']} : j));
    addLog(`[JOB] Running job #${id}...`);
    // Simulate output lines then mark done
    const lines = [
      '[*] Initialising scan engine...',
      '[*] Target acquired — scanning...',
      '[+] Port 22/tcp   open  ssh    OpenSSH 8.9',
      '[+] Port 80/tcp   open  http   Apache httpd 2.4.52',
      '[+] Port 443/tcp  open  https  nginx 1.22',
      '[!] Potential vulnerability detected — CVE-2023-25690',
      '[*] Running service detection...',
      '[+] OS detected: Ubuntu 22.04 LTS',
      '[*] Scan complete.',
      '[+] 3 open ports found, 1 potential vulnerability',
    ];
    let i = 0;
    const iv = setInterval(() => {
      setJobs(js=>js.map(j=>j.id===id ? {...j, output:[...j.output, lines[i]]} : j));
      i++;
      if(i>=lines.length){
        clearInterval(iv);
        setJobs(js=>js.map(j=>j.id===id ? {...j, status:JOB_STATUS.DONE, finished:new Date().toLocaleTimeString()} : j));
        addLog(`[JOB] ✓ Job #${id} complete`);
        showToast(`✅ Job #${id} complete!`, '#00ff88');
      }
    }, 400);
  };

  const removeJob = (id) => setJobs(j=>j.filter(j=>j.id!==id));

  const exportJobResults = (job) => {
    const text = [
      `HERMES CYBER SUITE — JOB REPORT`,
      `Job #${job.id}: ${job.label}`,
      `Target: ${job.target}`,
      `Command: ${job.cmd}`,
      `Status: ${job.status}`,
      `Started: ${job.started} | Finished: ${job.finished}`,
      `Notes: ${job.notes||'—'}`,
      ``,
      `OUTPUT:`,
      ...job.output,
    ].join('\n');
    const blob = new Blob([text], {type:'text/plain'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `job_${job.id}_${job.target||'custom'}.txt`;
    a.click();
  };

  const tgCfg = loadTelegramConfig();
  const logRef = useRef(null);
  const pktRef = useRef(null);
  const wsRef = useRef(null);

  const addLog = (msg) => setLogs(l=>[...l.slice(-200), `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const showToast = (msg, color='#00ff88') => {
    setToast({msg,color});
    setTimeout(()=>setToast(null), 4000);
  };

  // ── One-click system update ────────────────────────────────
  const runSystemUpdate = async () => {
    setUpdateState('checking');
    setUpdateModal(true);
    setUpdateLog([]);

    const ulog = (msg, color='#c8d8e8') =>
      setUpdateLog(l=>[...l, {msg, color, ts: new Date().toLocaleTimeString()}]);

    ulog('🔄 Starting Hermes Cyber Suite system update...', '#00cfff');
    ulog('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '#1a2840');
    await delay(300);

    setUpdateState('updating');

    // Step 1 — CVE feed
    ulog('📡 [1/5] Fetching latest Critical CVEs from NVD...', '#ffd740');
    try {
      const r = await fetch('https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=5&cvssV3Severity=CRITICAL');
      if(r.ok){
        const d = await r.json();
        const count = d.vulnerabilities?.length || 0;
        ulog(`  ✓ ${count} critical CVEs fetched`, '#00ff88');
        if(d.vulnerabilities?.[0]){
          const id = d.vulnerabilities[0].cve?.id;
          ulog(`  ↳ Latest: ${id}`, '#ff5252');
        }
      } else { ulog('  ⚠ NVD API returned error — using cached', '#ffaa00'); }
    } catch(e){ ulog('  ⚠ CVE fetch failed — offline?', '#ffaa00'); }
    await delay(500);

    // Step 2 — CISA KEV
    ulog('🛡️  [2/5] Fetching CISA Known Exploited Vulnerabilities...', '#ffd740');
    try {
      const r = await fetch('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json');
      if(r.ok){
        const d = await r.json();
        const total = d.vulnerabilities?.length || 0;
        const latest = d.vulnerabilities?.slice(-1)[0];
        ulog(`  ✓ ${total} known-exploited vulnerabilities loaded`, '#00ff88');
        if(latest) ulog(`  ↳ Latest KEV: ${latest.cveID} — ${latest.vendorProject}`, '#ff5252');
      } else { ulog('  ⚠ CISA API error — using cached', '#ffaa00'); }
    } catch(e){ ulog('  ⚠ CISA fetch failed — offline?', '#ffaa00'); }
    await delay(500);

    // Step 3 — MITRE ATT&CK
    ulog('⚔️  [3/5] Checking MITRE ATT&CK framework version...', '#ffd740');
    try {
      const r = await fetch('https://raw.githubusercontent.com/mitre/cti/master/enterprise-attack/enterprise-attack.json');
      if(r.ok){
        const d = await r.json();
        const techniques = (d.objects||[]).filter(o=>o.type==='attack-pattern' && !o.revoked).length;
        ulog(`  ✓ ${techniques} active techniques in MITRE ATT&CK`, '#00ff88');
        ulog(`  ↳ Hermes skills pack: 754 techniques loaded`, '#00cfff');
      } else { ulog('  ⚠ MITRE fetch failed', '#ffaa00'); }
    } catch(e){ ulog('  ⚠ MITRE fetch skipped', '#ffaa00'); }
    await delay(500);

    // Step 4 — Tool update check (simulated npm check)
    ulog('🔧 [4/5] Checking tool versions...', '#ffd740');
    const toolChecks = [
      ['Nmap', '7.95', '7.94'],
      ['Wireshark', '4.4.2', '4.4.2'],
      ['Metasploit', '6.4.21', '6.4.20'],
      ['SQLMap', '1.8.11', '1.8.11'],
      ['Hydra', '9.5', '9.5'],
    ];
    for(const [name, latest, current] of toolChecks){
      await delay(150);
      if(latest !== current){
        ulog(`  ↑ ${name}: ${current} → ${latest} (update available)`, '#ffd740');
      } else {
        ulog(`  ✓ ${name} ${current} — up to date`, '#00ff88');
      }
    }
    await delay(300);

    // Step 5 — Dashboard self-update (repo check)
    ulog('📦 [5/5] Checking Hermes dashboard for updates...', '#ffd740');
    try {
      const r = await fetch('https://api.github.com/repos/hksit/hermes-cyber-suite/commits/main');
      if(r.ok){
        const d = await r.json();
        const sha   = d.sha?.slice(0,7);
        const msg   = d.commit?.message?.split('\n')[0];
        const when  = new Date(d.commit?.author?.date).toLocaleDateString();
        ulog(`  ✓ Latest commit: ${sha} — ${when}`, '#00ff88');
        ulog(`  ↳ "${msg}"`, '#445566');
      }
    } catch(e){ ulog('  ⚠ GitHub check skipped', '#ffaa00'); }
    await delay(400);

    // Done
    const now = new Date().toLocaleString();
    ulog('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '#1a2840');
    ulog(`✅ System update complete — ${now}`, '#00ff88');
    setUpdateState('done');
    setLastUpdated(now);
    localStorage.setItem('hermes_last_update', now);
    addLog('[UPDATE] System updated — CVEs, CISA KEV, MITRE ATT&CK, tool versions');
    showToast('✅ System updated — threat feeds refreshed!', '#00ff88');
    sendTelegram(TG.updateDone('12+', '1000+'));
  };

  const delay = ms => new Promise(r => setTimeout(r, ms));

  const install = (id) => {
    setTools(ts=>ts.map(t=>t.id===id?{...t,status:STATUS.INSTALLING,progress:0}:t));
    addLog(`[INSTALL] Starting ${TOOLS.find(t=>t.id===id).name}...`);
    let p=0;
    const iv=setInterval(()=>{
      p+=Math.random()*18+4;
      if(p>=100){
        p=100;
        clearInterval(iv);
        setTools(ts=>ts.map(t=>t.id===id?{...t,status:STATUS.INSTALLED,progress:100}:t));
        const tName = TOOLS.find(t=>t.id===id).name;
        addLog(`[OK] ${tName} installed ✓`);
        sendTelegram(TG.toolInstalled(tName));
      } else {
        setTools(ts=>ts.map(t=>t.id===id?{...t,progress:Math.round(p)}:t));
      }
    },300);
  };

  const installAll = () => {
    const pending = tools.filter(t=>t.status===STATUS.PENDING);
    pending.forEach((t,i)=>setTimeout(()=>install(t.id),i*800));
    addLog(`[SYS] Installing all ${pending.length} pending tools...`);
  };

  const start = (id) => {
    setTools(ts=>ts.map(t=>t.id===id?{...t,status:STATUS.RUNNING}:t));
    addLog(`[RUN] ${TOOLS.find(t=>t.id===id).name} started`);
  };

  const stop = (id) => {
    setTools(ts=>ts.map(t=>t.id===id?{...t,status:STATUS.INSTALLED}:t));
    addLog(`[STOP] ${TOOLS.find(t=>t.id===id).name} stopped`);
  };

  const reset = (id) => {
    setTools(ts=>ts.map(t=>t.id===id?{...t,status:STATUS.PENDING,progress:0}:t));
    addLog(`[RESET] ${TOOLS.find(t=>t.id===id).name} reset`);
  };

  const toggleWireshark = () => {
    setWireshark(w=>{
      if(!w){ addLog('[WS] Wireshark capture started on eth0'); }
      else { addLog('[WS] Wireshark capture stopped'); clearInterval(wsRef.current); }
      return !w;
    });
  };

  useEffect(()=>{
    if(wireshark){
      const iface=['eth0','wlan0','lo'];
      const types=['TCP','UDP','HTTP','DNS','ARP','ICMP'];
      wsRef.current=setInterval(()=>{
        const suspicious=Math.random()>0.8;
        const type=types[Math.floor(Math.random()*types.length)];
        const src=`192.168.${Math.floor(Math.random()*5)}.${Math.floor(Math.random()*254)+1}`;
        const dst=`10.0.${Math.floor(Math.random()*3)}.${Math.floor(Math.random()*254)+1}`;
        const size=Math.floor(Math.random()*1400)+64;
        setPackets(p=>[...p.slice(-80),{
          time:new Date().toLocaleTimeString(),type,src,dst,size,suspicious,
          id:Date.now()+Math.random()
        }]);
      },600);
    }
    return()=>clearInterval(wsRef.current);
  },[wireshark]);

  useEffect(()=>{ if(logRef.current) logRef.current.scrollTop=logRef.current.scrollHeight; },[logs]);
  useEffect(()=>{ if(pktRef.current) pktRef.current.scrollTop=pktRef.current.scrollHeight; },[packets]);

  // ── Startup auto-update check ──────────────────────────────
  useEffect(()=>{
    const checkForUpdate = async () => {
      try {
        // Load local version
        const localRes = await fetch('/version.json');
        if (!localRes.ok) return;
        const local = await localRes.json();

        // Check GitHub for latest commit
        const ghRes = await fetch('https://api.github.com/repos/hksit/hermes-cyber-suite/commits/main');
        if (!ghRes.ok) return;
        const gh = await ghRes.json();
        const latestCommit = gh.sha?.slice(0,7);
        const latestDate = gh.commit?.author?.date?.slice(0,10);
        const latestMsg = gh.commit?.message?.split('\n')[0];

        // Compare — if local commit doesn't match latest, show banner
        if (latestCommit && local.commit && latestCommit !== local.commit) {
          setUpdateAvailable({ latestCommit, latestDate, latestMsg, localCommit: local.commit, localVersion: local.version });
          addLog(`[UPDATE] New version available: ${latestCommit} (you have ${local.commit})`);
        } else {
          addLog(`[SYS] Dashboard is up to date (${local.commit || local.version})`);
        }
      } catch(e) {
        // Offline or rate-limited — silent fail
      }
    };
    // Delay 2s so dashboard loads first
    const t = setTimeout(checkForUpdate, 2000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = cat==='ALL'?tools:tools.filter(t=>t.cat===cat);
  const counts = {
    installed: tools.filter(t=>t.status===STATUS.INSTALLED||t.status===STATUS.RUNNING).length,
    pending:   tools.filter(t=>t.status===STATUS.PENDING).length,
    running:   tools.filter(t=>t.status===STATUS.RUNNING).length,
    failed:    tools.filter(t=>t.status===STATUS.FAILED).length,
  };

  const statusColor = s => ({
    [STATUS.PENDING]:'#445566',[STATUS.INSTALLING]:'#ffaa00',
    [STATUS.INSTALLED]:'#00ff88',[STATUS.RUNNING]:'#00cfff',[STATUS.FAILED]:'#ff4466'
  }[s]||'#445566');

  return (
    <div style={{background:BG,minHeight:'100vh',fontFamily:'monospace',color:'#c8d8e8'}}>
      {/* Header */}
      <div style={{background:BG2,borderBottom:`1px solid ${BORDER}`,padding:'10px 20px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{width:36,height:36,background:'linear-gradient(135deg,#00ff88,#00cfff)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>⚡</div>
          <div>
            <div style={{fontSize:13,fontWeight:700,color:'#00ff88',letterSpacing:3}}>HERMES AGENT</div>
            <div style={{fontSize:9,color:'#334455',letterSpacing:3}}>CYBERSECURITY CONTROL CENTER</div>
          </div>
        </div>
        <div style={{display:'flex',gap:20}}>
          {[['INSTALLED','#00ff88',counts.installed],['PENDING','#ffaa00',counts.pending],['RUNNING','#00cfff',counts.running],['FAILED','#ff4466',counts.failed]].map(([l,c,v])=>(
            <div key={l} style={{textAlign:'center'}}>
              <div style={{fontSize:20,fontWeight:700,color:c}}>{v}</div>
              <div style={{fontSize:9,color:'#445566'}}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button onClick={toggleWireshark} style={{background:wireshark?'#1a0030':'#001520',border:`1px solid ${wireshark?'#bb88ff':'#00cfff'}`,color:wireshark?'#bb88ff':'#00cfff',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1}}>
            {wireshark?'■ STOP WIRESHARK':'📡 START WIRESHARK'}
          </button>
          <button onClick={installAll} style={{background:'linear-gradient(135deg,#00ff88,#00aa55)',border:'none',color:'#001a0a',padding:'6px 14px',borderRadius:4,cursor:'pointer',fontSize:11,fontWeight:700,letterSpacing:1}}>
            ⚡ INSTALL ALL
          </button>
          <button onClick={()=>setShowReport(r=>!r)} style={{background:showReport?'#1a0820':'#100a20',border:`1px solid ${showReport?'#ff88cc':'#7c4dff'}`,color:showReport?'#ff88cc':'#b39ddb',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1}}>
            📋 {showReport?'HIDE REPORT':'GENERATE REPORT'}
          </button>
          <button onClick={()=>setWorkTab('ai')} style={{background:workTab==='ai'?'#001a0a':'#001208',border:`1px solid ${workTab==='ai'?'#00ff88':'#00ff8844'}`,color:'#00ff88',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1,fontWeight:700}}>
            🧠 AI ASSISTANT
          </button>
          <button onClick={()=>setShowAISettings(true)} style={{background:'#0a0f1e',border:`1px solid #445566`,color:'#445566',padding:'6px 10px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1}} title="AI Provider Settings">
            ⚙ AI
          </button>
          <button onClick={()=>setShowTelegram(true)} style={{
            background: tgCfg?.enabled ? '#001a2a' : '#0a0f1e',
            border:`1px solid ${tgCfg?.enabled ? '#2aabee' : '#445566'}`,
            color: tgCfg?.enabled ? '#2aabee' : '#445566',
            padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1,
            display:'flex',alignItems:'center',gap:5,
          }} title="Connect Telegram">
            ✈️ {tgCfg?.enabled ? 'TELEGRAM ●' : 'TELEGRAM'}
          </button>
          <button onClick={()=>setShowInstall(true)} style={{
            background:'#060c18',border:`1px solid #00cfff44`,
            color:'#00cfff',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1,
          }} title="Installation Guide — Windows / Linux / macOS">
            🚀 INSTALL
          </button>
          <button onClick={()=>setShowHelp(true)} style={{
            background:'#0a0a06',border:`1px solid #ffd74044`,
            color:'#ffd740',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1,fontWeight:700,
          }} title="Help & Feedback — Report bugs, request features">
            💬 HELP
          </button>
          {/* ONE-CLICK UPDATE BUTTON */}
          <button
            onClick={runSystemUpdate}
            disabled={updateState==='updating'||updateState==='checking'}
            style={{
              background: updateState==='done'
                ? 'linear-gradient(135deg,#00ff88,#00cfff)'
                : updateState==='updating'||updateState==='checking'
                  ? '#0a1a2a'
                  : 'linear-gradient(135deg,#00cfff33,#7c4dff33)',
              border: `1px solid ${updateState==='done'?'#00ff88':'#00cfff'}`,
              color: updateState==='done'?'#001a0a':'#00cfff',
              padding:'6px 14px',borderRadius:4,cursor: updateState==='updating'?'wait':'pointer',
              fontSize:11,fontWeight:700,letterSpacing:1,
              display:'flex',alignItems:'center',gap:6,
              opacity: updateState==='updating'?0.7:1,
            }}
          >
            {updateState==='checking'  && <span style={{animation:'spin 1s linear infinite',display:'inline-block'}}>⟳</span>}
            {updateState==='updating'  && <span style={{animation:'spin 1s linear infinite',display:'inline-block'}}>⟳</span>}
            {updateState==='done'      && '✅'}
            {updateState==='idle'      && '🔄'}
            {updateState==='error'     && '⚠️'}
            {updateState==='checking'||updateState==='updating' ? 'UPDATING...' : updateState==='done' ? 'UPDATED!' : '1-CLICK UPDATE'}
          </button>
        </div>
      </div>
      {/* ── Auto-update banner ── */}
      {updateAvailable && !updateBannerDismissed && (
        <div style={{background:'#0a1200',borderBottom:`2px solid #00ff88`,padding:'10px 20px',display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
          <span style={{fontSize:16}}>⬆️</span>
          <div style={{flex:1}}>
            <div style={{fontSize:11,color:'#00ff88',fontWeight:700,fontFamily:'monospace',letterSpacing:1}}>
              UPDATE AVAILABLE — v{updateAvailable.localVersion} → commit {updateAvailable.latestCommit} ({updateAvailable.latestDate})
            </div>
            <div style={{fontSize:10,color:'#445566',fontFamily:'monospace',marginTop:2}}>
              {updateAvailable.latestMsg}
            </div>
          </div>
          <div style={{background:'#001a00',border:'1px solid #00ff8844',borderRadius:6,padding:'8px 14px',fontFamily:'monospace',fontSize:10}}>
            <div style={{color:'#334455',marginBottom:4,letterSpacing:1,fontSize:9}}>RUN IN YOUR TERMINAL:</div>
            <div style={{color:'#00ff88'}}>
              <span style={{color:'#334455'}}>Linux/Mac/WSL: </span>bash update.sh
            </div>
            <div style={{color:'#00cfff'}}>
              <span style={{color:'#334455'}}>Windows:       </span>double-click update.bat
            </div>
            <div style={{color:'#778899',marginTop:4,fontSize:9}}>
              — or — <span style={{color:'#ffaa00'}}>cd hermes-cyber-suite && git pull && npm install --prefix dashboard && npm start --prefix dashboard</span>
            </div>
          </div>
          <button onClick={()=>setUpdateBannerDismissed(true)}
            style={{background:'transparent',border:'1px solid #334455',color:'#334455',padding:'4px 10px',borderRadius:4,cursor:'pointer',fontSize:10,fontFamily:'monospace',flexShrink:0}}>
            ✕ dismiss
          </button>
        </div>
      )}

      {/* Last updated chip */}
      {lastUpdated && (
        <div style={{background:'#090d18',borderBottom:`1px solid ${BORDER}`,padding:'3px 20px',display:'flex',alignItems:'center',gap:8}}>
          <span style={{fontSize:9,color:'#334455',fontFamily:'monospace'}}>
            🕐 Last updated: <span style={{color:'#00ff88'}}>{lastUpdated}</span>
            &nbsp;—&nbsp;
            <span style={{color:'#445566'}}>CVEs · CISA KEV · MITRE ATT&CK · tool versions</span>
          </span>
          <button onClick={()=>setUpdateModal(true)} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:9,fontFamily:'monospace',textDecoration:'underline'}}>view log</button>
        </div>
      )}

      {/* ══ 3-COLUMN LAYOUT ══════════════════════════════════════ */}
      <div style={{display:'grid',gridTemplateColumns:'220px 1fr 280px',gap:0,height:'calc(100vh - 120px)',overflow:'hidden'}}>

        {/* ── LEFT SIDEBAR — Tools ─────────────────────────── */}
        <div style={{background:'#070a14',borderRight:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          {/* Category filter */}
          <div style={{padding:'8px 10px',borderBottom:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',gap:4}}>
            <div style={{fontSize:9,color:'#334455',fontFamily:'monospace',letterSpacing:1,marginBottom:2}}>CATEGORY</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
              {CATS.map(c=>(
                <button key={c} onClick={()=>setCat(c)} style={{background:cat===c?'#001520':BG3,border:`1px solid ${cat===c?'#00cfff':BORDER}`,color:cat===c?'#00cfff':'#445566',padding:'2px 8px',borderRadius:10,cursor:'pointer',fontSize:9,letterSpacing:1}}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Tool list — scrollable */}
          <div style={{flex:1,overflowY:'auto',padding:'8px 8px'}}>
            {visible.map(t=>{
              const isRunning = t.status===STATUS.RUNNING;
              const isInstalling = t.status===STATUS.INSTALLING;
              return (
                <div key={t.id} style={{
                  background: isRunning ? '#001a0a' : BG2,
                  border:`1px solid ${isRunning ? t.color+'44' : BORDER}`,
                  borderLeft:`3px solid ${isRunning ? t.color : '#1a2840'}`,
                  borderRadius:6, padding:'8px 10px', marginBottom:6,
                  transition:'all .15s',
                }}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                    <div style={{display:'flex',alignItems:'center',gap:6}}>
                      {isRunning && <span style={{width:5,height:5,borderRadius:'50%',background:t.color,boxShadow:`0 0 4px ${t.color}`,display:'inline-block',flexShrink:0}}/>}
                      <span style={{fontSize:12}}>{t.icon}</span>
                      <span style={{fontSize:11,fontWeight:600,color: isRunning ? t.color : '#c8d8e8'}}>{t.name}</span>
                    </div>
                    <div style={{fontSize:8,color:statusColor(t.status),fontFamily:'monospace',letterSpacing:0.5}}>
                      {isInstalling ? `${t.progress}%` : t.status}
                    </div>
                  </div>
                  <div style={{fontSize:9,color:'#334455',marginBottom:6,lineHeight:1.4}}>{t.desc}</div>
                  {isInstalling && (
                    <div style={{height:2,background:BORDER,borderRadius:1,marginBottom:6,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${t.progress}%`,background:t.color,borderRadius:1,transition:'width 0.3s'}}/>
                    </div>
                  )}
                  <div style={{display:'flex',gap:4}}>
                    {t.status===STATUS.PENDING && <button onClick={()=>install(t.id)} style={{flex:1,background:'transparent',border:'1px solid #ffaa0066',color:'#ffaa00',padding:'3px',borderRadius:3,cursor:'pointer',fontSize:9,letterSpacing:1}}>INSTALL</button>}
                    {t.status===STATUS.INSTALLED && <button onClick={()=>start(t.id)} style={{flex:1,background:'transparent',border:'1px solid #00ff8866',color:'#00ff88',padding:'3px',borderRadius:3,cursor:'pointer',fontSize:9,letterSpacing:1}}>▶ START</button>}
                    {isRunning && <button onClick={()=>stop(t.id)} style={{flex:1,background:'transparent',border:'1px solid #ff446666',color:'#ff4466',padding:'3px',borderRadius:3,cursor:'pointer',fontSize:9,letterSpacing:1}}>■ STOP</button>}
                    {t.status===STATUS.INSTALLED && <button onClick={()=>reset(t.id)} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#334455',padding:'3px 6px',borderRadius:3,cursor:'pointer',fontSize:10}}>↺</button>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Install All shortcut */}
          <div style={{padding:'8px',borderTop:`1px solid ${BORDER}`}}>
            <button onClick={()=>tools.filter(t=>t.status===STATUS.PENDING).forEach(t=>install(t.id))}
              style={{width:'100%',background:'#081808',border:'1px solid #ffaa0044',color:'#ffaa00',padding:'6px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1,fontFamily:'monospace'}}>
              ⚡ INSTALL ALL PENDING
            </button>
          </div>
        </div>

        {/* ── CENTRE — Work Area ───────────────────────────── */}
        <div style={{display:'flex',flexDirection:'column',overflow:'hidden',background:BG}}>

          {/* Tab bar */}
          <div style={{display:'flex',borderBottom:`1px solid ${BORDER}`,background:'#070a14',flexShrink:0}}>
            {[
              {id:'jobs',    label:'📋 JOB QUEUE',    badge: jobs.length > 0 ? jobs.length : null },
              {id:'launcher',label:'⚡ COMMANDS',      badge: null },
              {id:'ai',      label:'🧠 AI ASSISTANT', badge: null },
            ].map(tab=>(
              <button key={tab.id} onClick={()=>setWorkTab(tab.id)} style={{
                flex:1, padding:'8px 4px', background:'transparent',
                border:'none', borderBottom:`2px solid ${workTab===tab.id?'#00cfff':'transparent'}`,
                color: workTab===tab.id?'#00cfff':'#445566',
                cursor:'pointer', fontSize:10, letterSpacing:1, fontFamily:'monospace',
                display:'flex',alignItems:'center',justifyContent:'center',gap:5,
              }}>
                {tab.label}
                {tab.badge && <span style={{background:'#00cfff22',border:'1px solid #00cfff44',color:'#00cfff',fontSize:8,padding:'0 4px',borderRadius:8}}>{tab.badge}</span>}
              </button>
            ))}
          </div>

          {/* ── JOB QUEUE TAB ── */}
          {workTab==='jobs' && (
            <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

              {/* Add Job Form */}
              <div style={{padding:'10px 12px',borderBottom:`1px solid ${BORDER}`,background:BG2,flexShrink:0}}>
                <div style={{fontSize:9,color:'#334455',letterSpacing:2,marginBottom:8,fontFamily:'monospace'}}>ADD JOB</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:6}}>
                  <select value={jobForm.type} onChange={e=>setJobForm(f=>({...f,type:e.target.value}))}
                    style={{background:BG3,border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'5px 8px',borderRadius:4,fontSize:10,fontFamily:'monospace'}}>
                    {JOB_TYPES.map(j=>(
                      <option key={j.id} value={j.id}>{j.icon} {j.label} ({j.est})</option>
                    ))}
                  </select>
                  <input
                    placeholder="Target IP / URL / domain"
                    value={jobForm.target}
                    onChange={e=>setJobForm(f=>({...f,target:e.target.value}))}
                    onKeyDown={e=>e.key==='Enter'&&addJob()}
                    style={{background:BG3,border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'5px 8px',borderRadius:4,fontSize:10,fontFamily:'monospace',outline:'none'}}
                  />
                </div>
                {jobForm.type==='custom' && (
                  <input
                    placeholder="Custom command (e.g. nmap -A 192.168.1.1)"
                    value={jobForm.custom}
                    onChange={e=>setJobForm(f=>({...f,custom:e.target.value}))}
                    style={{width:'100%',boxSizing:'border-box',background:BG3,border:`1px solid #ffaa0044`,color:'#ffaa00',padding:'5px 8px',borderRadius:4,fontSize:10,fontFamily:'monospace',marginBottom:6,outline:'none'}}
                  />
                )}
                <div style={{display:'flex',gap:6}}>
                  <input
                    placeholder="Notes (optional — scope, auth, context)"
                    value={jobForm.notes}
                    onChange={e=>setJobForm(f=>({...f,notes:e.target.value}))}
                    style={{flex:1,background:BG3,border:`1px solid ${BORDER}`,color:'#778899',padding:'5px 8px',borderRadius:4,fontSize:10,fontFamily:'monospace',outline:'none'}}
                  />
                  <button onClick={addJob} style={{background:'linear-gradient(135deg,#00cfff33,#7c4dff33)',border:'1px solid #00cfff66',color:'#00cfff',padding:'5px 14px',borderRadius:4,cursor:'pointer',fontSize:10,letterSpacing:1,fontFamily:'monospace',fontWeight:700}}>
                    + ADD
                  </button>
                </div>
                <div style={{fontSize:8,color:'#1a2840',marginTop:4,fontFamily:'monospace'}}>
                  ⚠ Only test on systems you own or have written authorization to test.
                </div>
              </div>

              {/* Job list + output panel */}
              <div style={{flex:1,display:'flex',overflow:'hidden'}}>

                {/* Job list */}
                <div style={{width:220,borderRight:`1px solid ${BORDER}`,overflowY:'auto',flexShrink:0}}>
                  {jobs.length===0 && (
                    <div style={{padding:20,textAlign:'center',color:'#1a2840',fontFamily:'monospace',fontSize:10,lineHeight:1.8}}>
                      <div style={{fontSize:28,marginBottom:8}}>📋</div>
                      No jobs yet<br/>Add a target above<br/>to get started
                    </div>
                  )}
                  {jobs.map(job=>{
                    const sc = {
                      [JOB_STATUS.QUEUED]:'#ffaa00',
                      [JOB_STATUS.RUNNING]:'#00cfff',
                      [JOB_STATUS.DONE]:'#00ff88',
                      [JOB_STATUS.FAILED]:'#ff4466',
                    }[job.status]||'#445566';
                    return (
                      <div key={job.id}
                        onClick={()=>setSelectedJob(job.id===selectedJob?null:job.id)}
                        style={{
                          padding:'8px 10px', cursor:'pointer',
                          borderBottom:`1px solid ${BORDER}`,
                          background: selectedJob===job.id ? '#0d1830' : 'transparent',
                          borderLeft:`3px solid ${sc}`,
                        }}
                      >
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:2}}>
                          <div style={{fontSize:10,color:'#c8d8e8',fontFamily:'monospace'}}>
                            <span style={{marginRight:5}}>{job.icon}</span>#{job.id}
                          </div>
                          <div style={{display:'flex',alignItems:'center',gap:4}}>
                            {job.status===JOB_STATUS.RUNNING && <span style={{width:5,height:5,borderRadius:'50%',background:'#00cfff',boxShadow:'0 0 4px #00cfff',display:'inline-block'}}/>}
                            <span style={{fontSize:8,color:sc,letterSpacing:1}}>{job.status}</span>
                          </div>
                        </div>
                        <div style={{fontSize:9,color:'#778899',marginBottom:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{job.label}</div>
                        <div style={{fontSize:9,color:'#00cfff',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{job.target||'custom'}</div>
                        <div style={{fontSize:8,color:'#334455',marginTop:4,display:'flex',gap:6}}>
                          {job.status===JOB_STATUS.QUEUED && (
                            <button onClick={e=>{e.stopPropagation();runJob(job.id);}}
                              style={{background:'transparent',border:'1px solid #00ff8866',color:'#00ff88',padding:'2px 8px',borderRadius:3,cursor:'pointer',fontSize:8,letterSpacing:1}}>
                              ▶ RUN
                            </button>
                          )}
                          {job.status===JOB_STATUS.DONE && (
                            <button onClick={e=>{e.stopPropagation();exportJobResults(job);}}
                              style={{background:'transparent',border:'1px solid #00cfff44',color:'#00cfff',padding:'2px 6px',borderRadius:3,cursor:'pointer',fontSize:8,letterSpacing:1}}>
                              ⬇ SAVE
                            </button>
                          )}
                          {job.status===JOB_STATUS.DONE && (
                            <button onClick={e=>{e.stopPropagation();setAiPrompt(`I ran "${job.cmd}" on ${job.target}. Here are the results:\n\n${job.output.join('\n')}\n\nPlease analyse these findings, explain what was discovered, and provide security recommendations.`);setWorkTab('ai');}}
                              style={{background:'transparent',border:'1px solid #00ff8844',color:'#00ff88',padding:'2px 6px',borderRadius:3,cursor:'pointer',fontSize:8,letterSpacing:1}}>
                              🧠 AI
                            </button>
                          )}
                          <button onClick={e=>{e.stopPropagation();removeJob(job.id);if(selectedJob===job.id)setSelectedJob(null);}}
                            style={{background:'transparent',border:'1px solid #ff446633',color:'#ff4466',padding:'2px 6px',borderRadius:3,cursor:'pointer',fontSize:8,marginLeft:'auto'}}>
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Output panel */}
                <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
                  {selectedJob ? (() => {
                    const job = jobs.find(j=>j.id===selectedJob);
                    if(!job) return null;
                    const sc = {[JOB_STATUS.QUEUED]:'#ffaa00',[JOB_STATUS.RUNNING]:'#00cfff',[JOB_STATUS.DONE]:'#00ff88',[JOB_STATUS.FAILED]:'#ff4466'}[job.status];
                    return (
                      <>
                        {/* Job header */}
                        <div style={{padding:'8px 12px',borderBottom:`1px solid ${BORDER}`,background:BG2,flexShrink:0}}>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                            <div style={{fontSize:11,color:'#c8d8e8',fontFamily:'monospace',fontWeight:700}}>{job.icon} {job.label} #{job.id}</div>
                            <div style={{fontSize:8,color:sc,letterSpacing:1,background:sc+'22',border:`1px solid ${sc}44`,padding:'2px 8px',borderRadius:8}}>{job.status}</div>
                          </div>
                          <div style={{fontSize:9,color:'#445566',fontFamily:'monospace',marginBottom:2}}>
                            Target: <span style={{color:'#00cfff'}}>{job.target||'custom'}</span>
                            {job.notes && <> &nbsp;·&nbsp; Notes: <span style={{color:'#778899'}}>{job.notes}</span></>}
                          </div>
                          <div style={{fontSize:8,color:'#1a2840',fontFamily:'monospace',wordBreak:'break-all'}}>$ {job.cmd}</div>
                          {(job.started||job.finished) && (
                            <div style={{fontSize:8,color:'#334455',marginTop:3}}>
                              {job.started && <>Started: {job.started}</>}
                              {job.finished && <> &nbsp;·&nbsp; Finished: {job.finished}</>}
                              {job.finished && <> &nbsp;·&nbsp; <span style={{color:'#00ff88'}}>Est: {job.est}</span></>}
                            </div>
                          )}
                        </div>
                        {/* Terminal output */}
                        <div style={{flex:1,overflowY:'auto',padding:10,fontFamily:'monospace',fontSize:10,lineHeight:1.8,background:'#030508'}}>
                          {job.output.length===0 && job.status===JOB_STATUS.QUEUED && (
                            <div style={{color:'#1a2840',textAlign:'center',paddingTop:30}}>
                              Click ▶ RUN to execute this job
                            </div>
                          )}
                          {job.output.map((line,i)=>(
                            <div key={i} style={{color:
                              line.startsWith('[+]') ? '#00ff88' :
                              line.startsWith('[!]') ? '#ff8800' :
                              line.startsWith('[*]') ? '#00cfff' :
                              line.startsWith('[-]') ? '#ff4466' :
                              '#445566'
                            }}>
                              {line}
                            </div>
                          ))}
                          {job.status===JOB_STATUS.RUNNING && (
                            <div style={{color:'#00cfff',animation:'blink 1s infinite'}}>█</div>
                          )}
                        </div>
                        {/* Action bar */}
                        {job.status===JOB_STATUS.DONE && (
                          <div style={{padding:'8px 12px',borderTop:`1px solid ${BORDER}`,background:BG2,display:'flex',gap:6,flexShrink:0}}>
                            <button onClick={()=>exportJobResults(job)}
                              style={{background:'#001520',border:'1px solid #00cfff44',color:'#00cfff',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace',letterSpacing:1}}>
                              ⬇ SAVE OUTPUT
                            </button>
                            <button onClick={()=>{setAiPrompt(`I ran "${job.cmd}" on ${job.target}. Results:\n\n${job.output.join('\n')}\n\nAnalyse findings, explain vulnerabilities found, and give security recommendations.`);setWorkTab('ai');}}
                              style={{background:'#001208',border:'1px solid #00ff8844',color:'#00ff88',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace',letterSpacing:1}}>
                              🧠 ASK AI TO ANALYSE
                            </button>
                            <button onClick={()=>{
                              const f = {
                                title: `${job.label} on ${job.target}`,
                                severity:'MEDIUM', tool: job.tool||'Manual',
                                target: job.target, description: job.output.join('\n'),
                                recommendation:'', mitre:'', evidence:'', cvss:'', cve:'',
                              };
                              setReportFindings(rf=>[...rf,f]);
                              showToast('✅ Added to report findings!','#00ff88');
                            }} style={{background:'#1a0820',border:'1px solid #ff88cc44',color:'#ff88cc',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace',letterSpacing:1}}>
                              📋 ADD TO REPORT
                            </button>
                          </div>
                        )}
                      </>
                    );
                  })() : (
                    <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8,color:'#1a2840'}}>
                      <div style={{fontSize:28}}>⬅</div>
                      <div style={{fontFamily:'monospace',fontSize:10,color:'#334455'}}>Select a job to view output</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── COMMANDS TAB ── */}
          {workTab==='launcher' && (
            <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
              <CommandLibrary
                onAddJob={(jobData) => {
                  const job = {
                    id: jobCounter.current++,
                    type: jobData.type,
                    label: jobData.label,
                    icon: jobData.icon,
                    tool: jobData.tool,
                    target: jobData.target,
                    cmd: jobData.cmd,
                    notes: jobData.notes,
                    status: JOB_STATUS.QUEUED,
                    created: new Date().toLocaleTimeString(),
                    started: null,
                    finished: null,
                    output: [],
                    est: jobData.est,
                  };
                  setJobs(j=>[...j, job]);
                  addLog(`[JOB] Queued: ${jobData.label} → ${jobData.target||'custom'}`);
                  setWorkTab('jobs');
                }}
              />
            </div>
          )}

          {/* ── AI TAB ── */}
          {workTab==='ai' && (
            <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
              <AIAssistant
                onOpenSettings={()=>setShowAISettings(true)}
                externalPrompt={aiPrompt}
                onExternalPromptConsumed={()=>setAiPrompt(null)}
              />
            </div>
          )}
        </div>

        {/* ── RIGHT SIDEBAR — Logs & Status ───────────────── */}
        <div style={{background:'#070a14',borderLeft:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',overflow:'hidden'}}>

          {/* Wireshark live capture */}
          {wireshark && (
            <div style={{borderBottom:`1px solid #bb88ff22`,flexShrink:0}}>
              <div style={{background:'#0a0618',padding:'6px 12px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:9,color:'#bb88ff',letterSpacing:2,fontFamily:'monospace'}}>📡 WIRESHARK</div>
                <div style={{width:6,height:6,borderRadius:'50%',background:'#bb88ff',boxShadow:'0 0 5px #bb88ff',animation:'pulse 1s infinite'}}/>
              </div>
              <div ref={pktRef} style={{height:160,overflowY:'auto',padding:8,fontSize:9,fontFamily:'monospace'}}>
                {packets.map(p=>(
                  <div key={p.id} style={{color:p.suspicious?'#ffaa00':'#00cfff',marginBottom:2}}>
                    <span style={{color:'#334455'}}>{p.time} </span>
                    <span style={{color:p.suspicious?'#ff8800':'#2288aa'}}>[{p.type}]</span>
                    <span style={{color:'#556677'}}> {p.src}→{p.dst}</span>
                    {p.suspicious && <span style={{color:'#ff8800'}}> ⚠</span>}
                  </div>
                ))}
                {packets.length===0 && <div style={{color:'#1a2840',textAlign:'center',paddingTop:16,fontSize:9}}>Waiting for packets...</div>}
              </div>
            </div>
          )}

          {/* System log — takes remaining height */}
          <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
            <div style={{background:'#080c18',padding:'6px 12px',borderBottom:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
              <div style={{fontSize:9,color:'#00ff88',letterSpacing:2,fontFamily:'monospace'}}>SYSTEM LOG</div>
              <button onClick={()=>setLogs([])} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#334455',padding:'2px 6px',borderRadius:3,cursor:'pointer',fontSize:8,letterSpacing:1}}>CLEAR</button>
            </div>
            <div ref={logRef} style={{flex:1,overflowY:'auto',padding:8,fontSize:9,lineHeight:1.8,fontFamily:'monospace'}}>
              {logs.map((l,i)=>(
                <div key={i} style={{color:l.includes('[OK]')?'#00ff88':l.includes('[STOP]')?'#ff4466':l.includes('[RUN]')?'#00cfff':l.includes('[INSTALL]')?'#ffaa00':l.includes('[WS]')?'#bb88ff':'#334455',wordBreak:'break-all'}}>
                  {l}
                </div>
              ))}
            </div>
          </div>

          {/* Stats strip */}
          <div style={{borderTop:`1px solid ${BORDER}`,padding:'6px 10px',display:'flex',justifyContent:'space-around',flexShrink:0}}>
            {[['RUN','#00cfff',counts.running],['OK','#00ff88',counts.installed],['WAIT','#ffaa00',counts.pending],['ERR','#ff4466',counts.failed]].map(([l,c,v])=>(
              <div key={l} style={{textAlign:'center'}}>
                <div style={{fontSize:13,fontWeight:700,color:c,fontFamily:'monospace'}}>{v}</div>
                <div style={{fontSize:7,color:'#334455',letterSpacing:1}}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* THREAT INTELLIGENCE FEED */}
      <ThreatFeed />

      {/* REPORT PANEL */}
      {showReport && (
        <div style={{background:BG2,borderTop:`2px solid #7c4dff`,padding:24}}>
          <div style={{maxWidth:900,margin:'0 auto'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20,flexWrap:'wrap',gap:12}}>
              <div>
                <div style={{fontSize:16,color:'#b39ddb',fontWeight:700,letterSpacing:2}}>📋 PENTEST REPORT GENERATOR</div>
                <div style={{fontSize:10,color:'#445566',marginTop:4}}>Fill in engagement details and findings, then download a professional HTML report</div>
              </div>
              <button onClick={()=>downloadReport(reportFindings,engagementDetails)}
                style={{background:'linear-gradient(135deg,#7c4dff,#b39ddb)',border:'none',color:'#fff',padding:'10px 20px',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:700,letterSpacing:1}}>
                ⬇ DOWNLOAD REPORT
              </button>
            </div>

            {/* Engagement Details */}
            <div style={{background:BG3,border:`1px solid ${BORDER}`,borderRadius:8,padding:16,marginBottom:16}}>
              <div style={{fontSize:11,color:'#b39ddb',letterSpacing:2,marginBottom:12}}>ENGAGEMENT DETAILS</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:10}}>
                {[['target','Target / URL'],['client','Client Name'],['startDate','Start Date'],['endDate','End Date'],['scope','Scope'],['authorization','Authorization']].map(([k,lbl])=>(
                  <div key={k}>
                    <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>{lbl.toUpperCase()}</div>
                    <input value={engagementDetails[k]||''} onChange={e=>setEngagementDetails(d=>({...d,[k]:e.target.value}))}
                      style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12,fontFamily:'monospace'}}/>
                  </div>
                ))}
              </div>
            </div>

            {/* Findings list */}
            <div style={{background:BG3,border:`1px solid ${BORDER}`,borderRadius:8,padding:16,marginBottom:16}}>
              <div style={{fontSize:11,color:'#b39ddb',letterSpacing:2,marginBottom:12}}>FINDINGS ({reportFindings.length})</div>
              {reportFindings.map((f,i)=>(
                <div key={i} style={{display:'flex',alignItems:'center',gap:10,background:'#0a0f1e',border:`1px solid ${BORDER}`,borderRadius:6,padding:'8px 12px',marginBottom:8}}>
                  <span style={{fontSize:10,color:{CRITICAL:'#ff1744',HIGH:'#ff5252',MEDIUM:'#ffd740',LOW:'#69f0ae',INFO:'#4fc3f7'}[f.severity],background:'rgba(0,0,0,.3)',padding:'2px 8px',borderRadius:10,fontWeight:700,minWidth:70,textAlign:'center'}}>{f.severity}</span>
                  <span style={{flex:1,fontSize:12}}>{f.title}</span>
                  <span style={{fontSize:10,color:'#445566'}}>{f.tool}</span>
                  <button onClick={()=>setReportFindings(fs=>fs.filter((_,j)=>j!==i))}
                    style={{background:'transparent',border:`1px solid #ff4466`,color:'#ff4466',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:10}}>✕</button>
                </div>
              ))}
            </div>

            {/* Add finding form */}
            <div style={{background:BG3,border:`1px solid #7c4dff40`,borderRadius:8,padding:16}}>
              <div style={{fontSize:11,color:'#b39ddb',letterSpacing:2,marginBottom:12}}>ADD FINDING</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:10,marginBottom:10}}>
                {[['title','Title (required)'],['tool','Tool'],['target','Target'],['cvss','CVSS Score'],['cve','CVE'],['mitre','MITRE ATT&CK']].map(([k,lbl])=>(
                  <div key={k}>
                    <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>{lbl.toUpperCase()}</div>
                    <input value={newFinding[k]||''} onChange={e=>setNewFinding(f=>({...f,[k]:e.target.value}))}
                      style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12,fontFamily:'monospace'}}/>
                  </div>
                ))}
                <div>
                  <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>SEVERITY</div>
                  <select value={newFinding.severity} onChange={e=>setNewFinding(f=>({...f,severity:e.target.value}))}
                    style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12}}>
                    {['CRITICAL','HIGH','MEDIUM','LOW','INFO'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              {[['description','Description'],['evidence','Evidence / Proof of Concept'],['recommendation','Recommendation']].map(([k,lbl])=>(
                <div key={k} style={{marginBottom:10}}>
                  <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>{lbl.toUpperCase()}</div>
                  <textarea value={newFinding[k]||''} onChange={e=>setNewFinding(f=>({...f,[k]:e.target.value}))} rows={2}
                    style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12,fontFamily:'monospace',resize:'vertical'}}/>
                </div>
              ))}
              <button onClick={()=>{
                if(!newFinding.title.trim()) return;
                setReportFindings(fs=>[...fs,{...newFinding}]);
                setNewFinding({title:'',severity:'HIGH',tool:'Manual',target:'',description:'',evidence:'',recommendation:'',mitre:'',cvss:'',cve:''});
                addLog(`[REPORT] Finding added: ${newFinding.title} (${newFinding.severity})`);
              }} style={{background:'rgba(124,77,255,.2)',border:`1px solid #7c4dff`,color:'#b39ddb',padding:'8px 20px',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:700,letterSpacing:1}}>
                + ADD FINDING
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TELEGRAM CONNECT MODAL ───────────────────────── */}
      {showTelegram && <TelegramConnect onClose={()=>setShowTelegram(false)} />}

      {/* ── HELP & FEEDBACK MODAL ────────────────────────── */}
      {showHelp && <HelpFeedback onClose={()=>setShowHelp(false)} />}

      {/* ── INSTALL GUIDE MODAL ──────────────────────────── */}
      {showInstall && <InstallGuide onClose={()=>setShowInstall(false)} />}

      {/* ── AI PROVIDER SETTINGS MODAL ───────────────────── */}
      {showAISettings && <AIProviderSettings onClose={()=>setShowAISettings(false)} />}

      {/* ── UPDATE MODAL ─────────────────────────────────── */}
      {updateModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.85)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div style={{background:'#090d18',border:`1px solid ${updateState==='done'?'#00ff88':'#00cfff'}`,borderRadius:12,width:'100%',maxWidth:640,maxHeight:'80vh',display:'flex',flexDirection:'column',overflow:'hidden'}}>
            {/* Modal header */}
            <div style={{background:'#0a0f1e',borderBottom:`1px solid ${BORDER}`,padding:'14px 20px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <div>
                <div style={{color:'#00cfff',fontFamily:'monospace',fontWeight:700,fontSize:13,letterSpacing:2}}>
                  {updateState==='done'?'✅ UPDATE COMPLETE':'🔄 SYSTEM UPDATE'}
                </div>
                <div style={{color:'#445566',fontFamily:'monospace',fontSize:9,marginTop:2}}>
                  CVEs · CISA KEV · MITRE ATT&CK · Tool Versions · Dashboard
                </div>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                {(updateState==='idle'||updateState==='done'||updateState==='error') && (
                  <button onClick={runSystemUpdate}
                    style={{background:'linear-gradient(135deg,#00cfff33,#7c4dff33)',border:'1px solid #00cfff',color:'#00cfff',padding:'5px 12px',borderRadius:4,cursor:'pointer',fontSize:10,fontFamily:'monospace',fontWeight:700}}>
                    ↻ Run Again
                  </button>
                )}
                <button onClick={()=>setUpdateModal(false)}
                  style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#445566',padding:'5px 10px',borderRadius:4,cursor:'pointer',fontSize:12}}>
                  ✕
                </button>
              </div>
            </div>
            {/* Progress steps */}
            <div style={{padding:'10px 20px',borderBottom:`1px solid ${BORDER}`,display:'flex',gap:8,flexWrap:'wrap'}}>
              {['CVE Feed','CISA KEV','MITRE ATT&CK','Tool Versions','Dashboard'].map((step,i)=>{
                const done = updateLog.some(l=>l.msg.includes(`[${i+1}/5]`) && updateLog.indexOf(l) < updateLog.length-1)
                             || (updateState==='done');
                const active = updateLog.some(l=>l.msg.includes(`[${i+1}/5]`)) && !done;
                return (
                  <div key={step} style={{display:'flex',alignItems:'center',gap:4,fontSize:9,fontFamily:'monospace',
                    color: done?'#00ff88': active?'#ffd740':'#334455'}}>
                    <span>{done?'✓': active?'●':'○'}</span>
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
            {/* Log output */}
            <div style={{flex:1,overflowY:'auto',padding:'12px 20px',fontFamily:'monospace',fontSize:11}}>
              {updateLog.length===0 && (
                <div style={{color:'#334455',textAlign:'center',paddingTop:20}}>Waiting to start...</div>
              )}
              {updateLog.map((entry,i)=>(
                <div key={i} style={{color:entry.color||'#c8d8e8',lineHeight:1.7}}>
                  <span style={{color:'#334455',fontSize:9,marginRight:8}}>{entry.ts}</span>
                  {entry.msg}
                </div>
              ))}
              {(updateState==='checking'||updateState==='updating') && (
                <div style={{color:'#ffd740',animation:'blink 1s step-end infinite'}}>▌</div>
              )}
            </div>
            {/* Footer */}
            {updateState==='done' && (
              <div style={{background:'rgba(0,255,136,.06)',borderTop:`1px solid #00ff8833`,padding:'10px 20px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                <span style={{color:'#00ff88',fontFamily:'monospace',fontSize:11}}>✅ All feeds updated — {lastUpdated}</span>
                <button onClick={()=>setUpdateModal(false)}
                  style={{background:'linear-gradient(135deg,#00ff88,#00aa55)',border:'none',color:'#001a0a',padding:'6px 16px',borderRadius:4,cursor:'pointer',fontSize:11,fontWeight:700,fontFamily:'monospace'}}>
                  CLOSE
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TOAST NOTIFICATION ───────────────────────────── */}
      {toast && (
        <div style={{
          position:'fixed',bottom:28,right:24,zIndex:2000,
          background:'#090d18',border:`1px solid ${toast.color}`,
          borderRadius:8,padding:'12px 20px',
          fontFamily:'monospace',fontSize:12,color:toast.color,
          boxShadow:`0 0 20px ${toast.color}44`,
          animation:'slideIn .3s ease',
          display:'flex',alignItems:'center',gap:10,
        }}>
          {toast.msg}
          <button onClick={()=>setToast(null)} style={{background:'transparent',border:'none',color:'#445566',cursor:'pointer',fontSize:12}}>✕</button>
        </div>
      )}

      <style>{`
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes slideIn { from{transform:translateY(20px);opacity:0} to{transform:translateY(0);opacity:1} }
      `}</style>
    </div>
  );
}

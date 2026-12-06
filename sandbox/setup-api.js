/**
 * setup-api.js — port 7790
 * Runs as root (via systemd or sudo node).
 * Each POST endpoint streams live output via SSE so the UI shows progress.
 *
 * Endpoints:
 *   POST /install-node     — install Node.js 20
 *   POST /install-docker   — install Docker + start service
 *   POST /build-sandbox    — build hermes-sandbox Docker image
 *   POST /start-apis       — start sandbox-api + local-check-api via systemd
 *   POST /install-service  — write systemd units + enable auto-start on boot
 *   GET  /health           — health check
 */

'use strict';
const http   = require('http');
const { spawn, execSync } = require('child_process');
const path   = require('path');
const fs     = require('fs');
const os     = require('os');

const PORT = 7790;
const ROOT = path.resolve(__dirname, '..');
const REAL_USER = process.env.SUDO_USER || process.env.USER || 'kali';

// ── SSE helpers ───────────────────────────────────────────────────────
function sse(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });
}
function line(res, text, level = 'out') {
  res.write(`data: ${JSON.stringify({ type: 'line', text, level })}\n\n`);
}
function done(res, text) {
  res.write(`data: ${JSON.stringify({ type: 'success', text })}\n\n`);
  res.end();
}
function fail(res, text) {
  res.write(`data: ${JSON.stringify({ type: 'error', text })}\n\n`);
  res.end();
}

// Run a shell command, stream output, return exit code
function run(res, cmd, args = [], cwd = ROOT) {
  return new Promise(resolve => {
    line(res, `$ ${cmd} ${args.join(' ')}`, 'cmd');
    const p = spawn(cmd, args, {
      cwd,
      env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    p.stdout.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l)));
    p.stderr.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l, 'dim')));
    p.on('close', code => resolve(code));
  });
}

// Wait ms
const wait = ms => new Promise(r => setTimeout(r, ms));

// ── STEP 0: Pull latest code from GitHub ─────────────────────────────
async function pullCode(res) {
  sse(res);
  line(res, '📥 Pulling latest code from GitHub...', 'head');

  // Find repo — works whether running as root or as kali user
  // ROOT is __dirname/.. = sandbox/.. = repo root
  // Also try common locations in case symlinks or sudo changes __dirname
  let repoDir = ROOT;
  const candidates = [
    ROOT,
    `/home/${REAL_USER}/hermes-cyber-suite`,
    `${os.homedir()}/hermes-cyber-suite`,
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, '.git'))) { repoDir = c; break; }
  }

  line(res, `Repo path: ${repoDir}`, 'dim');

  // Check git is available
  try { execSync('which git', { encoding: 'utf8' }); } catch (_) {
    line(res, 'Git not found — installing...', 'warn');
    await run(res, 'apt-get', ['install', '-y', 'git']);
  }

  // Check if repo exists
  if (!fs.existsSync(path.join(repoDir, '.git'))) {
    return fail(res, `❌ Repo not found at ${repoDir} — run install.sh first`);
  }

  // Fix "dubious ownership" error when setup-api runs as root but repo owned by kali user
  try {
    execSync(`git config --global --add safe.directory ${repoDir}`, { encoding: 'utf8' });
    if (REAL_USER !== 'root') {
      execSync(`sudo -u ${REAL_USER} git config --global --add safe.directory ${repoDir}`, { encoding: 'utf8' });
    }
  } catch (_) {}

  // Run git pull as the real user (not root) to avoid permission issues
  const gitEnv = { ...process.env, HOME: `/home/${REAL_USER}`, GIT_TERMINAL_PROMPT: '0' };
  const pullCmd = REAL_USER !== 'root'
    ? ['sudo', '-u', REAL_USER, 'git', 'pull', '--ff-only']
    : ['git', 'pull', '--ff-only'];

  line(res, `Running as ${REAL_USER}...`, 'dim');
  const p = await new Promise(resolve => {
    const proc = spawn(pullCmd[0], pullCmd.slice(1), { cwd: repoDir, env: gitEnv, stdio: ['ignore','pipe','pipe'] });
    proc.stdout.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l)));
    proc.stderr.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l, 'dim')));
    proc.on('close', resolve);
  });

  if (p !== 0) {
    line(res, 'Fast-forward failed — trying fetch + reset...', 'warn');
    const fetchCmd = REAL_USER !== 'root' ? ['sudo', '-u', REAL_USER, 'git', 'fetch', 'origin'] : ['git', 'fetch', 'origin'];
    await new Promise(resolve => {
      const proc = spawn(fetchCmd[0], fetchCmd.slice(1), { cwd: repoDir, env: gitEnv, stdio: ['ignore','pipe','pipe'] });
      proc.stdout.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l)));
      proc.stderr.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l, 'dim')));
      proc.on('close', resolve);
    });
    const resetCmd = REAL_USER !== 'root' ? ['sudo', '-u', REAL_USER, 'git', 'reset', '--hard', 'origin/main'] : ['git', 'reset', '--hard', 'origin/main'];
    const r2 = await new Promise(resolve => {
      const proc = spawn(resetCmd[0], resetCmd.slice(1), { cwd: repoDir, env: gitEnv, stdio: ['ignore','pipe','pipe'] });
      proc.stdout.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l)));
      proc.stderr.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => line(res, l, 'dim')));
      proc.on('close', resolve);
    });
    if (r2 !== 0) return fail(res, '❌ Git pull failed — check internet connection');
  }

  try {
    const hash = execSync('git rev-parse --short HEAD', { cwd: repoDir, encoding: 'utf8' }).trim();
    return done(res, `✅ Code up to date (${hash})`);
  } catch (_) {
    return done(res, '✅ Code pulled successfully');
  }
}

// ── STEP 1: Install Node.js 20 ────────────────────────────────────────
async function installNode(res) {
  sse(res);
  line(res, '📦 Checking Node.js...', 'head');

  // Check version
  try {
    const v = execSync('node --version 2>/dev/null', { encoding: 'utf8' }).trim();
    const major = parseInt(v.replace('v', '').split('.')[0]);
    if (major >= 16) {
      line(res, `Node.js ${v} already installed (v16+ required)`, 'ok');
      return done(res, `✅ Node.js ${v} ready`);
    }
    line(res, `Node.js ${v} is too old — upgrading to v20...`, 'warn');
  } catch (_) {
    line(res, 'Node.js not found — installing v20...', 'info');
  }

  line(res, 'Adding NodeSource v20 repository...', 'info');
  const setup = await run(res, 'bash', ['-c',
    'curl -fsSL https://deb.nodesource.com/setup_20.x | bash -'
  ]);
  if (setup !== 0) {
    line(res, 'NodeSource setup failed — trying apt directly...', 'warn');
    await run(res, 'apt-get', ['update', '-qq']);
    const r = await run(res, 'apt-get', ['install', '-y', 'nodejs']);
    if (r !== 0) return fail(res, '❌ Node.js install failed — check internet connection');
  } else {
    await run(res, 'apt-get', ['install', '-y', 'nodejs']);
  }

  try {
    const v = execSync('node --version 2>/dev/null', { encoding: 'utf8' }).trim();
    return done(res, `✅ Node.js ${v} installed`);
  } catch (_) {
    return fail(res, '❌ Node.js install failed');
  }
}

// ── STEP 2: Install Docker ────────────────────────────────────────────
async function installDocker(res) {
  sse(res);
  line(res, '🐳 Checking Docker...', 'head');

  try {
    const v = execSync('docker --version 2>/dev/null', { encoding: 'utf8' }).trim();
    line(res, `${v} already installed`, 'ok');
  } catch (_) {
    line(res, 'Docker not found — installing docker.io...', 'info');
    await run(res, 'apt-get', ['update', '-qq']);
    const r = await run(res, 'apt-get', ['install', '-y', 'docker.io']);
    if (r !== 0) return fail(res, '❌ Docker install failed — check: sudo apt-get install docker.io');
    line(res, 'Docker installed', 'ok');
  }

  line(res, 'Starting Docker service...', 'info');
  await run(res, 'systemctl', ['enable', 'docker']);
  await run(res, 'systemctl', ['start', 'docker']);
  await wait(2000);

  try {
    execSync('docker info >/dev/null 2>&1');
    line(res, 'Docker daemon running', 'ok');
  } catch (_) {
    return fail(res, '❌ Docker daemon not responding — try: sudo systemctl restart docker');
  }

  // Add user to docker group
  try {
    execSync(`usermod -aG docker ${REAL_USER} 2>/dev/null`);
    line(res, `${REAL_USER} added to docker group`, 'ok');
  } catch (_) {}

  return done(res, '✅ Docker installed and running');
}

// ── STEP 3: Build sandbox Docker image ───────────────────────────────
async function buildSandbox(res) {
  sse(res);
  line(res, '🔨 Building sandbox Docker image...', 'head');

  // Check Docker is running
  try {
    execSync('docker info >/dev/null 2>&1');
  } catch (_) {
    return fail(res, '❌ Docker is not running — click "Install Docker" first');
  }

  // Check if already built
  try {
    execSync('docker image inspect hermes-sandbox:latest >/dev/null 2>&1');
    line(res, 'Image hermes-sandbox:latest already exists — rebuilding...', 'info');
    // Remove old image so we get a clean build
    await run(res, 'docker', ['rmi', 'hermes-sandbox:latest', '--force']);
  } catch (_) {
    line(res, 'Building fresh image from Dockerfile...', 'info');
  }

  const dockerfileDir = path.join(ROOT, 'sandbox');
  line(res, `Using Dockerfile at: ${dockerfileDir}`, 'dim');
  line(res, 'This takes 2-5 minutes on first run...', 'info');

  const r = await run(res, 'docker', [
    'build', '-t', 'hermes-sandbox:latest', '--no-cache', '.'
  ], dockerfileDir);

  if (r !== 0) return fail(res, '❌ Docker build failed — check output above');

  // Verify
  try {
    execSync('docker image inspect hermes-sandbox:latest >/dev/null 2>&1');
    line(res, 'Image verified', 'ok');
  } catch (_) {
    return fail(res, '❌ Image build appeared to succeed but image not found');
  }

  return done(res, '✅ Sandbox image ready');
}

// ── STEP 4: Start APIs via systemd ────────────────────────────────────
async function startApis(res) {
  sse(res);
  line(res, '▶ Starting Hermes APIs...', 'head');

  // Write systemd units if missing
  const nodeBin = execSync('which node', { encoding: 'utf8' }).trim();

  function writeUnit(name, desc, user, execStart, wd) {
    const homeDir = execSync(`eval echo ~${user} 2>/dev/null || echo /root`, { encoding: 'utf8' }).trim();
    const unit = `[Unit]
Description=Hermes — ${desc}
After=network.target docker.service

[Service]
Type=simple
User=${user}
WorkingDirectory=${wd}
Environment=HOME=${homeDir}
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=${execStart}
Restart=always
RestartSec=5
KillMode=control-group
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
`;
    fs.writeFileSync(`/etc/systemd/system/${name}.service`, unit);
    line(res, `Wrote ${name}.service`, 'dim');
  }

  try {
    const sandboxDir = path.join(ROOT, 'sandbox');
    writeUnit('hermes-sandbox',  'Sandbox API (7788)', REAL_USER, `${nodeBin} ${sandboxDir}/sandbox-api.js`,       sandboxDir);
    writeUnit('hermes-check',    'Check API (7789)',   REAL_USER, `${nodeBin} ${sandboxDir}/local-check-api.js`,   sandboxDir);
    writeUnit('hermes-setup',    'Setup API (7790)',   'root',    `${nodeBin} ${sandboxDir}/setup-api.js`,         sandboxDir);
  } catch (e) {
    return fail(res, `❌ Could not write service files: ${e.message}`);
  }

  await run(res, 'systemctl', ['daemon-reload']);

  // Kill any stale processes on those ports
  for (const port of [7788, 7789]) {
    try {
      const pid = execSync(`lsof -ti :${port} 2>/dev/null`, { encoding: 'utf8' }).trim();
      if (pid) {
        execSync(`kill -9 ${pid} 2>/dev/null`);
        line(res, `Freed port ${port}`, 'dim');
      }
    } catch (_) {}
  }
  await wait(1000);

  // Start each service
  for (const svc of ['hermes-sandbox', 'hermes-check', 'hermes-setup']) {
    await run(res, 'systemctl', ['enable', svc]);
    await run(res, 'systemctl', ['restart', svc]);
  }
  await wait(5000);

  // Verify
  let allOk = true;
  for (const [port, name] of [[7788, 'Sandbox API'], [7789, 'Check API'], [7790, 'Setup API']]) {
    try {
      execSync(`curl -sf --max-time 3 http://127.0.0.1:${port}/health >/dev/null 2>&1`);
      line(res, `${name} (port ${port}) — ONLINE ✓`, 'ok');
    } catch (_) {
      line(res, `${name} (port ${port}) — not responding yet (systemd may still be starting)`, 'warn');
      allOk = false;
    }
  }

  if (allOk) return done(res, '✅ All APIs online');
  return done(res, '✅ APIs started — may take a few seconds to respond');
}

// ── STEP 5: Enable auto-start on boot ────────────────────────────────
async function installService(res) {
  sse(res);
  line(res, '⚙️  Enabling auto-start on boot...', 'head');

  const nodeBin = (() => {
    try { return execSync('which node', { encoding: 'utf8' }).trim(); } catch (_) { return '/usr/bin/node'; }
  })();
  const serveBin = (() => {
    try { return execSync('which serve', { encoding: 'utf8' }).trim(); } catch (_) { return ''; }
  })();
  const sandboxDir = path.join(ROOT, 'sandbox');
  const dashDir    = path.join(ROOT, 'dashboard');
  const userHome   = (() => {
    try { return execSync(`eval echo ~${REAL_USER}`, { encoding: 'utf8' }).trim(); } catch (_) { return `/home/${REAL_USER}`; }
  })();

  // Install serve if missing
  if (!serveBin) {
    line(res, 'Installing serve package...', 'info');
    await run(res, 'npm', ['install', '-g', 'serve', '--silent']);
  }
  const serveExe = (() => {
    try { return execSync('which serve', { encoding: 'utf8' }).trim(); } catch (_) { return '/usr/local/bin/serve'; }
  })();

  function writeUnit(name, desc, user, execStart, wd) {
    const homeDir = (() => { try { return execSync(`eval echo ~${user} 2>/dev/null || echo /root`, { encoding: 'utf8' }).trim(); } catch (_) { return '/root'; } })();
    const unit = `[Unit]
Description=Hermes — ${desc}
After=network.target docker.service

[Service]
Type=simple
User=${user}
WorkingDirectory=${wd}
Environment=HOME=${homeDir}
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=${execStart}
Restart=always
RestartSec=5
KillMode=control-group
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
`;
    fs.writeFileSync(`/etc/systemd/system/${name}.service`, unit);
    line(res, `Wrote /etc/systemd/system/${name}.service`, 'dim');
  }

  try {
    writeUnit('hermes-sandbox',   'Sandbox API (7788)',  REAL_USER, `${nodeBin} ${sandboxDir}/sandbox-api.js`,     sandboxDir);
    writeUnit('hermes-check',     'Check API (7789)',    REAL_USER, `${nodeBin} ${sandboxDir}/local-check-api.js`, sandboxDir);
    writeUnit('hermes-setup',     'Setup API (7790)',    'root',    `${nodeBin} ${sandboxDir}/setup-api.js`,       sandboxDir);
    writeUnit('hermes-dashboard', 'Dashboard (3000)',    REAL_USER, `${serveExe} -s ${dashDir}/build -l 3000`,    dashDir);
  } catch (e) {
    return fail(res, `❌ Could not write service files: ${e.message}`);
  }

  await run(res, 'systemctl', ['daemon-reload']);
  await run(res, 'systemctl', ['enable', 'hermes-sandbox', 'hermes-check', 'hermes-setup', 'hermes-dashboard']);

  line(res, 'All services enabled — will auto-start on every boot', 'ok');
  return done(res, '✅ Auto-start enabled on boot');
}

// ── STEP 6: Start Docker sandbox container ────────────────────────────
async function startSandboxContainer(res) {
  sse(res);
  line(res, '🐳 Starting sandbox container...', 'head');

  try {
    execSync('docker info >/dev/null 2>&1');
  } catch (_) {
    return fail(res, '❌ Docker not running — click "Install Docker" first');
  }

  try {
    execSync('docker image inspect hermes-sandbox:latest >/dev/null 2>&1');
  } catch (_) {
    return fail(res, '❌ Sandbox image not found — click "Build Sandbox Image" first');
  }

  // Remove any stopped container
  try { execSync('docker rm -f hermes-sandbox-run 2>/dev/null'); } catch (_) {}

  // Create shared output folder on host so scan results persist
  const outputDir = `${os.homedir()}/hermes-scan-results`;
  try { execSync(`mkdir -p "${outputDir}" && chmod 777 "${outputDir}"`); } catch (_) {}
  line(res, `📁 Scan results folder: ${outputDir}`, 'info');

  line(res, 'Starting container hermes-sandbox-run...', 'info');
  const r = await run(res, 'docker', [
    'run', '-d',
    '--name', 'hermes-sandbox-run',

    // ── NETWORK: host mode needed for raw packet scanning (nmap -sS etc)
    '--network', 'host',
    '--cap-add', 'NET_ADMIN',
    '--cap-add', 'NET_RAW',

    // ── RESOURCE LIMITS: prevent container consuming all system resources
    '--memory', '2g',           // max 2GB RAM
    '--memory-swap', '2g',      // no swap (prevents swap exhaustion)
    '--cpus', '2',              // max 2 CPU cores
    '--pids-limit', '200',      // max 200 processes (stops fork bombs)
    '--shm-size', '256m',

    // ── FILESYSTEM SECURITY: read-only root, only /results and /tmp writable
    '--read-only',                        // root filesystem is READ-ONLY
    '--tmpfs', '/tmp:size=512m,noexec',   // /tmp writable but no execute
    '--tmpfs', '/run:size=64m,noexec',    // /run writable but no execute
    '-v', `${outputDir}:/results`,        // only save folder mounted writable

    // ── KERNEL SECURITY: drop all dangerous capabilities
    '--cap-drop', 'ALL',
    '--cap-add', 'NET_ADMIN',   // re-add only what scanning needs
    '--cap-add', 'NET_RAW',
    '--cap-add', 'NET_BIND_SERVICE',
    '--security-opt', 'no-new-privileges', // prevent privilege escalation
    '--security-opt', 'seccomp=unconfined', // needed for nmap raw sockets

    // ── NO ACCESS to host filesystem except /results
    '--restart', 'unless-stopped',
    'hermes-sandbox:latest',
  ]);

  if (r !== 0) return fail(res, '❌ Container failed to start — see output above');

  await wait(1000);
  try {
    const status = execSync("docker inspect --format='{{.State.Running}}' hermes-sandbox-run 2>/dev/null", { encoding: 'utf8' }).trim();
    if (status === 'true') {
      return done(res, '✅ Sandbox container running');
    }
  } catch (_) {}

  return fail(res, '❌ Container started but is not running — check: docker logs hermes-sandbox-run');
}

// ── SYSTEM SCAN — detect what's installed ────────────────────────────
async function systemScan(res) {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-cache',
  });

  const result = {};

  // OS / Kali version
  try {
    const pretty = execSync('cat /etc/os-release 2>/dev/null', { encoding: 'utf8' });
    const name = (pretty.match(/PRETTY_NAME="(.+)"/) || [])[1] || 'Unknown Linux';
    result.os = name;
    result.isKali = pretty.toLowerCase().includes('kali');
  } catch (_) { result.os = 'Unknown'; result.isKali = false; }

  // Node.js
  try {
    const v = execSync('node --version 2>/dev/null', { encoding: 'utf8' }).trim();
    result.node = v;
    result.nodeOk = parseInt(v.replace('v','').split('.')[0]) >= 16;
  } catch (_) { result.node = null; result.nodeOk = false; }

  // npm
  try {
    result.npm = execSync('npm --version 2>/dev/null', { encoding: 'utf8' }).trim();
    result.npmOk = true;
  } catch (_) { result.npm = null; result.npmOk = false; }

  // Git
  try {
    result.git = execSync('git --version 2>/dev/null', { encoding: 'utf8' }).trim().replace('git version ','');
    result.gitOk = true;
  } catch (_) { result.git = null; result.gitOk = false; }

  // Docker
  try {
    execSync('docker --version 2>/dev/null', { encoding: 'utf8' });
    result.dockerInstalled = true;
    try {
      execSync('docker ps 2>/dev/null', { encoding: 'utf8' });
      result.dockerRunning = true;
    } catch (_) { result.dockerRunning = false; }
  } catch (_) { result.dockerInstalled = false; result.dockerRunning = false; }

  // Docker sandbox image
  try {
    const images = execSync('docker images --format "{{.Repository}}:{{.Tag}}" 2>/dev/null', { encoding: 'utf8' });
    result.sandboxImage = images.includes('hermes-sandbox');
  } catch (_) { result.sandboxImage = false; }

  // Docker sandbox container running
  try {
    const containers = execSync('docker ps --format "{{.Names}}" 2>/dev/null', { encoding: 'utf8' });
    result.sandboxRunning = containers.includes('hermes-sandbox');
  } catch (_) { result.sandboxRunning = false; }

  // Systemd services
  const checkService = (name) => {
    try {
      const out = execSync(`systemctl is-active ${name} 2>/dev/null`, { encoding: 'utf8' }).trim();
      return out === 'active';
    } catch (_) { return false; }
  };
  result.servicesSandbox = checkService('hermes-sandbox');
  result.servicesCheck   = checkService('hermes-check');
  result.servicesSetup   = checkService('hermes-setup');

  // Repo
  result.repoExists = fs.existsSync(path.join(ROOT, '.git'));
  result.repoPath   = ROOT;

  // Disk space (GB free)
  try {
    const df = execSync("df -BG / | tail -1 | awk '{print $4}'", { encoding: 'utf8' }).trim().replace('G','');
    result.diskFreeGB = parseInt(df) || 0;
  } catch (_) { result.diskFreeGB = 0; }

  // RAM (GB total)
  try {
    const mem = execSync("free -g | grep Mem | awk '{print $2}'", { encoding: 'utf8' }).trim();
    result.ramGB = parseInt(mem) || 0;
  } catch (_) { result.ramGB = 0; }

  res.end(JSON.stringify(result));
}

// ── Router ────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, pid: process.pid }));
    return;
  }

  if ((req.method === 'GET' || req.method === 'POST') && url === '/system-scan') {
    return systemScan(res);
  }

  if (req.method === 'POST') {
    switch (url) {
      case '/pull-code':         return pullCode(res);
      case '/git-pull':          return pullCode(res);   // alias used by Update button
      case '/install-node':      return installNode(res);
      case '/install-packages':  return installNode(res);   // alias
      case '/install-docker':    return installDocker(res);
      case '/build-sandbox':     return buildSandbox(res);
      case '/build-image':       return buildSandbox(res);  // alias
      case '/start-apis':        return startApis(res);
      case '/install-service':   return installService(res);
      case '/setup-systemd':     return installService(res); // alias
      case '/install-all':       return startApis(res);     // alias
      case '/start-container':   return startSandboxContainer(res);
    }
  }

  res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[setup-api] Listening on port ${PORT}`);
  console.log(`[setup-api] Running as: ${process.getuid && process.getuid() === 0 ? 'root ✓' : 'non-root ⚠ (some steps may fail)'}`);
});

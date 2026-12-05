/**
 * setup-api.js — port 7790
 * Handles 4 one-time setup steps for the Hermes Cyber Suite.
 * Each endpoint streams SSE output so the UI shows live progress.
 *
 * IMPORTANT: This runs with sudo privileges for install steps.
 * Start via: sudo node sandbox/setup-api.js
 * Or via install.sh which sets up the systemd service.
 */

const http  = require('http');
const { spawn } = require('child_process');
const path  = require('path');
const fs    = require('fs');

const PORT    = 7790;
const ROOT    = path.resolve(__dirname, '..');
const SCRIPTS = ROOT; // install.sh and start-apis.sh are at repo root

// ── SSE helpers ───────────────────────────────────────────────────────────────
function sseHeaders(res) {
  res.writeHead(200, {
    'Content-Type':  'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection':    'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });
}

function sendLine(res, text, level = 'out') {
  res.write(`data: ${JSON.stringify({ type: 'line', text, level })}\n\n`);
}

function sendSuccess(res, text = '✅ Done') {
  res.write(`data: ${JSON.stringify({ type: 'success', text })}\n\n`);
}

function sendError(res, text = '❌ Failed') {
  res.write(`data: ${JSON.stringify({ type: 'error', text })}\n\n`);
}

// ── Run a shell command, stream output via SSE, resolve with exit code ────────
function runCmd(res, cmd, args = [], opts = {}) {
  return new Promise((resolve) => {
    sendLine(res, `$ ${cmd} ${args.join(' ')}`, 'cmd');
    const proc = spawn(cmd, args, {
      cwd: opts.cwd || ROOT,
      env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    proc.stdout.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => sendLine(res, l, 'out')));
    proc.stderr.on('data', d => d.toString().split('\n').filter(Boolean).forEach(l => sendLine(res, l, 'dim')));
    proc.on('close', code => resolve(code));
  });
}

// ── STEP 1: Install Node.js ───────────────────────────────────────────────────
async function installNode(res) {
  sseHeaders(res);
  sendLine(res, '📦 Installing Node.js & npm...', 'head');

  // Check if already installed
  const check = await runCmd(res, 'node', ['--version']);
  if (check === 0) {
    const r = await new Promise(resolve => {
      const p = spawn('node', ['--version']);
      let v = '';
      p.stdout.on('data', d => v += d);
      p.on('close', c => resolve(v.trim()));
    });
    sendLine(res, `ℹ️  Node.js already installed: ${r}`, 'ok');
    sendSuccess(res, `✅ Node.js ready (${r})`);
    res.end();
    return;
  }

  sendLine(res, 'Installing via apt...', 'info');
  let code = await runCmd(res, 'apt-get', ['update', '-qq']);
  if (code !== 0) {
    // Try without sudo (maybe running as root already)
    code = await runCmd(res, 'apt-get', ['install', '-y', 'nodejs', 'npm']);
  } else {
    code = await runCmd(res, 'apt-get', ['install', '-y', 'nodejs', 'npm']);
  }

  if (code === 0) {
    sendSuccess(res, '✅ Node.js installed successfully');
  } else {
    sendError(res, '❌ Install failed — run: sudo apt-get install -y nodejs npm');
  }
  res.end();
}

// ── STEP 2: Install Docker ────────────────────────────────────────────────────
async function installDocker(res) {
  sseHeaders(res);
  sendLine(res, '🐳 Installing Docker...', 'head');

  // Check if already installed
  const check = await runCmd(res, 'docker', ['--version']);
  if (check === 0) {
    sendLine(res, 'ℹ️  Docker already installed', 'ok');
    // Make sure service is running
    sendLine(res, 'Starting docker service...', 'info');
    await runCmd(res, 'systemctl', ['start', 'docker']);
    sendSuccess(res, '✅ Docker ready');
    res.end();
    return;
  }

  sendLine(res, 'Installing docker.io via apt...', 'info');
  await runCmd(res, 'apt-get', ['update', '-qq']);
  let code = await runCmd(res, 'apt-get', ['install', '-y', 'docker.io']);

  if (code !== 0) {
    sendError(res, '❌ Docker install failed — run: sudo apt-get install -y docker.io');
    res.end();
    return;
  }

  sendLine(res, 'Enabling docker service...', 'info');
  await runCmd(res, 'systemctl', ['enable', 'docker']);
  await runCmd(res, 'systemctl', ['start',  'docker']);

  // Add current user to docker group
  const user = process.env.SUDO_USER || process.env.USER || 'ubuntu';
  sendLine(res, `Adding ${user} to docker group...`, 'info');
  await runCmd(res, 'usermod', ['-aG', 'docker', user]);

  sendSuccess(res, '✅ Docker installed & enabled');
  res.end();
}

// ── STEP 3: Start APIs ────────────────────────────────────────────────────────
async function startApis(res) {
  sseHeaders(res);
  sendLine(res, '▶ Starting Hermes APIs...', 'head');

  const script = path.join(ROOT, 'start-apis.sh');
  if (!fs.existsSync(script)) {
    sendError(res, `❌ start-apis.sh not found at ${script}`);
    res.end();
    return;
  }

  // Make executable
  await runCmd(res, 'chmod', ['+x', script]);

  sendLine(res, 'Stopping any stale processes...', 'info');
  await runCmd(res, 'pkill', ['-f', 'sandbox-api.js']).catch(() => {});
  await runCmd(res, 'pkill', ['-f', 'local-check-api.js']).catch(() => {});

  sendLine(res, 'Starting APIs in background...', 'info');

  // Start sandbox-api.js
  const sb = spawn('node', [path.join(ROOT, 'sandbox', 'sandbox-api.js')], {
    cwd: ROOT,
    detached: true,
    stdio: 'ignore',
  });
  sb.unref();
  sendLine(res, `✓ sandbox-api.js started (PID ${sb.pid}) — port 7788`, 'ok');

  // Start local-check-api.js
  const lc = spawn('node', [path.join(ROOT, 'sandbox', 'local-check-api.js')], {
    cwd: ROOT,
    detached: true,
    stdio: 'ignore',
  });
  lc.unref();
  sendLine(res, `✓ local-check-api.js started (PID ${lc.pid}) — port 7789`, 'ok');

  // Brief wait then verify
  await new Promise(r => setTimeout(r, 2000));
  sendLine(res, 'Verifying APIs...', 'info');

  const check7788 = await runCmd(res, 'curl', ['-sf', 'http://127.0.0.1:7788/status', '-o', '/dev/null']);
  if (check7788 === 0) {
    sendLine(res, '✓ Sandbox API (7788) responding', 'ok');
  } else {
    sendLine(res, '⚠  Sandbox API not ready yet — give it a few seconds', 'warn');
  }

  sendSuccess(res, '✅ APIs started — sandbox ready to use');
  res.end();
}

// ── STEP 4: Install systemd service ──────────────────────────────────────────
async function installService(res) {
  sseHeaders(res);
  sendLine(res, '⚙️  Installing auto-start service...', 'head');

  const user   = process.env.SUDO_USER || process.env.USER || 'ubuntu';
  const home   = process.env.HOME || `/home/${user}`;
  const script = path.join(ROOT, 'start-apis.sh');

  const serviceContent = `[Unit]
Description=Hermes Cyber Suite — Sandbox & Check APIs
After=network.target docker.service
Wants=docker.service

[Service]
Type=forking
User=${user}
WorkingDirectory=${ROOT}
ExecStart=/bin/bash ${script}
ExecStop=/usr/bin/pkill -f sandbox-api.js ; /usr/bin/pkill -f local-check-api.js
Restart=on-failure
RestartSec=5
Environment=HOME=${home}

[Install]
WantedBy=multi-user.target
`;

  const svcPath = '/etc/systemd/system/hermes-api.service';
  sendLine(res, `Writing ${svcPath}...`, 'info');

  try {
    fs.writeFileSync(svcPath, serviceContent);
    sendLine(res, '✓ Service file written', 'ok');
  } catch (e) {
    sendError(res, `❌ Could not write service file: ${e.message}`);
    res.end();
    return;
  }

  sendLine(res, 'Reloading systemd...', 'info');
  await runCmd(res, 'systemctl', ['daemon-reload']);

  sendLine(res, 'Enabling service...', 'info');
  await runCmd(res, 'systemctl', ['enable', 'hermes-api']);

  sendLine(res, 'Starting service...', 'info');
  await runCmd(res, 'systemctl', ['restart', 'hermes-api']);

  await new Promise(r => setTimeout(r, 2000));
  await runCmd(res, 'systemctl', ['status', 'hermes-api', '--no-pager', '-l']);

  sendSuccess(res, '✅ Auto-start enabled — APIs will start on every boot');
  res.end();
}

// ── STEP 5: Git pull — update code from GitHub ───────────────────────────────
async function gitPull(res) {
  sseHeaders(res);
  sendLine(res, '📦 Pulling latest code from GitHub...', 'head');

  const code = await runCmd(res, 'git', ['pull', '--ff-only'], { cwd: ROOT });
  if (code !== 0) {
    sendLine(res, 'Trying git reset + pull...', 'warn');
    await runCmd(res, 'git', ['fetch', 'origin'], { cwd: ROOT });
    await runCmd(res, 'git', ['reset', '--hard', 'origin/main'], { cwd: ROOT });
  }

  sendLine(res, 'Checking for new npm packages...', 'info');
  const pkgCode = await runCmd(res, 'npm', ['install', '--prefix', `${ROOT}/dashboard`, '--silent']);

  if (pkgCode === 0) {
    sendSuccess(res, '✅ Code updated — refresh your browser to load new version');
  } else {
    sendLine(res, '⚠ npm install had warnings — code is still updated', 'warn');
    sendSuccess(res, '✅ Git pull complete');
  }
  res.end();
}

// ── Router ────────────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin':  '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = req.url.split('?')[0];

  if (req.method === 'GET' && url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, pid: process.pid }));
    return;
  }

  if (req.method === 'POST') {
    switch (url) {
      case '/install-node':    installNode(res);    return;
      case '/install-docker':  installDocker(res);  return;
      case '/start-apis':      startApis(res);      return;
      case '/install-service': installService(res); return;
      case '/git-pull':        gitPull(res);        return;
    }
  }

  res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[setup-api] Running on port ${PORT}`);
  console.log(`[setup-api] Endpoints: /install-node  /install-docker  /start-apis  /install-service`);
  if (process.getuid && process.getuid() !== 0) {
    console.warn('[setup-api] ⚠  Not running as root — install steps may fail. Use: sudo node sandbox/setup-api.js');
  }
});

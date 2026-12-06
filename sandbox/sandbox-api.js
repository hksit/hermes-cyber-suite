/**
 * Hermes Sandbox API
 * Runs scan commands inside the Docker sandbox container
 * The dashboard calls this — tools NEVER execute on the host directly
 *
 * Usage: node sandbox-api.js
 * Port: 7788 (localhost only)
 */

const http = require('http');
const { exec, spawn } = require('child_process');
const os = require('os');

const PORT = 7788;
const CONTAINER_NAME = 'hermes-sandbox-run';
const MAX_RUNTIME_MS = 5 * 60 * 1000; // 5 minutes max per scan

// ── Docker command prefix — use sudo if user not in docker group ─
function dockerCmd(args) {
  // Try plain docker first; if running as non-root without docker group, prefix with sudo
  const { execSync } = require('child_process');
  try {
    execSync('docker info >/dev/null 2>&1', { stdio: 'pipe' });
    return ['docker', ...args]; // docker works without sudo
  } catch {
    return ['sudo', 'docker', ...args]; // fall back to sudo docker
  }
}

// Cache the docker prefix after first check (avoid repeated execSync calls)
let _dockerPrefix = null;
function getDockerPrefix() {
  if (_dockerPrefix) return _dockerPrefix;
  const { execSync } = require('child_process');
  try {
    execSync('docker info >/dev/null 2>&1', { stdio: 'pipe' });
    _dockerPrefix = 'docker';
  } catch {
    _dockerPrefix = 'sudo docker';
  }
  return _dockerPrefix;
}

// CORS headers — only allow localhost dashboard
const CORS = {
  'Access-Control-Allow-Origin': 'http://localhost:3000',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

// ── Allowed commands whitelist ───────────────────────────────
// NEVER allow arbitrary shell execution — only whitelisted tools
// Alpine-based image uses dig instead of dnsrecon, no masscan/amass (too heavy)
const ALLOWED_TOOLS = ['nmap', 'subfinder', 'whatweb', 'nikto', 'ncat', 'curl', 'wget', 'dig', 'host', 'ping'];

function isSafeCommand(cmd) {
  if (!cmd || typeof cmd !== 'string') return false;
  if (cmd.length > 500) return false; // No massive commands
  const tool = cmd.trim().split(' ')[0];
  if (!ALLOWED_TOOLS.includes(tool)) return false;
  // Block shell metacharacters that could escape the container exec
  if (/[;&|`$(){}]/.test(cmd)) return false;
  // Block path traversal
  if (cmd.includes('..') || cmd.includes('/etc') || cmd.includes('/proc')) return false;
  return true;
}

// ── Check sandbox container status ──────────────────────────
function getSandboxStatus(cb) {
  const d = getDockerPrefix();
  exec(`${d} inspect -f '{{.State.Status}}' ${CONTAINER_NAME} 2>/dev/null`, (err, stdout) => {
    if (err || !stdout.trim()) {
      cb({ status: 'not_running', available: false });
    } else {
      const s = stdout.trim().replace(/'/g, '');
      cb({ status: s, available: s === 'running' });
    }
  });
}

// ── Start sandbox container ──────────────────────────────────
function startSandbox(cb) {
  const sandboxDir = __dirname;
  const IMAGE = 'hermes-sandbox:latest';
  const d = getDockerPrefix();
  // Reset docker prefix cache so it re-checks (group may have changed)
  _dockerPrefix = null;
  // Try to start existing stopped container first
  exec(`${d} start ${CONTAINER_NAME} 2>/dev/null`, (err) => {
    if (!err) { setTimeout(() => cb(null), 2000); return; }
    // Container doesn't exist — build image then run
    exec(`${d} image inspect ${IMAGE} 2>/dev/null`, (imgErr) => {
      const run = () => {
        exec(
          `${d} run -d --name ${CONTAINER_NAME} --network none --memory 512m --cpus 1 ${IMAGE}`,
          (runErr, _out, runStderr) => cb(runErr ? (runStderr || runErr.message) : null)
        );
      };
      if (!imgErr) { run(); return; }
      // Try pulling pre-built image from Docker Hub first (fast)
      const HUB_IMAGE = 'hksitinfrastructure/hermes-sandbox:latest';
      exec(`${d} pull ${HUB_IMAGE} 2>&1`, { timeout: 300000 }, (pullErr) => {
        if (!pullErr) {
          exec(`${d} tag ${HUB_IMAGE} ${IMAGE} 2>/dev/null`, () => run());
          return;
        }
        // Fallback: build locally
        exec(`${d} build -t ${IMAGE} "${sandboxDir}" 2>&1`, { timeout: 600000 }, (buildErr, buildOut) => {
          if (buildErr) { cb(`Build failed: ${buildOut}`); return; }
          run();
        });
      });
    });
  });
}

// ── Run command in sandbox ───────────────────────────────────
function runInSandbox(cmd, onLine, onDone) {
  if (!isSafeCommand(cmd)) {
    onDone({ error: `Command not allowed: ${cmd.split(' ')[0]}. Allowed tools: ${ALLOWED_TOOLS.join(', ')}` });
    return;
  }

  const d = getDockerPrefix();
  const baseArgs = d === 'sudo docker' ? ['sudo', 'docker'] : ['docker'];
  const args = [...baseArgs.slice(1), 'exec', '-u', 'sandboxuser', CONTAINER_NAME, 'sh', '-c', cmd];
  const proc = spawn(baseArgs[0], args);
  const lines = [];
  let killed = false;

  // Timeout — kill if too slow
  const timeout = setTimeout(() => {
    killed = true;
    proc.kill('SIGKILL');
    onLine('[!] Scan timeout — killed after 5 minutes');
  }, MAX_RUNTIME_MS);

  proc.stdout.on('data', (d) => {
    d.toString().split('\n').filter(Boolean).forEach(line => {
      lines.push(line);
      onLine(line);
    });
  });

  proc.stderr.on('data', (d) => {
    d.toString().split('\n').filter(Boolean).forEach(line => {
      onLine(`[!] ${line}`);
    });
  });

  proc.on('close', (code) => {
    clearTimeout(timeout);
    onDone({ lines, code, killed, sandbox: CONTAINER_NAME });
  });

  return proc;
}

// ── HTTP Server ──────────────────────────────────────────────
const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // GET /health — health check
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, CORS);
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  // GET /status — check if sandbox is running
  if (req.method === 'GET' && url.pathname === '/status') {
    getSandboxStatus((info) => {
      res.writeHead(200, CORS);
      res.end(JSON.stringify({
        ...info,
        container: CONTAINER_NAME,
        allowedTools: ALLOWED_TOOLS,
        host: os.hostname(),
        sandboxApi: 'v1.0',
      }));
    });
    return;
  }

  // POST /start — start the sandbox container
  if (req.method === 'POST' && url.pathname === '/start') {
    startSandbox((err) => {
      res.writeHead(err ? 500 : 200, CORS);
      res.end(JSON.stringify(err ? { error: err } : { started: true }));
    });
    return;
  }

  // POST /run — run a command in the sandbox (streaming via SSE)
  if (req.method === 'POST' && url.pathname === '/run') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      let payload;
      try { payload = JSON.parse(body); } catch(e) {
        res.writeHead(400, CORS);
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
        return;
      }

      const { cmd } = payload;
      if (!cmd) {
        res.writeHead(400, CORS);
        res.end(JSON.stringify({ error: 'cmd required' }));
        return;
      }

      // Server-sent events for streaming output
      res.writeHead(200, {
        ...CORS,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      res.write(`data: ${JSON.stringify({ type: 'start', cmd, sandbox: CONTAINER_NAME })}\n\n`);

      runInSandbox(cmd,
        (line) => {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ type: 'line', line })}\n\n`);
          }
        },
        (result) => {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify({ type: 'done', ...result })}\n\n`);
            res.end();
          }
        }
      );
    });
    return;
  }

  // POST /stop — stop the sandbox container
  if (req.method === 'POST' && url.pathname === '/stop') {
    exec(`${getDockerPrefix()} stop ${CONTAINER_NAME}`, (err) => {
      res.writeHead(200, CORS);
      res.end(JSON.stringify({ stopped: !err }));
    });
    return;
  }

  res.writeHead(404, CORS);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🛡️  Hermes Sandbox API running on http://127.0.0.1:${PORT}`);
  console.log(`📦  Container: ${CONTAINER_NAME}`);
  console.log(`🔒  Allowed tools: ${ALLOWED_TOOLS.join(', ')}`);
  console.log(`⏱️   Max scan runtime: ${MAX_RUNTIME_MS/1000}s\n`);
});

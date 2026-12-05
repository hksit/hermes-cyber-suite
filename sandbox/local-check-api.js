#!/usr/bin/env node
// local-check-api.js — Hermes Cyber Suite
// Port 7789 — Safe READ-ONLY system inspection commands for ASD E8 verification
// SECURITY: Only whitelisted read-only commands. No write, no sudo, no shell metacharacters.
// Run on the Kali VPS host (not inside Docker) so students can inspect real system state.

const http = require('http');
const { exec, spawn } = require('child_process');
const os = require('os');

const PORT = 7789;
const CORS_ORIGIN = 'http://localhost:3000';
const MAX_OUTPUT = 50000; // chars

// ── Safe command whitelist ────────────────────────────────────
// Only read-only commands. Each entry: { cmd, label, os: 'linux'|'both' }
// Arguments are NEVER user-supplied — these are fixed commands only.
const E8_CHECKS = {
  // ── Patch Applications ────────────────────────────────────
  patch_app_pending: {
    label: 'Pending app updates',
    cmd: 'apt list --upgradable 2>/dev/null | head -30',
    os: 'linux',
  },
  patch_app_recent: {
    label: 'Recently installed packages (last 10)',
    cmd: 'grep " install " /var/log/dpkg.log 2>/dev/null | tail -10 || echo "dpkg log not available"',
    os: 'linux',
  },
  patch_app_kernel: {
    label: 'Installed kernel versions',
    cmd: 'dpkg -l | grep linux-image | awk \'{print $2, $3}\'',
    os: 'linux',
  },

  // ── Patch OS ─────────────────────────────────────────────
  patch_os_version: {
    label: 'OS version',
    cmd: 'cat /etc/os-release',
    os: 'linux',
  },
  patch_os_kernel: {
    label: 'Running kernel',
    cmd: 'uname -r',
    os: 'linux',
  },
  patch_os_uptime: {
    label: 'Last reboot (patch applied when)',
    cmd: 'last reboot | head -5',
    os: 'linux',
  },
  patch_os_security_updates: {
    label: 'Security updates pending',
    cmd: 'apt-get -s upgrade 2>/dev/null | grep -i "^Inst" | grep -i security | head -20 || echo "No security updates pending"',
    os: 'linux',
  },

  // ── MFA ──────────────────────────────────────────────────
  mfa_pam: {
    label: 'MFA PAM modules configured',
    cmd: 'grep -r "pam_google_authenticator\\|pam_duo\\|pam_oath\\|pam_u2f" /etc/pam.d/ 2>/dev/null | head -20 || echo "No MFA PAM module found"',
    os: 'linux',
  },
  mfa_ssh_config: {
    label: 'SSH authentication methods',
    cmd: 'sshd -T 2>/dev/null | grep -i "authentication\\|pubkey\\|password\\|challengeresponse" | head -15',
    os: 'linux',
  },
  mfa_ssh_config_file: {
    label: 'sshd_config AuthenticationMethods',
    cmd: 'grep -i "AuthenticationMethods\\|PasswordAuthentication\\|PubkeyAuthentication\\|ChallengeResponseAuthentication" /etc/ssh/sshd_config 2>/dev/null',
    os: 'linux',
  },

  // ── Restrict Admin Privileges ────────────────────────────
  admin_sudoers: {
    label: 'Who has sudo rights',
    cmd: 'grep -v "^#\\|^$" /etc/sudoers 2>/dev/null | head -30',
    os: 'linux',
  },
  admin_sudo_group: {
    label: 'Users in sudo/wheel/admin groups',
    cmd: 'getent group sudo wheel admin 2>/dev/null',
    os: 'linux',
  },
  admin_recent_root: {
    label: 'Recent root logins (should be minimal)',
    cmd: 'last root 2>/dev/null | head -10 || echo "No root login records"',
    os: 'linux',
  },
  admin_auth_log: {
    label: 'Recent sudo usage',
    cmd: 'grep "sudo:" /var/log/auth.log 2>/dev/null | tail -15 || journalctl -n 15 _COMM=sudo 2>/dev/null | tail -15 || echo "auth log not readable (run as root)"',
    os: 'linux',
  },

  // ── Application Control ───────────────────────────────────
  appcontrol_apparmor: {
    label: 'AppArmor status',
    cmd: 'aa-status 2>/dev/null || apparmor_status 2>/dev/null || echo "AppArmor not found"',
    os: 'linux',
  },
  appcontrol_selinux: {
    label: 'SELinux status',
    cmd: 'getenforce 2>/dev/null && sestatus 2>/dev/null || echo "SELinux not found (expected on Debian/Kali)"',
    os: 'linux',
  },
  appcontrol_suid: {
    label: 'SUID/SGID binaries (unexpected ones = risk)',
    cmd: 'find /usr/bin /usr/sbin /bin /sbin -perm /6000 -type f 2>/dev/null | head -20',
    os: 'linux',
  },

  // ── Macro Settings ───────────────────────────────────────
  macro_libreoffice: {
    label: 'LibreOffice macro security setting',
    cmd: 'find /home -name "registrymodifications.xcu" 2>/dev/null -exec grep -l -i macro {} \\; | head -5 | xargs grep -i "MacroSecurityLevel\\|Basic" 2>/dev/null | head -10 || echo "LibreOffice config not found"',
    os: 'linux',
  },
  macro_ms_office_running: {
    label: 'Check if Microsoft Office processes running',
    cmd: 'ps aux 2>/dev/null | grep -i "winword\\|excel\\|powerpnt\\|outlook" | grep -v grep || echo "No MS Office processes running"',
    os: 'linux',
  },

  // ── User Application Hardening ────────────────────────────
  hard_firefox_policy: {
    label: 'Firefox enterprise policy',
    cmd: 'cat /etc/firefox/policies/policies.json 2>/dev/null | python3 -m json.tool 2>/dev/null || echo "No Firefox policy file found"',
    os: 'linux',
  },
  hard_chrome_policy: {
    label: 'Chrome/Chromium policy',
    cmd: 'ls /etc/opt/chrome/policies/managed/ 2>/dev/null && cat /etc/opt/chrome/policies/managed/*.json 2>/dev/null | python3 -m json.tool || echo "No Chrome policy found"',
    os: 'linux',
  },
  hard_flash: {
    label: 'Flash plugin (should NOT exist)',
    cmd: 'find /usr /opt -name "libflashplayer*" 2>/dev/null && echo "⚠ FLASH FOUND — FAIL" || echo "✓ No Flash — PASS"',
    os: 'linux',
  },
  hard_java: {
    label: 'Java browser plugins',
    cmd: 'find /usr -name "libnpjp2*" -o -name "IcedTeaPlugin*" 2>/dev/null && echo "⚠ Java plugin found" || echo "✓ No Java browser plugin"',
    os: 'linux',
  },

  // ── Backups ───────────────────────────────────────────────
  backup_cron: {
    label: 'Cron backup jobs',
    cmd: 'crontab -l 2>/dev/null | grep -i "rsync\\|backup\\|dump\\|tar"; grep -r "rsync\\|backup" /etc/cron.d/ /etc/cron.daily/ /etc/cron.weekly/ 2>/dev/null | head -15 || echo "No cron backup jobs found"',
    os: 'linux',
  },
  backup_mounts: {
    label: 'Backup mount points',
    cmd: 'mount 2>/dev/null | grep -i "backup\\|nas\\|nfs\\|cifs\\|smb" || echo "No backup mounts found"',
    os: 'linux',
  },
  backup_recent_files: {
    label: 'Recent backup files (last 24hr)',
    cmd: 'find /backup /mnt /media -name "*.tar.gz" -o -name "*.bak" -o -name "*.dump" 2>/dev/null -newer /tmp -mtime -1 | head -10 || echo "No recent backup files found in common locations"',
    os: 'linux',
  },
  backup_systemd_timer: {
    label: 'Backup systemd timers',
    cmd: 'systemctl list-timers 2>/dev/null | grep -i "backup\\|rsync\\|dump" || echo "No backup timers found"',
    os: 'linux',
  },

  // ── General system info ───────────────────────────────────
  sys_info: {
    label: 'System overview',
    cmd: 'echo "=== HOSTNAME ===" && hostname && echo "=== OS ===" && cat /etc/os-release | grep PRETTY && echo "=== KERNEL ===" && uname -r && echo "=== UPTIME ===" && uptime && echo "=== USERS ===" && who',
    os: 'linux',
  },
  sys_open_ports: {
    label: 'Listening ports (local)',
    cmd: 'ss -tlnp 2>/dev/null | head -30 || netstat -tlnp 2>/dev/null | head -30',
    os: 'linux',
  },
  sys_firewall: {
    label: 'Firewall status',
    cmd: 'ufw status 2>/dev/null || iptables -L -n --line-numbers 2>/dev/null | head -30 || nft list ruleset 2>/dev/null | head -20 || echo "No firewall tool found"',
    os: 'linux',
  },
  sys_failed_logins: {
    label: 'Failed login attempts',
    cmd: 'lastb 2>/dev/null | head -15 || grep "Failed password" /var/log/auth.log 2>/dev/null | tail -15 || echo "Login failure log not readable"',
    os: 'linux',
  },
};

// ── CORS helper ───────────────────────────────────────────────
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res, code, obj) {
  cors(res);
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

// ── HTTP server ───────────────────────────────────────────────
const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  // GET /health — health check
  if (req.method === 'GET' && path === '/health') {
    return json(res, 200, { ok: true });
  }

  // GET /checks — list all available checks
  if (req.method === 'GET' && path === '/checks') {
    const list = Object.entries(E8_CHECKS).map(([id, c]) => ({
      id, label: c.label, os: c.os
    }));
    return json(res, 200, { checks: list, platform: os.platform(), hostname: os.hostname() });
  }

  // POST /run — run a specific whitelisted check (SSE streaming)
  if (req.method === 'POST' && path === '/run') {
    let body = '';
    req.on('data', d => { body += d; });
    req.on('end', () => {
      let checkId;
      try { checkId = JSON.parse(body).check; } catch(e) { return json(res, 400, { error: 'Bad JSON' }); }

      const check = E8_CHECKS[checkId];
      if (!check) return json(res, 400, { error: `Unknown check: ${checkId}` });

      // SSE headers
      cors(res);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      const send = (line) => {
        res.write(`data: ${JSON.stringify({ line })}\n\n`);
      };

      send(`[*] Running: ${check.label}`);
      send(`[*] Command: ${check.cmd}`);
      send('---');

      let totalOutput = 0;

      const proc = exec(check.cmd, { shell: '/bin/bash', timeout: 30000 }, (err, stdout, stderr) => {
        if (err && !stdout) {
          send(`[!] Error: ${err.message}`);
        }
        if (stderr && stderr.trim()) {
          stderr.trim().split('\n').forEach(l => send(`[~] ${l}`));
        }
        send('---');
        send('[+] Done');
        res.end();
      });

      proc.stdout.on('data', (data) => {
        totalOutput += data.length;
        if (totalOutput > MAX_OUTPUT) {
          send('[!] Output truncated — too large');
          proc.kill();
          return;
        }
        data.toString().split('\n').filter(Boolean).forEach(l => send(l));
      });

      proc.stderr.on('data', (data) => {
        data.toString().split('\n').filter(Boolean).forEach(l => {
          if (l.trim()) send(`[~] ${l}`);
        });
      });
    });
    return;
  }

  json(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🔍  Hermes Local Check API — http://127.0.0.1:${PORT}`);
  console.log(`🔒  CORS: ${CORS_ORIGIN} only`);
  console.log(`📋  ${Object.keys(E8_CHECKS).length} E8 verification checks available`);
  console.log(`    GET  /checks — list all checks`);
  console.log(`    POST /run    — run a check (SSE streaming)`);
});

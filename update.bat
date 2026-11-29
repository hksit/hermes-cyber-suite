@echo off
REM ============================================================
REM  Hermes Cyber Suite — Auto Updater (Windows)
REM  Double-click this file to update and launch the dashboard
REM ============================================================

title Hermes Cyber Suite — Auto Updater

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║   HERMES CYBER SUITE — AUTO UPDATER          ║
echo  ╚══════════════════════════════════════════════╝
echo.

REM ── Check git ────────────────────────────────────────────────
where git >nul 2>nul
if %errorlevel% neq 0 (
  echo  [ERROR] git not found.
  echo  Install Git from: https://git-scm.com/download/win
  echo.
  pause
  exit /b 1
)

REM ── Check node ───────────────────────────────────────────────
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo  [ERROR] Node.js not found.
  echo  Install from: https://nodejs.org
  echo.
  pause
  exit /b 1
)

REM ── Fetch latest ─────────────────────────────────────────────
echo  [1/4] Checking for updates from GitHub...
git fetch origin main --quiet 2>nul

REM Get local and remote commit hashes
for /f %%i in ('git rev-parse HEAD') do set LOCAL=%%i
for /f %%i in ('git rev-parse origin/main') do set REMOTE=%%i

if "%LOCAL%"=="%REMOTE%" (
  echo  [OK] Already up to date!
  echo.
) else (
  echo  [UPDATE] New updates found — downloading...
  echo.

  REM ── Pull changes ───────────────────────────────────────────
  echo  [2/4] Pulling latest code...
  git pull origin main
  echo  [OK] Code updated!
  echo.

  REM ── Install dependencies ───────────────────────────────────
  echo  [3/4] Installing dependencies...
  if exist dashboard (
    cd dashboard
    npm install --silent
    cd ..
  ) else (
    npm install --silent
  )
  echo  [OK] Dependencies installed!
  echo.
)

REM ── Start dashboard ──────────────────────────────────────────
echo  [4/4] Starting Hermes Cyber Suite...
echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║   Dashboard → http://localhost:3000           ║
echo  ╚══════════════════════════════════════════════╝
echo.
echo  Press Ctrl+C to stop, or close this window.
echo.

if exist dashboard (
  cd dashboard
  npm start
) else (
  npm start
)

pause

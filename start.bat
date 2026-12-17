@echo off
setlocal
title Voice of Cyprus
cd /d "%~dp0"

echo.
echo  ==========================================================
echo    Voice of Cyprus - AI-Powered Citizen Participation
echo    Your Voice. Your Ideas. Our Future.
echo  ==========================================================
echo.

REM ---- 1. Node.js ----
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Download the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

REM ---- 2. Dependencies ----
if not exist "node_modules\" (
  echo [setup] Installing project dependencies - first run only...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

REM ---- 3. Ollama (optional - the app works without it) ----
where ollama >nul 2>nul
if errorlevel 1 (
  echo [warning] Ollama was not found. The app will start, but AI features will show "AI Offline".
  echo           Install Ollama from https://ollama.com/download to enable local AI.
  goto start_app
)

powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://127.0.0.1:11434/api/tags -TimeoutSec 3 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo [setup] Starting Ollama in the background...
  start "" /min ollama serve
  timeout /t 5 /nobreak >nul
)

ollama list | findstr /i /c:"qwen3:4b" >nul
if errorlevel 1 (
  echo [setup] The model qwen3:4b is not installed yet. Downloading it now - about 2.5 GB, one time only...
  ollama pull qwen3:4b
)

REM Warm the model up in the background so the first AI request during the demo is fast.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "try { Invoke-RestMethod -Method Post -Uri http://127.0.0.1:11434/api/generate -Body '{\"model\":\"qwen3:4b\",\"keep_alive\":\"30m\"}' -ContentType 'application/json' -TimeoutSec 180 | Out-Null } catch {}"

:start_app
echo.
echo [start] Starting backend (port 3001) and frontend (port 5173)...
echo [start] The browser will open automatically. Close this window to stop the app.
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 5; Start-Process 'http://127.0.0.1:5173'"
call npm run dev

pause

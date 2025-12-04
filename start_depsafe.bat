@echo off
title 🚀 DepSafe Launcher
echo ===========================================
echo       🚀 Starting DepSafe Project
echo ===========================================

REM --- Set working directory to where this .bat file is ---
cd /d "%~dp0"
set ROOT=%cd%

REM --- Step 0: Load Configuration ---
if exist .env (
    echo Loading configuration from .env...
    for /f "usebackq eol=# tokens=1,2 delims==" %%a in (".env") do (
        if not "%%a"=="" (
            if not "%%b"=="" (
                REM Trim spaces by setting variable without quotes
                set "%%a=%%b"
                call echo   Loaded: %%a=%%b
            )
        )
    )
) else (
    echo ⚠️  .env file not found. Using defaults.
    set "SERVER_HOST=0.0.0.0"
    set "API_PORT=8000"
    set "FRONTEND_PORT=3000"
)

REM --- Step 1: Generate SSL Certificates ---
echo.
echo [1/5] Generating SSL certificates for %SERVER_HOST%...
python generate_certs.py
if %errorlevel% neq 0 (
    echo ⚠️  Failed to generate certificates. Continuing anyway...
)

REM --- Step 2: Trust SSL Certificate ---
echo.
echo [2/5] Trusting SSL Certificate...
certutil -user -addstore "Root" "%ROOT%\certs\cert.pem" >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Certificate added to Trusted Root.
) else (
    echo ⚠️  Could not auto-trust certificate. You may see browser warnings.
)

REM --- Step 3: Setup Python Backend ---
echo.
echo [3/5] Setting up Python backend...
cd "%ROOT%\backend"

if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)

call venv\Scripts\activate
echo Installing Python dependencies...
pip install --upgrade pip >nul
pip install -r requirements.txt

echo ✅ Backend environment ready.

REM --- Step 4: Start Backend ---
echo.
echo [4/5] Starting FastAPI backend on %SERVER_HOST%:%API_PORT%...
start "DepSafe Backend" cmd /k "cd /d %ROOT%\backend && call venv\Scripts\activate && python -m uvicorn app.main:app --reload --host %SERVER_HOST% --port %API_PORT% --ssl-keyfile=..\certs\key.pem --ssl-certfile=..\certs\cert.pem"

REM --- Step 5: Setup Dashboard ---
echo.
echo [5/5] Setting up dashboard (Next.js frontend)...
cd "%ROOT%\dashboard"
if not exist node_modules (
    echo Installing Node.js dependencies...
    call npm install
)
echo ✅ Dashboard dependencies ready.

REM --- Step 5: Start Dashboard ---
echo Starting dashboard on %SERVER_HOST%:%FRONTEND_PORT%...

REM Construct NEXT_PUBLIC_API_URL dynamically
REM If SERVER_HOST is 0.0.0.0, use localhost for browser compatibility
if "%SERVER_HOST%"=="0.0.0.0" (
    set NEXT_PUBLIC_API_URL=https://localhost:%API_PORT%
) else (
    set NEXT_PUBLIC_API_URL=https://%SERVER_HOST%:%API_PORT%
)

echo Setting NEXT_PUBLIC_API_URL=%NEXT_PUBLIC_API_URL%

start "DepSafe Dashboard" cmd /k "cd /d %ROOT%\dashboard && set NEXT_PUBLIC_API_URL=%NEXT_PUBLIC_API_URL% && set PORT=%FRONTEND_PORT% && set SERVER_HOST=%SERVER_HOST% && echo Environment: NEXT_PUBLIC_API_URL=%NEXT_PUBLIC_API_URL% && npm run dev:ssl"

REM --- Step 6: Summary ---
echo.
echo ===========================================
echo ✅ DepSafe is now running:
echo.
echo   🌐 Backend  → https://localhost:%API_PORT%  (or https://%SERVER_HOST%:%API_PORT%)
echo   💻 Dashboard → https://localhost:%FRONTEND_PORT%  (or https://%SERVER_HOST%:%FRONTEND_PORT%)
echo ===========================================

pause

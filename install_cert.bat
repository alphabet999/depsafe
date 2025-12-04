@echo off
title 🛡️ Install DepSafe Certificate
echo ===================================================
echo   Installing DepSafe SSL Certificate to Trusted Root
echo ===================================================
echo.
echo This will fix the "NET::ERR_CERT_AUTHORITY_INVALID" error
echo by telling Windows to trust your local self-signed certificate.
echo.
echo ⚠️  You may see a Windows Security prompt asking for permission.
echo    Please click "Yes" to continue.
echo.

cd /d "%~dp0"

if not exist "certs\cert.pem" (
    echo ❌ Error: certs\cert.pem not found!
    echo    Make sure you are running this from the project root.
    pause
    exit /b
)

certutil -user -addstore "Root" "certs\cert.pem"

echo.
echo ===================================================
echo ✅ Certificate installed successfully!
echo.
echo 🔄 PLEASE RESTART YOUR BROWSER COMPLETELY (Close all windows)
echo    for the changes to take effect.
echo ===================================================
pause

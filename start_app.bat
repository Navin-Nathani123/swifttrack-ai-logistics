@echo off
echo ====================================================
echo  🚀 Starting SwiftTrack AI Logistics Chatbot
echo ====================================================
echo.

cd /d "%~dp0"

echo [1/2] Launching backend server on port 3000...
start cmd /k "node server.js"

echo [2/2] Waiting for server to initialize...
timeout /t 2 /nobreak >nul

echo [3/3] Opening browser at http://localhost:3000 ...
start http://localhost:3000

echo.
echo ====================================================
echo  ✅ Application is running!
echo  Keep the server window open while using the app.
echo ====================================================
pause

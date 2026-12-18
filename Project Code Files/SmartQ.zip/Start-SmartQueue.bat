@echo off
title SmartQ MERN Stack Launcher
cd /d "%~dp0"
echo ======================================================
echo   SmartQ - MERN Stack Application Launcher
echo   Backend:  http://127.0.0.1:8000
echo   Frontend: http://localhost:5173
echo ======================================================
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:5173"
npm start
pause


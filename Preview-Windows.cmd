@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js is required to start this preview. & pause & exit /b 1)
start "Imam Ali Center preview" /min node Tools\preview.cjs
timeout /t 1 /nobreak >nul
start "" http://127.0.0.1:3104/

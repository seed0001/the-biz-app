@echo off
echo Starting Business Suite...
cd /d "%~dp0"
start "" http://localhost:3000
npx next dev

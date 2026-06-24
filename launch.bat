@echo off
title BizCore Dev Server
cd /d "%~dp0"
echo Starting BizCore...
echo.
start "" http://localhost:3000
cmd /k "npx next dev"

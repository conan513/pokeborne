@echo off
title Pokeborne Offline & Co-op Server
cd /d "%~dp0"
echo Starting Pokeborne local server (cache mode)...
start "" "http://localhost:8080"
if "%~1"=="" (
  call npm run start:cache
) else (
  call npm run start:cache -- %*
)
pause

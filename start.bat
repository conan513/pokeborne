@echo off
title Pokeborne Offline & Co-op Server
cd /d "%~dp0"
echo Starting Pokeborne local server...
start "" "http://localhost:8080"
node server.js %*
pause

@echo off
title Pokeborne Client Updater
cd /d "%~dp0"
echo Checking and updating Pokeborne client from patch.gg...
echo.
if "%~1"=="" (
  call npm run update
) else (
  call npm run update -- %*
)
echo.
pause

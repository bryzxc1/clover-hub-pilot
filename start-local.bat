@echo off
title Clover Hub Pilot — Server (Tunnel Ready)
cd /d "%~dp0"
set TRUST_PROXY=1
node server.mjs
pause

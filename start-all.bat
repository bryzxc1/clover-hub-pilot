@echo off
title Clover Hub Pilot — Starting All Services
cd /d "%~dp0"
echo Starting Clover Hub Pilot (Server + Cloudflare Tunnel + PC-1 Agent)...
start "Clover Hub Pilot — Server" cmd /k "%~dp0start-local.bat"
timeout /t 2 /nobreak >nul
start "Clover Hub Pilot — Cloudflare Tunnel" cmd /k "%~dp0start-tunnel.bat"
start "Clover Hub Pilot — PC-1 Agent" cmd /k "%~dp0start-agent.bat"
echo.
echo All 3 windows launched! Look at the Cloudflare Tunnel window for your https://....trycloudflare.com link.
timeout /t 4 >nul

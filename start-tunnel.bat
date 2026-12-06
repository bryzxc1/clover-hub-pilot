@echo off
title Songza Shop — Cloudflare Tunnel
set CF=cloudflared
if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" set CF="C:\Program Files (x86)\cloudflared\cloudflared.exe"
if exist "C:\Program Files\cloudflared\cloudflared.exe" set CF="C:\Program Files\cloudflared\cloudflared.exe"
if exist "%USERPROFILE%\.cloudflared\config.yml" (
  echo Starting permanent Songza Shop Named Tunnel -> https://songza.shop
  echo.
  %CF% tunnel run songza-shop
) else (
  echo Starting Cloudflare Quick Tunnel -> http://127.0.0.1:3080
  echo.
  %CF% tunnel --url http://127.0.0.1:3080
)
pause

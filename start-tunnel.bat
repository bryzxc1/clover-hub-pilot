@echo off
title Clover Hub Pilot — Cloudflare Tunnel
echo Starting Cloudflare Tunnel -> http://127.0.0.1:3080
echo (Copy the https://....trycloudflare.com link below to share with clients and PC-2 / PC-3!)
echo.
cloudflared tunnel --url http://127.0.0.1:3080
pause

@echo off
title Clover Hub Pilot — Roblox Agent
cd /d "%~dp0"
if "%PILOTHUB_SERVER%"=="" (
  python agent.py --filter Roblox
) else (
  python agent.py --server "%PILOTHUB_SERVER%" --token "%AGENT_TOKEN%" --filter Roblox
)
pause

@echo off
title Clover Hub Pilot — Roblox Agent
cd /d "%~dp0"
if "%PILOT_PC_NAME%"=="" set PILOT_PC_NAME=PC-1
if "%PILOTHUB_SERVER%"=="" (
  python agent.py --pc "%PILOT_PC_NAME%" --filter Roblox
) else (
  python agent.py --pc "%PILOT_PC_NAME%" --server "%PILOTHUB_SERVER%" --token "%AGENT_TOKEN%" --filter Roblox
)
pause

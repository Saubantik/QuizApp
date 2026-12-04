@echo off
cd /d "%~dp0"
if exist "QuizApp.exe" (
  QuizApp.exe --stop
) else (
  node scripts\launcher.mjs --stop
)

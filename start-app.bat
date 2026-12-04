@echo off
cd /d "%~dp0"
if exist "QuizApp.exe" (
  QuizApp.exe
) else (
  node scripts\launcher.mjs
)

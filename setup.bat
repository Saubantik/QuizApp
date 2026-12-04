@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================================
echo   QuizApp — First-Time Local Setup (Windows)
echo ============================================================

where node >nul 2>&1 || (echo [ERROR] Node.js is not installed or not in PATH. & pause & exit /b 1)
where npm >nul 2>&1 || (echo [ERROR] npm is not available. & pause & exit /b 1)
where docker >nul 2>&1 || (echo [WARN] Docker not found. Ensure PostgreSQL is running manually.)

if not exist ".env" (
  echo [1/6] Creating .env from .env.example...
  copy ".env.example" ".env" >nul
)

echo [2/6] Installing npm dependencies...
call npm install || (echo [ERROR] npm install failed. & pause & exit /b 1)

echo [3/6] Starting PostgreSQL via Docker Compose...
docker compose up -d postgres
if %ERRORLEVEL% NEQ 0 (
  echo [WARN] Could not start Docker PostgreSQL. Ensure Docker Desktop is running or PostgreSQL is reachable via DATABASE_URL.
)

echo [4/6] Generating Prisma client...
call npx prisma generate || (echo [ERROR] prisma generate failed. & pause & exit /b 1)

echo [5/6] Syncing database schema and seeding independent question bank...
call npx prisma db push
call npm run db:seed

echo [6/6] Setup complete!
echo To create an Administrator account securely, run: npm run admin:create
echo To start QuizApp, run: start-app.bat
pause

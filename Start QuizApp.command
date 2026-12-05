#!/usr/bin/env bash
# ==============================================================================
#  QuizApp — macOS One-Click Control Launcher (v1.3.0)
#  Double-click in Finder to verify prerequisites, auto-update, and start QuizApp
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

BLUE='\033[1;34m'
GREEN='\033[1;32m'
AMBER='\033[1;33m'
RED='\033[1;31m'
DIM='\033[2m'
RESET='\033[0m'

echo ""
echo -e "${BLUE}================================================================${RESET}"
echo -e "${BLUE}   QuizApp v1.3.0 — macOS Control Center${RESET}"
echo -e "${DIM}   Learn. Challenge. Improve.${RESET}"
echo -e "${BLUE}================================================================${RESET}"
echo ""

# Ensure Homebrew PATH is loaded on Apple Silicon (/opt/homebrew) and Intel (/usr/local)
for BREW_BIN in /opt/homebrew/bin/brew /usr/local/bin/brew; do
  if [ -x "$BREW_BIN" ]; then
    eval "$("$BREW_BIN" shellenv)"
    break
  fi
done

ensure_homebrew() {
  if ! command -v brew >/dev/null 2>&1; then
    echo -e "${AMBER}[SETUP] Homebrew is not installed.${RESET}"
    read -r -p "Install Homebrew automatically to set up Node.js & Docker? [Y/n]: " ans
    if [[ "${ans:-Y}" =~ ^[Yy]$ ]]; then
      /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
      for BREW_BIN in /opt/homebrew/bin/brew /usr/local/bin/brew; do
        if [ -x "$BREW_BIN" ]; then
          eval "$("$BREW_BIN" shellenv)"
          break
        fi
      done
    fi
  fi
}

# 1. Verify Node.js 20+
NEED_NODE=0
if ! command -v node >/dev/null 2>&1; then
  NEED_NODE=1
else
  NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
  if [ "$NODE_MAJOR" -lt 20 ]; then
    NEED_NODE=1
  fi
fi

if [ "$NEED_NODE" -eq 1 ]; then
  echo -e "${AMBER}[PREREQ] Node.js v20+ is missing or outdated.${RESET}"
  ensure_homebrew
  if command -v brew >/dev/null 2>&1; then
    echo -e "${BLUE}[INSTALL] Installing Node.js LTS via Homebrew...${RESET}"
    brew install node
  else
    echo -e "${RED}[ERROR] Please install Node.js 20+ from https://nodejs.org and re-open this launcher.${RESET}"
    read -r -p "Press Enter to exit..."
    exit 1
  fi
fi
echo -e "${GREEN}[OK]${RESET} Node.js $(node -v)"

# 2. Verify Docker Desktop
if ! command -v docker >/dev/null 2>&1 && [ ! -d "/Applications/Docker.app" ] && [ ! -d "$HOME/Applications/Docker.app" ]; then
  echo -e "${AMBER}[PREREQ] Docker Desktop is not installed.${RESET}"
  ensure_homebrew
  if command -v brew >/dev/null 2>&1; then
    echo -e "${BLUE}[INSTALL] Installing Docker Desktop via Homebrew...${RESET}"
    brew install --cask docker
  else
    echo -e "${RED}[ERROR] Please install Docker Desktop from https://www.docker.com/products/docker-desktop/${RESET}"
    read -r -p "Press Enter to exit..."
    exit 1
  fi
fi

if ! docker info >/dev/null 2>&1; then
  echo -e "${AMBER}[DOCKER] Launching Docker Desktop...${RESET}"
  open -a Docker || true
  echo -e "${DIM}Waiting for Docker Engine to initialize...${RESET}"
  for _ in $(seq 1 45); do
    if docker info >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done
fi

if docker info >/dev/null 2>&1; then
  echo -e "${GREEN}[OK]${RESET} Docker Engine active"
else
  echo -e "${AMBER}[WARN] Docker Engine did not respond yet. Ensure Docker Desktop finished starting.${RESET}"
fi

# 3. Non-blocking GitHub Release update check
UPDATE_JSON="$(node scripts/launcher.mjs --check-update 2>/dev/null || true)"
if echo "$UPDATE_JSON" | grep -q '"UPDATE_AVAILABLE"'; then
  LATEST_TAG="$(echo "$UPDATE_JSON" | sed -n 's/.*"tagName": *"\([^"]*\)".*/\1/p' | head -n 1)"
  echo ""
  echo -e "${BLUE}[UPDATE] A newer release of QuizApp (${LATEST_TAG}) is available on GitHub!${RESET}"
  read -r -p "Auto-update now (preserves your .env & database)? [Y/n]: " upd
  if [[ "${upd:-Y}" =~ ^[Yy]$ ]]; then
    node scripts/launcher.mjs --update
  fi
fi

# 4. Launch cross-platform interactive menu (or start immediately if --start passed)
if [[ "${1:-}" == "--start" ]]; then
  node scripts/launcher.mjs --start
else
  node scripts/launcher.mjs
fi

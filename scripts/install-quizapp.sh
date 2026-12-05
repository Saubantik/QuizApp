#!/usr/bin/env bash
# ==============================================================================
#  QuizApp — Universal Auto-Updating Installer for macOS & Linux (v1.3.0)
#  Usage:
#    curl -fsSL https://github.com/Saubantik/QuizApp/releases/latest/download/install-quizapp.sh | bash
# ==============================================================================
set -euo pipefail

REPO_OWNER="Saubantik"
REPO_NAME="QuizApp"
REPO_URL="https://github.com/${REPO_OWNER}/${REPO_NAME}.git"
API_URL="https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest"
INSTALL_DIR="${QUIZAPP_DIR:-$HOME/QuizApp}"
OS_NAME="$(uname -s)"

BLUE='\033[1;34m'
GREEN='\033[1;32m'
AMBER='\033[1;33m'
RED='\033[1;31m'
DIM='\033[2m'
RESET='\033[0m'

echo ""
echo -e "${BLUE}======================================================================${RESET}"
echo -e "${BLUE}   QuizApp — Official Auto-Updating Installer (macOS & Linux)${RESET}"
echo -e "${DIM}   Learn. Challenge. Improve.  ·  github.com/${REPO_OWNER}/${REPO_NAME}${RESET}"
echo -e "${BLUE}======================================================================${RESET}"
echo ""

# Load Homebrew environment if present on macOS
if [ "$OS_NAME" = "Darwin" ]; then
  for BREW_BIN in /opt/homebrew/bin/brew /usr/local/bin/brew; do
    if [ -x "$BREW_BIN" ]; then
      eval "$("$BREW_BIN" shellenv)"
      break
    fi
  done
fi

# 1. Resolve latest GitHub Release tag
LATEST_TAG="v1.3.0"
if command -v curl >/dev/null 2>&1; then
  FETCHED_TAG="$(curl -fsSL -H "User-Agent: QuizApp-Installer" "$API_URL" 2>/dev/null | sed -n 's/.*"tag_name": *"\([^"]*\)".*/\1/p' | head -n 1 || true)"
  if [ -n "$FETCHED_TAG" ]; then
    LATEST_TAG="$FETCHED_TAG"
  fi
fi
echo -e "${BLUE}[RELEASE]${RESET} Latest version: ${GREEN}${LATEST_TAG}${RESET}"
echo -e "${BLUE}[TARGET]${RESET}  Install folder: ${INSTALL_DIR}"
echo ""

# 2. Check & install core prerequisites
ensure_mac_brew() {
  if [ "$OS_NAME" = "Darwin" ] && ! command -v brew >/dev/null 2>&1; then
    echo -e "${AMBER}[SETUP] Installing Homebrew package manager...${RESET}"
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    for BREW_BIN in /opt/homebrew/bin/brew /usr/local/bin/brew; do
      if [ -x "$BREW_BIN" ]; then
        eval "$("$BREW_BIN" shellenv)"
        break
      fi
    done
  fi
}

if ! command -v git >/dev/null 2>&1; then
  if [ "$OS_NAME" = "Darwin" ]; then
    ensure_mac_brew
    brew install git
  else
    echo -e "${RED}[ERROR] git is required. Install git using your Linux package manager (e.g. sudo apt install git) and re-run.${RESET}"
    exit 1
  fi
fi
echo -e "${GREEN}[OK]${RESET} Git $(git --version | awk '{print $3}')"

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
  if [ "$OS_NAME" = "Darwin" ]; then
    ensure_mac_brew
    echo -e "${BLUE}[INSTALL] Installing Node.js LTS via Homebrew...${RESET}"
    brew install node
  else
    echo -e "${RED}[ERROR] Node.js v20+ is required. Install Node.js 20 LTS (https://nodejs.org) and re-run.${RESET}"
    exit 1
  fi
fi
echo -e "${GREEN}[OK]${RESET} Node.js $(node -v)"

if ! command -v docker >/dev/null 2>&1; then
  if [ "$OS_NAME" = "Darwin" ]; then
    ensure_mac_brew
    echo -e "${BLUE}[INSTALL] Installing Docker Desktop via Homebrew...${RESET}"
    brew install --cask docker
  else
    echo -e "${AMBER}[WARN] Docker not detected. Install Docker Engine + Docker Compose plugin for local PostgreSQL/Redis.${RESET}"
  fi
else
  echo -e "${GREEN}[OK]${RESET} Docker installed"
fi

# 3. Fresh clone OR safe in-place upgrade (preserving .env & PostgreSQL volumes!)
if [ -d "$INSTALL_DIR/.git" ]; then
  echo -e "${BLUE}[UPGRADE]${RESET} Existing installation detected — updating safely while preserving .env & database..."
  cd "$INSTALL_DIR"
  node scripts/launcher.mjs --stop >/dev/null 2>&1 || true
  git fetch --tags origin
  git pull --ff-only origin main
else
  echo -e "${BLUE}[DOWNLOAD]${RESET} Cloning QuizApp into ${INSTALL_DIR}..."
  mkdir -p "$(dirname "$INSTALL_DIR")"
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

# 4. Install dependencies, Prisma client, and production build
echo -e "${BLUE}[BUILD]${RESET} Installing Node.js packages..."
npm install

echo -e "${BLUE}[PRISMA]${RESET} Generating Prisma ORM client..."
npx prisma generate

if [ ! -f "$INSTALL_DIR/.env" ] && [ -f "$INSTALL_DIR/.env.example" ]; then
  echo -e "${BLUE}[CONFIG]${RESET} Generating secure .env configuration..."
  FRESH_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
  sed -e 's|REDIS_URL=""|REDIS_URL="redis://localhost:6379"|' \
      -e "s|dev_only_change_me_to_a_long_random_64_char_secret_in_production|${FRESH_SECRET}|" \
      "$INSTALL_DIR/.env.example" > "$INSTALL_DIR/.env"
fi

echo -e "${BLUE}[BUILD]${RESET} Compiling optimized Next.js production bundle..."
npm run build

echo "${LATEST_TAG#v}" > "$INSTALL_DIR/.quizapp-version"
chmod +x "$INSTALL_DIR/Start QuizApp.command" "$INSTALL_DIR/scripts/install-quizapp.sh" 2>/dev/null || true

# 5. Create convenient macOS Desktop launcher symlink
if [ "$OS_NAME" = "Darwin" ] && [ -d "$HOME/Desktop" ]; then
  ln -sf "$INSTALL_DIR/Start QuizApp.command" "$HOME/Desktop/Start QuizApp.command"
  echo -e "${GREEN}[OK]${RESET} Created Desktop shortcut: ~/Desktop/Start QuizApp.command"
fi

echo ""
echo -e "${GREEN}======================================================================${RESET}"
echo -e "${GREEN}   QuizApp ${LATEST_TAG} Installed Successfully!${RESET}"
echo -e "${GREEN}======================================================================${RESET}"
echo ""
if [ "$OS_NAME" = "Darwin" ]; then
  echo -e "  Double-click ${BLUE}~/Desktop/Start QuizApp.command${RESET} (or run ${BLUE}cd \"$INSTALL_DIR\" && npm run launch${RESET})"
else
  echo -e "  Run ${BLUE}cd \"$INSTALL_DIR\" && npm run launch${RESET} to start QuizApp"
fi
echo ""

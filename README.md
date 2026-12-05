<div align="center">

<img src="src/app/icon.png" alt="QuizApp Icon" width="88" height="88" />

# QuizApp

### *Learn. Challenge. Improve.*

**A Full-Stack Intelligent Quiz, Examination, and Learning Management System**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat&logo=redis&logoColor=white)](https://redis.io/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?style=flat&logo=socket.io&logoColor=white)](https://socket.io/)
[![Tests](https://img.shields.io/badge/Tests-Vitest%20%2B%20Playwright-6E9F18?style=flat)](docs/guides/TESTING.md)
[![Latest Release](https://img.shields.io/github/v/release/Saubantik/QuizApp?style=flat&color=2563EB&label=Download)](https://github.com/Saubantik/QuizApp/releases/latest)
[![Platform](https://img.shields.io/badge/Platforms-Windows%20%7C%20macOS%20%7C%20Linux-0F172A?style=flat)](#quick-start)

[Quick Start](#quick-start) • [Features](#key-features) • [Architecture](#system-architecture) • [Project Structure](#project-structure) • [Documentation Hub](#documentation-hub) • [Troubleshooting](#troubleshooting) • [Project Team](#project-team)

</div>

---

## Table of Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Quick Start](#quick-start)
5. [Portals & Routes Cheat Sheet](#portals--routes-cheat-sheet)
6. [Project Structure](#project-structure)
7. [Environment Variables](#environment-variables)
8. [Available Scripts & Commands](#available-scripts--commands)
9. [Testing & Quality Assurance](#testing--quality-assurance)
10. [Troubleshooting](#troubleshooting)
11. [Documentation Hub](#documentation-hub)
12. [Project Team](#project-team)

---

## Overview

**QuizApp** is a complete, production-oriented educational assessment and learning management platform engineered as a **modular monolith** with Next.js App Router, TypeScript (strict), PostgreSQL 16, Prisma ORM, Redis 7, and Socket.IO.

It completely replaces legacy client-only quiz apps that relied on the Open Trivia Database API and browser `localStorage`:

| Legacy Client-Only App | QuizApp Full-Stack Platform |
|---|---|
| Open Trivia Database API | **Independent PostgreSQL Question Bank** (33 academic categories, 1,023 validated seed questions, versioned) |
| Browser `localStorage` | **Normalized PostgreSQL 16 Database** (44 relational models, 12 enums, transactions, immutable attempt snapshots) |
| Simulated username login | **Argon2id + HTTP-only DB Sessions + TOTP 2FA + Redis Rate Limiting** |
| Single unprotected view | **Strictly Separated Learner Panel & Administrator Panel** with server-enforced RBAC |
| Client-side timers & scores | **Server-Authoritative Deadlines & Exact Centi-Point Scoring Engine** |
| No exam or classroom workflow | **Scheduled Examinations, Manual Descriptive Grading, Gradebook, Classrooms & Assignments** |
| Static rule-based bot | **Database-Backed Local Quiz Assistant** (+ optional Ollama / OpenAI-compatible adapter) |

> **Zero Paid APIs Required**: Every core feature — question bank, scoring, analytics, spaced-repetition flashcards, study planner, verifiable QR certificates, and Quiz Assistant — runs 100% locally without external subscriptions.

---

## Key Features

### Learner Panel
- **Personalized Dashboard**: Live KPI stats, XP & level progress bar, learning streak, dismissible onboarding checklist, **Daily Challenge** banner, upcoming examinations, and weak-topic focus cards.
- **Quiz Discovery & Custom Quiz Builder**: Browse official and approved community quizzes with bookmarks; configure custom quizzes with presets (*Quick Quiz*, *General Practice*, *Exam Preparation*, *Hard Challenge*, *Speed Test*, *Review Mistakes*) and live server pool-count validation.
- **Multiple Server-Enforced Quiz Modes**: Classic, Practice (immediate feedback & explanations), Examination, Speed Challenge, Survival (3 server-enforced lives), Adaptive, Daily Challenge, Review Mistakes, and Flashcards.
- **Distraction-Free Gameplay**: Server-synced countdown timer, autosave on every answer, browser refresh recovery, question navigator, flagging, full keyboard shortcuts (`←`/`→` navigate, `1–4`/`A–D` answer, `F` flag), **Submit Assessment Summary modal**, **KaTeX mathematical notation**, and dark-styled code blocks.
- **Detailed Results (`Q&A` & `Stats` Tabs)**: Filter by All/Correct/Incorrect/Unanswered/Flagged, inspect option-resolved answers (e.g., `B. Stack`), explanations & examiner comments, report problematic questions to moderation, view Recharts category breakdown, and Print/Save PDF.
- **Formal Examination Portal**: Attempt scheduled exams within permitted windows with strict **unpublished-result isolation** until administrators publish grades.
- **Analytics, Revision & Study Planner**: Score progression & category accuracy charts (Recharts), evidence-based **Topic Mastery**, **SM-2 spaced-repetition flashcards** with option-resolved answers, and a **Study Planner** with `.ics` calendar export.
- **Gamification, Certificates & Community**: 14 automatically evaluated achievements, Personal Learning Goals, Global Leaderboard (ranking points separated from practice XP), **frame-ready printable PDF certificates** with public QR verification (`/verify/[code]`), **Community Quiz Studio**, **Quiz Assistant**, and **Real-Time Multiplayer** (`/user/multiplayer`).
- **Privacy & Security Controls**: Two-Factor Authentication with **scannable authenticator QR code** & one-click recovery code copy, active session revocation, Personal Data JSON Export, and confirmed Account Deletion/Anonymization.

### Administrator Panel
- **Live Administrator Dashboard**: Real-time PostgreSQL KPIs and recent append-only audit log activity.
- **Independent Question Bank**: Full pagination & multi-filtering (search, category, difficulty, status) across 33 categories and 1,023+ questions, **Versioned Question Editor modal** (automatic `QuestionVersion` history), publish/unpublish, **Bulk JSON Import** with dry-run validation, and formula-injection-safe **CSV / XLSX / JSON Exports**.
- **Official Quizzes & Examinations**: Schedule timed examinations combining objective and descriptive questions, monitor participation, and publish results (auto-notifying participants and issuing eligible QR certificates).
- **Manual Grading & Gradebook**: Dedicated queue for descriptive responses with partial marks, examiner feedback, audited grade corrections, and automatic score recalculation.
- **Classrooms & Assignments**: Create classrooms with joining codes, publish announcements, and assign quizzes with due dates and attempt limits.
- **Moderation, Announcements, Audit Logs & System Health**: Resolve question reports, approve/reject community quizzes, broadcast announcements, toggle platform settings (including maintenance mode), inspect redacted audit logs, and monitor PostgreSQL/Redis diagnostics.

---

## System Architecture

```mermaid
flowchart LR
    Browser["Web Browser (Desktop & Mobile · Light / Dark)"]

    subgraph QuizApp["QuizApp Web Application (Next.js 15 · :3000)"]
        Public["Public Website & Certificate Verify"]
        Portals["Dual Auth Portals"]
        UserPanel["Learner Panel"]
        AdminPanel["Administrator Panel"]
        REST["Zod-Validated REST API (/api/*)"]
        Engines["Domain Engines (Scoring, Adaptive, SM-2, Assistant, Audit)"]
        Public --> REST
        Portals --> REST
        UserPanel --> REST
        AdminPanel --> REST
        REST --> Engines
    end

    subgraph Infra["Data & Realtime Services"]
        RT["QuizApp Realtime Server (Socket.IO · :4001)"]
        Prisma["Prisma ORM 6"]
        PG[("PostgreSQL 16")]
        Redis[("Redis 7 Rate Limiter")]
    end

    Browser -->|"HTTP / HTTPS"| QuizApp
    Browser -.->|"WebSocket (Cookie Auth)"| RT
    Engines --> Prisma
    RT --> Prisma
    Prisma --> PG
    Engines --> Redis
```

Read the full architectural walkthrough and sequence/state diagrams in **[docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)**.

---

## Quick Start

### Prerequisites
- **Node.js** `v20+` (`node -v`)
- **npm** `v10+` (`npm -v`)
- **Docker Desktop** (for PostgreSQL 16 & Redis 7) — *or a local PostgreSQL 16 instance*

---

### Option 1 — Official Auto-Updating Installers (Windows · macOS · Linux)

Download the latest official release directly from **[GitHub Releases](https://github.com/Saubantik/QuizApp/releases/latest)** — no manual git cloning or CLI setup required:

#### Windows — Native Auto-Updating Setup Wizard (`QuizApp-Setup.exe`)
1. Download **[`QuizApp-Setup.exe`](https://github.com/Saubantik/QuizApp/releases/latest/download/QuizApp-Setup.exe)** and double-click it (per-user install, no administrator password needed).
2. The dark-mode Setup Wizard detects missing prerequisites (**Git**, **Node.js v20+ LTS**, **Docker Desktop**) and installs them automatically via `winget`, fetches the latest GitHub Release (preserving `.env` and PostgreSQL data on upgrades), builds the production app, creates **Desktop & Start Menu shortcuts**, and registers cleanly in Windows Installed Apps.

<p align="center">
  <img src="docs/assets/installer-preview.png" alt="QuizApp Auto-Updating Windows Setup Wizard" width="760" />
</p>

#### macOS & Linux — One-Line Auto-Updating Installer
Run in **Terminal** on macOS (Apple Silicon & Intel) or Linux:
```bash
curl -fsSL https://github.com/Saubantik/QuizApp/releases/latest/download/install-quizapp.sh | bash
```
On macOS, this installs missing tools via Homebrew, installs or upgrades `~/QuizApp` (preserving `.env` and database volumes), builds the app, and places a double-clickable **`Start QuizApp.command`** shortcut on your Desktop.

---

### Option 2 — Desktop Control Center (`QuizApp.exe` on Windows · `Start QuizApp.command` on macOS)

After installation (or in a cloned folder), double-click **`QuizApp.exe`** on Windows or **`Start QuizApp.command`** on macOS (or run `npm run launch` on any OS):

<p align="center">
  <img src="docs/assets/launcher-preview.png" alt="QuizApp Desktop Control Center" width="760" />
</p>

- **Built-In GitHub Auto-Updater (`v1.3.0`)**: Automatically checks GitHub Releases on startup (or via **Check Updates** / `npm run launch -- --update`), safely stops running servers, pulls the latest release, rebuilds, and self-updates `QuizApp.exe` while preserving `.env` and PostgreSQL database volumes.
- **Automatic Prerequisite Check & One-Click Installer**: Verifies **Node.js (v20+)**, **Docker Desktop**, **npm dependencies & Prisma ORM**, **`.env` & 1,023-question database seed**, and the **Production Web Bundle**. Installs missing tools automatically (`winget` on Windows, Homebrew on macOS).
- **Live Status, Quick Portals & Visual Controls**: Real-time service indicators (`:3000` with live PostgreSQL ping latency, `:4001`, Docker/DB), one-click **Learner Portal**, **Admin Portal**, and **API Spec** quick-jump buttons, a dark-themed streaming Activity Log (`Save` / `Copy` / `Clear`), single-instance window focus protection, and dark-themed modals for **Create Admin**, **Seed Demo Data**, and status confirmations.
- **Headless CLI Mode**: `QuizApp.exe --start`, `--stop`, `--admin`, `--health`, `--backup`, `--rebuild`, `--ensure-setup`, `--check-update`, `--update` (or cross-platform `npm run launch -- <flag>`).

---

### Option 3 — Manual Cross-Platform CLI (Windows / macOS / Linux)

```bash
# 1. Clone the repository
git clone https://github.com/Saubantik/QuizApp.git
cd QuizApp

# 2. Create local environment file
cp .env.example .env

# 3. Install dependencies
npm install

# 4. Start PostgreSQL 16 & Redis 7
docker compose --profile full up -d postgres redis

# 5. Generate Prisma client, sync schema & seed 1,023 questions
npm run db:generate
npm run db:push
npm run db:seed

# 6. Create your first Administrator account securely
npm run admin:create

# 7. Start the application (and optional multiplayer server)
npm run dev
# In a second terminal (optional, for /user/multiplayer):
npm run realtime:dev
```

---

### Option 4 — Production Docker Image

```bash
docker build -t quizapp:1.3.0 .
```
See **[docs/guides/DEPLOYMENT.md](docs/guides/DEPLOYMENT.md)** for full production reverse-proxy, TLS, and environment configuration.

---

## Portals & Routes Cheat Sheet

| URL | Audience | Description |
|---|---|---|
| `/` | Public | Landing page with real PostgreSQL metrics & architecture overview |
| `/login` | Public | Dual-portal selector (User Portal vs Administrator Portal) |
| `/login/user` | Learners | Dedicated Learner sign-in |
| `/register` | Learners | Public Learner registration (`USER` role strictly enforced) |
| `/login/admin` | Admins | Dedicated Administrator sign-in (audited) |
| `/verify` & `/verify/[code]` | Public | Certificate authenticity & revocation verification |
| `/user/dashboard` | Learners | Learner Panel home (press **`Ctrl+K`** anywhere to quick-jump) |
| `/admin/dashboard` | Admins | Administrator Console home (press **`Ctrl+K`** anywhere to quick-jump) |
| `/api/health` | Ops | Live liveness & PostgreSQL/Redis readiness JSON |
| `/api/openapi` | Developers | Machine-readable OpenAPI 3.1 REST API specification |

---

## Project Structure

```text
QuizApp/
├── QuizApp.exe                 # Native Windows WPF Desktop Control Center v1.3.0 (auto-updater + icon)
├── Start QuizApp.command       # Double-clickable macOS one-click launcher (Homebrew prereq + auto-update)
├── prisma/
│   ├── schema.prisma           # 44 normalized PostgreSQL models & 12 enums
│   ├── seed.ts                 # Idempotent database seeder
│   └── seed-data/              # 33 categories, 14 achievements, 1,023 validated questions
├── server/
│   └── realtime.ts             # Authenticated Socket.IO multiplayer server (:4001)
├── scripts/
│   ├── launcher.mjs            # Cross-platform launcher orchestrator (build-ID sync & setup hooks)
│   ├── QuizAppLauncher.cs      # Native WPF GUI + winget prerequisite installer + CLI wrapper
│   ├── quizapp.ico             # Multi-resolution transparent Windows application icon
│   ├── admin-create.ts         # Secure CLI admin creation (`npm run admin:create`)
│   ├── demo-seed.ts            # University demonstration dataset (`npm run demo:seed`)
│   ├── db-backup.mjs           # PostgreSQL backup (`npm run db:backup`)
│   ├── db-restore.mjs          # Confirmed PostgreSQL restore (`npm run db:restore`)
│   └── health-check.mjs        # Live health verification (`npm run health:check`)
├── src/
│   ├── app/
│   │   ├── icon.png            # Web application favicon & brand mark
│   │   ├── (public)/           # /about, /faq, /contact, /privacy, /terms, /verify
│   │   ├── (auth)/             # /login, /login/user, /login/admin, /register, password recovery
│   │   ├── user/               # 21 protected Learner Panel pages
│   │   ├── admin/              # 16 protected Administrator Console pages
│   │   └── api/                # 51 validated REST API route handlers
│   ├── components/             # Design-system primitives, shells, Command Palette, KaTeX, charts
│   └── lib/
│       ├── auth/               # Argon2id, HTTP-only DB sessions, RBAC guards, Redis rate limiter, TOTP 2FA
│       ├── scoring/            # Exact centi-point server-side scoring engine
│       ├── quiz-engine/        # Fisher-Yates shuffle, adaptive ladder, SM-2, atomic finalization
│       ├── assistant/          # Local DB-backed Quiz Assistant + optional Ollama/OpenAI adapter
│       ├── audit/              # Append-only redacted audit logger
│       ├── export/             # Formula-safe CSV/XLSX & ICS calendar builders
│       └── validation/         # Centralized Zod schemas
├── tests/
│   ├── unit/                   # Vitest unit & security regression tests (23 tests)
│   ├── integration/            # Live full-stack E2E API & security suite (2 suites)
│   └── e2e/                    # Playwright browser E2E specs
├── docs/                       # Architecture, Guides, Academic Report, Viva Prep, CI template
├── docker-compose.yml          # PostgreSQL 16 + optional Redis 7 & Mailpit
├── Dockerfile                  # Multi-stage production container build
└── .env.example                # Documented environment template
```

---

## Environment Variables

Copy `.env.example` to `.env` before running locally (never commit `.env`):

| Variable | Required | Default / Purpose |
|---|---|---|
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (`postgresql://quizapp:...@localhost:5432/quizapp`) |
| `SESSION_SECRET` | **Yes** | Random 64-character hex secret in production |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL (default `http://localhost:3000`) |
| `REDIS_URL` | Optional | `redis://localhost:6379` for distributed rate limiting (falls back to in-memory if unset) |
| `SMTP_HOST`, `SMTP_PORT` | Optional | Mailpit (`localhost:1025`) or production SMTP for password recovery emails |
| `AI_PROVIDER`, `AI_MODEL` | Optional | `ollama` (with `OLLAMA_BASE_URL`) or `openai` (with `AI_API_KEY`); local assistant works offline when blank |
| `ALLOW_DEMO_SEED` | Dev only | Set `true` locally with `DEMO_ADMIN_PASSWORD` and `DEMO_USER_PASSWORD` to run `npm run demo:seed` |

---

## Available Scripts & Commands

| Command | Description |
|---|---|
| `npm run launch` | Open the interactive QuizApp Control Launcher |
| `npm run dev` | Start Next.js development server (`http://localhost:3000`) |
| `npm run build` / `npm run start` | Build and run the optimized production server |
| `npm run realtime:dev` | Start authenticated Socket.IO multiplayer server (`http://localhost:4001`) |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint static analysis |
| `npm run test:unit` | Run Vitest unit & security regression test suites |
| `npm run test:integration` | Run live full-stack E2E integration tests (requires running app + DB) |
| `npm run test:e2e` | Run Playwright browser tests |
| `npm run db:generate` / `npm run db:push` | Generate Prisma Client and sync PostgreSQL schema |
| `npm run db:seed` | Idempotently seed 33 categories, 14 achievements, official quizzes & 1,023 questions |
| `npm run admin:create` | Securely create an Administrator account via CLI |
| `npm run demo:seed` | Seed university demonstration classroom, examination & demo accounts (dev only) |
| `npm run db:backup` / `npm run db:restore` | Create or restore PostgreSQL SQL backups |
| `npm run health:check` | Check `/api/health` and PostgreSQL/Redis readiness |

---

## Testing & Quality Assurance

Run all static and automated verification checks:

```bash
npm run typecheck        # Strict TypeScript (0 errors)
npm run lint             # ESLint (0 warnings/errors)
npm run test:unit        # 4 test files, 23 unit & security regression tests
npm run build            # Full production build across 100+ routes & APIs
```

To verify the live stack end-to-end (after starting QuizApp via `QuizApp.exe`):

```bash
npm run health:check
npm run test:integration
```

See **[docs/guides/TESTING.md](docs/guides/TESTING.md)** for full details and **[docs/ci-workflow.yml](docs/ci-workflow.yml)** for the GitHub Actions CI pipeline template.

---

## Troubleshooting

<details>
<summary><strong>Docker Desktop is not running / database connection refused</strong></summary>

1. Launch **Docker Desktop** and wait until it shows *Engine running* (or double-click `QuizApp.exe`, which starts Docker Desktop automatically).
2. Run `docker compose --profile full up -d postgres redis`.
3. Verify connectivity with `npm run health:check`.
</details>

<details>
<summary><strong>Port 3000 or 4001 is already in use (or stale build chunks)</strong></summary>

Click **`Stop QuizApp`** inside `QuizApp.exe` (or run `QuizApp.exe --stop`). It safely terminates only QuizApp-owned Node processes on ports `3000` and `4001` without affecting unrelated applications. Starting or rebuilding through `QuizApp.exe` also checks `.next/BUILD_ID` and automatically restarts stale instances cleanly.
</details>

<details>
<summary><strong>Cannot sign in to `/login/admin`</strong></summary>

Public registration (`/register`) always creates `USER` accounts. Provision an administrator account first via **`Create Admin`** inside `QuizApp.exe` or `npm run admin:create`.
</details>

<details>
<summary><strong>Re-seeding the Question Bank safely</strong></summary>

`npm run db:seed` is **idempotent** — running it again skips existing question codes and never overwrites user-generated data or attempts.
</details>

---

## Documentation Hub

Browse the organized index in **[docs/README.md](docs/README.md)** or jump straight to a guide:

| Category | Documents |
|---|---|
| **Architecture & Specs** | [System Architecture & Diagrams](docs/architecture/ARCHITECTURE.md) · [Database & ER Diagram](docs/architecture/DATABASE.md) · [REST API Reference](docs/architecture/API.md) · [Security Architecture](docs/architecture/SECURITY.md) |
| **User & Admin Guides** | [User Guide](docs/guides/USER_GUIDE.md) · [Administrator Guide](docs/guides/ADMIN_GUIDE.md) · [University Demo Guide (5-Min Script)](docs/guides/DEMO_GUIDE.md) |
| **Operations & QA** | [Deployment Guide](docs/guides/DEPLOYMENT.md) · [Testing Guide](docs/guides/TESTING.md) · [Backup & Recovery](docs/guides/BACKUP_RECOVERY.md) · [Known Limitations](docs/guides/KNOWN_LIMITATIONS.md) · [CI Workflow Template](docs/ci-workflow.yml) |
| **Academic Deliverables** | [Final-Year Project Report](docs/academic/FINAL_YEAR_REPORT.md) · [Project Synopsis](docs/academic/SYNOPSIS.md) · [Viva Preparation Guide](docs/academic/VIVA_PREPARATION.md) |
| **Project Tracking** | [Feature Acceptance Matrix](FEATURE_MATRIX.md) · [Implementation Checklist](TASKS.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) |

---

## Project Team

QuizApp was designed and developed as a university final-year engineering project by:

- **Saubantik Das**
- **Avidan Gilbert**
- **Ayush Passi**
- **Pallab Sarkar**

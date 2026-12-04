# QuizApp — Learn. Challenge. Improve.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![CI](https://img.shields.io/badge/Tests-Vitest%20%2B%20Playwright-6E9F18)](docs/guides/TESTING.md)

**QuizApp** (*Learn. Challenge. Improve.*) is a full-stack intelligent quiz, examination, and learning management system engineered as a secure modular monolith with **Next.js (App Router)**, **React 19**, **Strict TypeScript**, **Tailwind CSS**, **PostgreSQL 16**, **Prisma ORM 6**, **Redis 7**, and **Socket.IO**.

It completely replaces legacy front-end-only Open Trivia DB / `localStorage` quiz apps with an independent database-backed question bank, server-enforced scoring and timers, formal examinations with manual grading, and strictly separated **Learner** and **Administrator** panels.

---

## Key Features

### Dual-Panel Architecture & Security
- **Strictly Separated Portals**: Dedicated **User Panel** (`/user/*`, login at `/login/user`) and **Administrator Panel** (`/admin/*`, login at `/login/admin`) with a portal selector at `/login`.
- **Hardened Authentication**: Argon2id password hashing (`@node-rs/argon2`), HTTP-only SHA-256 revocable database sessions, Redis distributed rate limiting (with in-memory fallback), password recovery, optional **TOTP Two-Factor Authentication** + hashed recovery codes, and last-admin protection.
- **Append-Only Audit Logging**: All sensitive administrative actions are logged with automatic credential/token redaction.

### Independent PostgreSQL Question Bank (Zero External Trivia APIs)
- **33 Academic Categories** and **1,023 unique, validated seed questions** out of the box (idempotent seeding).
- Supports **Single Choice**, **Multiple Choice**, **True/False**, **Fill in the Blank**, **Short Answer**, **Numerical** (with tolerance), **Matching**, **Ordering**, **Code-Based**, **Mathematical (KaTeX)**, and **Descriptive** questions.
- **Version History**, publication workflow, **Dry-Run Bulk JSON Import**, and formula-injection-safe **CSV / XLSX / JSON Exports**.

### Quizzes, Formal Examinations & Server-Side Scoring
- **Unified Server-Side Scoring Engine**: Exact centi-point integer arithmetic (no floating-point rounding drift), negative marking, partial credit, accepted text aliases, and immutable attempt snapshots.
- **Quiz Modes**: Classic, Practice (immediate feedback), Examination, Speed Challenge, Survival (3 server-enforced lives), Adaptive, Daily Challenge, Review Mistakes, and Flashcards.
- **Formal Examination System**: Scheduled availability windows, server-enforced deadlines, refresh recovery, **Manual Grading & Gradebook** for descriptive answers, audited grade corrections, and strict **unpublished-result isolation** until an administrator publishes results.

### Learning, Analytics, Community & Multiplayer
- **Detailed Results**: Modern **Q&A Review Tab** (filters, explanations, report-question button) and **Stats Tab** (Recharts category breakdown, Print/PDF).
- **Analytics & History**: Persistent score history with CSV export, Recharts score progression & category accuracy charts, and evidence-based **Topic Mastery**.
- **Revision & Study Planner**: SM-2 spaced-repetition flashcards and Study Planner with **`.ics` calendar export**.
- **Gamification & Certificates**: XP, progressive levels, learning streaks, 14 achievements, Personal Learning Goals, Daily Challenge banner, and **frame-ready printable PDF certificates** with public QR verification (`/verify/[code]`).
- **Intelligent Quiz Assistant**: Local-first database-backed assistant with multi-conversation persistence (zero paid AI keys required; optional Ollama / OpenAI-compatible adapter included).
- **Classrooms, Community Quizzes & Real-Time Multiplayer**: Classroom joining codes, assignments, moderated Community Quiz Studio, `Ctrl+K` Command Palette, and an authenticated Socket.IO multiplayer server (`/user/multiplayer`).

---

## Quick Start

### Option 1 — Easiest (Windows One-Click Launcher)
Double-click **`QuizApp.exe`** in the project root to open the unified control console:
- **`[1]`** Start QuizApp (Docker Desktop + PostgreSQL + Redis + Web App + Multiplayer) & open browser
- **`[2]`** Stop QuizApp cleanly (preserves database volumes)
- **`[3]`** Create Administrator account securely
- **`[5]`** Check System Health (`/api/health`)
- **`[6]`** Backup PostgreSQL database
- **`[7]`** Seed University Demo dataset
- **`[8]`** Rebuild Production App

### Option 2 — Cross-Platform CLI (Windows / macOS / Linux)
Prerequisites: **Node.js 20+**, **npm 10+**, and **Docker** (or local PostgreSQL 16).

```bash
# 1. Configure environment variables
cp .env.example .env

# 2. Install dependencies
npm install

# 3. Start PostgreSQL 16 & Redis 7
docker compose --profile full up -d postgres redis

# 4. Generate Prisma client, push schema, and seed 1,023 questions
npm run db:generate
npm run db:push
npm run db:seed

# 5. Create your first Administrator securely
npm run admin:create

# 6. Start the web app (and optionally the multiplayer server)
npm run dev
# Optional: npm run realtime:dev
```

---

## Available npm Scripts

| Command | Description |
|---|---|
| `npm run launch` | Run the unified interactive QuizApp launcher |
| `npm run dev` / `npm run build` / `npm run start` | Development server, production build, production server |
| `npm run realtime:dev` | Start authenticated Socket.IO multiplayer server (`:4001`) |
| `npm run typecheck` / `npm run lint` | Strict TypeScript & ESLint verification |
| `npm run test:unit` | Run Vitest unit & security regression test suites |
| `npm run test:integration` | Run live full-stack E2E integration tests |
| `npm run test:e2e` | Run Playwright browser E2E suite |
| `npm run db:push` / `npm run db:seed` | Sync PostgreSQL schema & idempotently seed question bank |
| `npm run admin:create` | Secure CLI administrator provisioning |
| `npm run demo:seed` | Seed university demonstration data (disabled in production) |
| `npm run db:backup` / `npm run db:restore` | PostgreSQL backup & confirmed restore |
| `npm run health:check` | Verify live `/api/health` and database connectivity |

---

## Documentation

- **Architecture & Technical**: [Architecture & Mermaid Diagrams](docs/architecture/ARCHITECTURE.md) · [Database Design](docs/architecture/DATABASE.md) · [REST API & OpenAPI](docs/architecture/API.md) · [Security Architecture](docs/architecture/SECURITY.md)
- **Guides**: [University Demo Guide](docs/guides/DEMO_GUIDE.md) · [Administrator Guide](docs/guides/ADMIN_GUIDE.md) · [User Guide](docs/guides/USER_GUIDE.md) · [Deployment Guide](docs/guides/DEPLOYMENT.md) · [Testing Guide](docs/guides/TESTING.md) · [Backup & Recovery](docs/guides/BACKUP_RECOVERY.md) · [Known Limitations](docs/guides/KNOWN_LIMITATIONS.md)
- **Academic Project Report**: [Final-Year Project Report](docs/academic/FINAL_YEAR_REPORT.md) · [Synopsis](docs/academic/SYNOPSIS.md) · [Viva Preparation Guide](docs/academic/VIVA_PREPARATION.md)
- **Project Tracking**: [Feature Matrix](FEATURE_MATRIX.md) · [Task Checklist](TASKS.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

---

## Project Team

QuizApp was designed and developed by:

- **Saubantik Das**
- **Avidan Gilbert**
- **Ayush Passi**
- **Pallab Sarkar**

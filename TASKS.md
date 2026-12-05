# TASKS.md — QuizApp Implementation Checklist

Status legend: `[ ]` Not started · `[/]` In progress · `[x]` Implemented · `[v]` Verified

## Phase 1 — Foundation
- [v] Inspect workspace and local environment (Node v20.11.1, npm 10.2.4, Git, Docker Desktop)
- [v] Initialize Git repository (`main`) and publish to GitHub (`https://github.com/Saubantik/QuizApp`)
- [v] Create `AGENTS.md`, `TASKS.md`, `FEATURE_MATRIX.md`, `.env.example`
- [v] Initialize Next.js 15 + Strict TypeScript + Tailwind CSS + Prisma 6 + Zod + Recharts + KaTeX + Socket.IO + Redis + Vitest + Playwright
- [v] Establish design system tokens, Light/Dark/System themes, Command Palette (`Ctrl+K`), and reusable UI primitives
- [v] Sync PostgreSQL 16 schema (`prisma/schema.prisma`) & verify live seeding
- [v] Build public website (`/`, `/about`, `/faq`, `/contact`, `/privacy`, `/terms`, `/verify`, `/verify/[code]`)
- [v] Build separate User Panel (`/user/*`) and Admin Panel (`/admin/*`) shells

## Phase 2 — Authentication & Authorization
- [v] Argon2id password hashing + DB-backed HTTP-only cookie sessions + Redis distributed rate limiting
- [v] Login portal selector (`/login`), User Login (`/login/user`), Admin Login (`/login/admin`), Registration (`/register`)
- [v] Maintenance mode enforcement, password recovery, active session revocation
- [v] Secure CLI & `QuizApp.exe` administrator creation (`npm run admin:create`)
- [v] Server-side RBAC guards (`requireUserPage`, `requireAdminPage`, `requireApiAdmin`) + last-admin protection
- [v] Optional TOTP 2FA setup, verify, disable & hashed recovery codes

## Phase 3 — Question Bank & Administration
- [v] Category management (`/admin/categories`) — 33 academic categories seeded live
- [v] Independent question bank with versioning, inline edit & publication workflow (`/admin/questions`)
- [v] Bulk JSON import (dry-run) & formula-injection-safe CSV/XLSX/JSON export
- [v] Seeded 1,023 unique validated educational questions live in PostgreSQL
- [v] Administrator user management (`/admin/users`) & append-only audit logs (`/admin/audit-logs`)

## Phase 4 & 5 — Core Quiz Engine & Examination System
- [v] Official quiz management (`/admin/quizzes`), Quiz Discovery with Official/Community badges & Bookmarks (`/user/quizzes`)
- [v] Custom Quiz Builder with presets & live pool-count verification (`/user/custom-quiz`)
- [v] Gameplay interface with server-authoritative timers, autosave, refresh recovery, KaTeX math, dark code blocks, keyboard navigation, Practice immediate feedback, Survival 3-lives enforcement & exam focus-loss logging
- [v] Unified centi-point server-side scoring engine (`src/lib/scoring/engine.ts`)
- [v] Detailed Results (Q&A Tab with KaTeX/Code/Filters/Report Question + Stats Tab + Print/PDF)
- [v] Examination creation, scheduling, assignment, auto-finalization, manual grading (`/admin/grading`), audited corrections & controlled result publication

## Phase 6–11 — Analytics, Assistant, Classrooms, Gamification, Learning, Community & Multiplayer
- [v] Persistent score history (CSV export), Recharts analytics, Topic Mastery & Global Leaderboard
- [v] Intelligent local DB-backed Quiz Assistant + persistent multi-chat + optional Ollama/OpenAI adapter
- [v] Classrooms & joining codes, Assignments with direct start + deadline/attempt enforcement
- [v] XP, levels, streaks, all 14 evaluated achievements, Personal Learning Goals & Daily Challenge
- [v] SM-2 spaced repetition flashcards (`/user/revision`) & Study Planner with `.ics` export (`/user/study-planner`)
- [v] Verifiable QR certificates + frame-ready Printable PDF (`/user/certificates/[id]`) + public `/verify/[code]`
- [v] Community Quiz Studio (`/user/create-quiz`) & Admin Moderation approval (`/admin/moderation`)
- [v] Authenticated Socket.IO Real-Time Multiplayer (`server/realtime.ts`, `/user/multiplayer`)
- [v] Notifications, Announcements, Platform Settings, System Health, Personal Data Export & Account Deletion

## Phase 12 — Testing, UI Polish, Unified Launcher, DevOps & Academic Docs
- [v] Unit & security regression tests (`npm run test:unit` — 23/23 passing across 4 suites)
- [v] Live full-stack E2E integration tests (`npm run test:integration` — 2/2 passing against live Postgres, Redis, Web & Realtime)
- [v] Full UI/UX copy & responsive polish + live browser visual QA (`0` console/network errors, human-readable enums & option-resolved answers, custom multi-resolution brand icon)
- [v] TypeScript (`npm run typecheck`), ESLint (`npm run lint`), Production Build (`npm run build`) — all passing (0 errors)
- [v] Native Windows WPF Desktop Control Center (`QuizApp.exe` with custom icon, automatic `winget` prerequisite installer, masked Admin/Demo modals, and `.next/BUILD_ID` stale-server protection) + Docker Compose + Backup/Restore + CI template
- [v] Complete technical & academic documentation (`README.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `SECURITY.md`, `DEMO_GUIDE.md`, `ADMIN_GUIDE.md`, `USER_GUIDE.md`, `DEPLOYMENT.md`, `TESTING.md`, `BACKUP_RECOVERY.md`, `KNOWN_LIMITATIONS.md`, `FINAL_YEAR_REPORT.md`, `SYNOPSIS.md`, `VIVA_PREPARATION.md`)

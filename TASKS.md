# TASKS.md — QuizApp Implementation Checklist

Status legend: `[ ]` Not started · `[/]` In progress · `[x]` Implemented · `[v]` Verified

## Phase 1 — Foundation
- [v] Inspect workspace and local environment (Node v20.11.1, npm 10.2.4, Git, Docker)
- [v] Initialize Git repository (`main`)
- [v] Create `AGENTS.md`, `TASKS.md`, `FEATURE_MATRIX.md`, `.env.example`
- [v] Initialize Next.js 15 (patched 15.5.x) + Strict TypeScript + Tailwind CSS + Prisma 6 + Zod + Recharts + Lucide + Vitest + Playwright
- [v] Establish design system tokens, Light/Dark/System themes, and reusable UI primitives
- [v] Configure PostgreSQL + Prisma schema (`prisma/schema.prisma`) & generate Prisma client
- [v] Build public website (`/`, `/about`, `/faq`, `/contact`, `/privacy`, `/terms`, `/verify`, `/verify/[code]`)
- [v] Build separate User Panel (`/user/*`) and Admin Panel (`/admin/*`) shells

## Phase 2 — Authentication & Authorization
- [v] Argon2id password hashing + DB-backed HTTP-only cookie sessions + rate limiting
- [x] Login portal selector (`/login`), User Login (`/login/user`), Admin Login (`/login/admin`), Registration (`/register`)
- [x] Password recovery (`/forgot-password`, `/reset-password`) + active session management & revocation
- [x] Secure CLI administrator creation (`npm run admin:create`)
- [x] Server-side RBAC guards (`requireUserPage`, `requireAdminPage`, `requireApiAdmin`) + last-admin protection
- [v] Optional TOTP 2FA setup, verification & hashed recovery codes

## Phase 3 — Question Bank & Administration
- [x] Category management (`/admin/categories`, `/api/admin/categories`) — 33 academic categories
- [x] Independent question bank with versioning & publication workflow (`/admin/questions`, `/api/admin/questions`)
- [v] Bulk import/export (CSV, JSON, XLSX) with formula-injection protection
- [v] Seeded question bank (1,000+ unique validated educational questions, idempotent seed)
- [x] Administrator user management (`/admin/users`, `/api/admin/users`)
- [x] Append-only administrative audit logs (`/admin/audit-logs`, `/api/admin/audit-logs`)

## Phase 4 — Core Quiz Engine
- [x] Official quiz management (`/admin/quizzes`, `/api/admin/quizzes`)
- [x] Quiz discovery (`/user/quizzes`) & Custom Quiz Builder with presets & pool count verification (`/user/custom-quiz`)
- [x] Quiz gameplay interface with server-authoritative timers, autosave, refresh recovery, flagging (`/user/play/[attemptId]`)
- [v] Unified server-side scoring engine (`src/lib/scoring/engine.ts`)
- [x] Detailed Results page with Q&A Tab, Stats Tab, filters, Print/PDF (`/user/results/[attemptId]`)

## Phase 5 — Examination System
- [x] Examination creation, scheduling, assignment (`/admin/examinations`)
- [x] User Examination Portal (`/user/examinations`)
- [x] Server-enforced deadlines, automatic expiration reconciliation, attempt limits
- [x] Manual grading & gradebook for descriptive answers (`/admin/grading`)
- [x] Result publication controls & strict unpublished-result isolation

## Phase 6 — History, Analytics, Leaderboard & Assistant
- [x] Persistent score history with filters & CSV export (`/user/history`)
- [x] Personal performance analytics dashboard with Recharts (`/user/analytics`)
- [x] Administrator dashboard & platform analytics (`/admin/dashboard`, `/admin/analytics`, `/admin/reports`)
- [x] Global competitive leaderboard (`/user/leaderboard`)
- [v] Intelligent local Quiz Assistant with persistent multi-conversation history (`/user/assistant`)

## Phase 7–11 — Classrooms, Gamification, Learning, Certificates & Ops
- [x] Classrooms & joining codes (`/admin/classrooms`, `/user/classrooms`)
- [x] Assignments & deadlines (`/admin/assignments`, `/user/assignments`)
- [v] XP, levels, streaks, achievements (`/user/achievements`)
- [v] Topic mastery, adaptive difficulty, SM-2 spaced repetition flashcards (`/user/revision`), Study Planner with `.ics` export (`/user/study-planner`)
- [x] Verifiable QR certificates (`/user/certificates`, `/verify/[code]`)
- [x] Notifications (`/user/notifications`), Moderation, Announcements, Settings, System Health

## Phase 12 — Testing, DevOps, Launchers & Academic Docs
- [v] Unit & security tests (`npm run test:unit` — 18/18 passing)
- [v] TypeScript (`npm run typecheck`), ESLint (`npm run lint`), Production Build (`npm run build`) — all passed
- [x] Playwright E2E test suite (`tests/e2e/workflows.spec.ts`) — ready to run once Docker PostgreSQL is started
- [x] GitHub Actions CI, Docker & Docker Compose, Backup/Restore scripts, Windows one-click launchers
- [x] Technical & Academic documentation (`README.md`, `ARCHITECTURE.md`, `DEMO_GUIDE.md`, `FINAL_YEAR_REPORT.md`, `VIVA_PREPARATION.md`)

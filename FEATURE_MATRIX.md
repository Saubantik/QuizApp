# FEATURE_MATRIX.md — QuizApp Feature Acceptance Matrix

Statuses: `Not started` | `In progress` | `Implemented` | `Verified` | `Blocked` | `Optional` | `Disabled`

| Priority | Module | Feature | Status | Notes |
|---|---|---|---|---|
| P0 | Foundation | Next.js 15 App Router + Strict TS + Tailwind + Design System | Verified | `typecheck`, `lint`, and `next build` passed (0 errors) |
| P0 | Foundation | PostgreSQL + Prisma 6 ORM Schema (40+ models) | Verified | `prisma generate` passed; run `docker compose up -d postgres && npm run db:push && npm run db:seed` locally |
| P0 | Foundation | Public Landing, About, FAQ, Contact, Privacy, Terms, Certificate Verify | Verified | Compiled & prerendered; real DB metrics when Postgres is running |
| P0 | Auth | Separate User Login (`/login/user`), Admin Login (`/login/admin`), Portal Selector (`/login`) | Implemented | Server-enforced portal-role policy |
| P0 | Auth | User Registration (`/register`, `USER` role enforced) + Argon2id | Verified | Argon2id unit-tested in `tests/unit/security.test.ts` |
| P0 | Auth | Secure Admin CLI (`npm run admin:create`) | Implemented | Interactive/env CLI with AuditLog entry |
| P0 | Auth | HTTP-only DB Sessions, Revocation, Rate Limiting, Password Recovery | Verified | Rate limiter & log redaction unit-tested |
| P0 | Auth | Server-side RBAC (`requireUserPage`, `requireAdminPage`, `requireApiAdmin`) & Last-Admin Protection | Implemented | Enforced across layouts & API routes |
| P0 | Admin | Admin Dashboard (real metrics & audit table) | Implemented | `/admin/dashboard` |
| P0 | Admin | User Management (search, suspend/activate, revoke sessions) | Implemented | `/admin/users` + `/api/admin/users` |
| P0 | Admin | Category Management (33 initial academic categories) | Implemented | `/admin/categories` + `prisma/seed-data/categories.ts` |
| P0 | Admin | Independent Question Bank + Versioning + Workflow | Verified | 1,019+ unique validated seed questions verified in unit test |
| P0 | Admin | Bulk Question Import/Export (CSV, JSON, XLSX) | Verified | Formula-injection sanitization unit-tested |
| P0 | Admin | Official Quiz Management | Implemented | `/admin/quizzes` |
| P0 | Admin | Administrative Audit Logs | Implemented | `/admin/audit-logs` + `src/lib/audit/logger.ts` |
| P0 | Quiz Engine | Quiz Discovery & Custom Quiz Builder with Presets & Pool Count | Implemented | `/user/quizzes`, `/user/custom-quiz`, `/api/quizzes/pool-count` |
| P0 | Quiz Engine | Quiz Modes (Classic, Practice, Exam, Speed, Survival, Adaptive, Review Mistakes, Flashcard) | Implemented | Server-enforced rules |
| P0 | Quiz Engine | Gameplay UI (server-synced countdown, autosave, flagging, refresh recovery) | Implemented | `/user/play/[attemptId]` |
| P0 | Quiz Engine | Unified Server-Side Scoring Engine (centi-point exact math) | Verified | 6 unit tests passing in `tests/unit/scoring.test.ts` |
| P0 | Quiz Engine | Detailed Results (Q&A Tab + Stats Tab + Filters + Print/PDF) | Implemented | `/user/results/[attemptId]` |
| P0 | Exams | Examination Creation, Scheduling, Assignment & Result Publication | Implemented | `/admin/examinations`, `/api/admin/examinations/[id]/publish` |
| P0 | Exams | User Exam Portal, Auto-Finalization & Unpublished Result Isolation | Implemented | `/user/examinations`, `src/lib/quiz-engine/finalize.ts` |
| P0 | Exams | Manual Grading & Gradebook + Audited Corrections | Implemented | `/admin/grading`, `/api/admin/grading` |
| P0 | Analytics | Persistent Score History & CSV Export | Implemented | `/user/history`, `/api/user/history` |
| P0 | Analytics | Personal Performance Analytics (Recharts) & Topic Mastery | Implemented | `/user/analytics`, `/api/user/analytics` |
| P0 | Analytics | Global Competitive Leaderboard (separated from practice XP) | Verified | Reward separation unit-tested; `/user/leaderboard` |
| P0 | Assistant | Intelligent Local Quiz Assistant + Persistent Multi-Chat | Verified | Intent detection unit-tested; `/user/assistant`, `/api/chat` |
| P1 | Classrooms | Classrooms, Joining Codes, Announcements | Implemented | `/admin/classrooms`, `/user/classrooms` |
| P1 | Assignments | Assignments, Deadlines, Submissions | Implemented | `/admin/assignments`, `/user/assignments` |
| P1 | Gamification | XP, Levels, Streaks, 14 Achievements | Verified | Level progression unit-tested; `/user/achievements` |
| P1 | Learning | Adaptive Difficulty, Topic Mastery, SM-2 Spaced Repetition, Study Planner (.ics) | Verified | Adaptive/SM-2/Mastery unit-tested; `/user/revision`, `/user/study-planner` |
| P1 | Certificates | Verifiable Certificates with QR Code & Public `/verify/[code]` | Implemented | `/user/certificates`, `/verify/[code]` |
| P1 | Notifications | Persistent In-App Notification Center | Implemented | `/user/notifications` |
| P1 | Admin Ops | Moderation, Announcements, Platform Settings, System Health | Implemented | `/admin/moderation`, `/admin/announcements`, `/admin/settings`, `/admin/system` |
| P1 | Security | TOTP Two-Factor Authentication & Hashed Recovery Codes | Verified | TOTP & recovery code hashing unit-tested |
| P1 | DevOps | Docker, Docker Compose, Backup/Restore, GitHub Actions CI, Windows Launchers | Implemented | `Dockerfile`, `docker-compose.yml`, `setup.bat`, `start-app.bat`, `stop-app.bat`, `start-app-silent.vbs` |
| P2 | Extensions | Optional External AI Provider / Ollama | Disabled | Local assistant works offline without API keys |
| P2 | Extensions | Real-Time WebSocket Multiplayer Service | Optional | Kept modular outside P0 offline core |
| P0 | Docs | README, Architecture (Mermaid), Demo Guide, Final-Year Report, Viva Guide | Implemented | Complete documentation in `docs/` |

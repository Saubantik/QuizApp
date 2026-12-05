# FEATURE_MATRIX.md — QuizApp Feature Acceptance Matrix

Statuses: `Not started` | `In progress` | `Implemented` | `Verified` | `Blocked` | `Optional` | `Disabled`

| Priority | Module | Feature | Status | Notes |
|---|---|---|---|---|
| P0 | Foundation | Next.js 15 App Router + Strict TS + Tailwind + Light/Dark/System Theme + Command Palette (`Ctrl+K`) + Custom Brand Icon | Verified | `typecheck`, `lint`, `next build` (100+ routes), and live browser visual QA (0 console/network errors) passed |
| P0 | Foundation | PostgreSQL 16 + Prisma 6 Schema (40+ models) & Live Seeding | Verified | Pushed & seeded live (33 categories, 14 achievements, 1,023 published questions) |
| P0 | Foundation | Public Website (`/`, `/about`, `/faq`, `/contact`, `/privacy`, `/terms`, `/verify/[code]`) | Verified | Real PostgreSQL metrics, team credits, QR certificate verification |
| P0 | Auth | Separate User Login (`/login/user`), Admin Login (`/login/admin`), Portal Selector (`/login`) | Verified | Server-enforced portal-role policy + maintenance mode guard |
| P0 | Auth | User Registration (`/register`, `USER` role enforced) + Argon2id | Verified | Role injection blocked in live E2E + unit tests |
| P0 | Auth | Secure Admin CLI (`npm run admin:create` & `QuizApp.exe` Create Admin dialog) | Verified | Interactive/env CLI & masked WPF dialog with AuditLog entry |
| P0 | Auth | HTTP-only DB Sessions, Revocation, Redis Distributed Rate Limiting, Password Recovery | Verified | Redis `INCR`/`PEXPIRE` with automatic in-memory fallback |
| P0 | Auth | Server-side RBAC (`requireUserPage`, `requireAdminPage`, `requireApiAdmin`) & Last-Admin Protection | Verified | HTTP 403 enforced on `/api/admin/*` in live E2E test |
| P0 | Admin | Admin Dashboard, User Management, Category Management | Verified | Real DB metrics, suspend/reactivate, session revocation, audit logged |
| P0 | Admin | Independent Question Bank + Pagination/Filters + Versioned Edit Modal + Bulk JSON Import (Dry-Run) + CSV/XLSX/JSON Export | Verified | Zero external trivia APIs; formula-injection protection unit-tested |
| P0 | Admin | Official Quiz Management & Append-Only Audit Logs | Verified | Redacts passwords/secrets automatically |
| P0 | Quiz Engine | Quiz Discovery (Official + Approved Community, Bookmarks) & Custom Quiz Builder (Presets & Live Pool Count) | Verified | Pool count >= 1,000 verified live |
| P0 | Quiz Engine | Quiz Modes (Classic, Practice Immediate Feedback, Exam, Speed, Survival 3 Lives, Adaptive, Daily Challenge, Review Mistakes, Flashcard) | Verified | Server-enforced rules |
| P0 | Quiz Engine | Gameplay UI (server-synced timer, autosave, flagging, keyboard navigation, KaTeX math, dark code blocks, exam focus-loss logging) | Verified | Active attempt answer hiding verified live |
| P0 | Quiz Engine | Unified Server-Side Scoring Engine (exact centi-point integer arithmetic) | Verified | Unit-tested across all question types + double-submit idempotency verified live |
| P0 | Quiz Engine | Detailed Results (Q&A Tab with KaTeX/Code/Filters/Report Question + Stats Tab + Print/PDF) | Verified | Respects unpublished exam isolation |
| P0 | Exams | Examination Creation, Scheduling, Assignment, Auto-Finalization, Manual Grading, Gradebook Corrections & Result Publication | Verified | Auto-issues certificates & `EXAM_EXCELLENCE` badge on publish |
| P0 | Analytics | Persistent Score History (CSV export), Recharts Analytics, Topic Mastery & Global Leaderboard | Verified | Ranked points separated from practice XP |
| P0 | Assistant | Local DB-Backed Quiz Assistant + Multi-Chat Persistence + Optional Ollama/OpenAI Adapter | Verified | Tested live against real completed attempts |
| P1 | Classrooms | Classrooms, Joining Codes, Announcements, Assignments (direct launch & deadline/attempt enforcement) | Verified | Auto-creates & grades `AssignmentSubmission` |
| P1 | Gamification | XP, Progressive Levels, Streaks, 14 Evaluated Achievements, Personal Learning Goals, Daily Challenge | Verified | Daily Challenge tested live; duplicate daily claims prevented |
| P1 | Learning | Adaptive Difficulty, Topic Mastery, SM-2 Spaced Repetition Flashcards, Study Planner (`.ics` export) | Verified | Unit-tested SM-2, adaptive ladder, mastery thresholds, ICS export |
| P1 | Certificates | Verifiable Certificates + QR Code + Frame-Ready Printable PDF (`/user/certificates/[id]`) + Public `/verify/[code]` | Verified | Revocation supported |
| P1 | Security | TOTP Two-Factor Authentication (Setup, Verify, Disable) & Hashed Recovery Codes | Verified | Unit-tested TOTP & recovery code hashing |
| P1 | Privacy | Personal Data Export (`/api/user/export`) & Account Deletion/Anonymization | Verified | Account deletion verified live in E2E cleanup |
| P1 | Community | Community Quiz Studio (`/user/create-quiz`) & Admin Moderation Approval (`/admin/moderation`) | Verified | Unmoderated community quizzes verified hidden from `/api/quizzes` |
| P1 | Multiplayer | Authenticated Socket.IO Real-Time Multiplayer (`server/realtime.ts`, `/user/multiplayer`) | Verified | Live health check on `:4001/health` verified |
| P1 | DevOps | Native WPF Desktop Control Center (`QuizApp.exe` — Auto-Prerequisite Installer, Custom Icon, Build-ID Sync), Docker Compose, Backup/Restore, CI Template | Verified | Visual WPF QA, live startup, 604 KB SQL backup, live E2E (`2/2`), and clean shutdown (`LEFTOVER_PORTS=0`) verified |
| P2 | Extensions | Optional External AI / Ollama Provider | Optional | Configurable via `.env`; local assistant runs offline by default |
| P0 | Docs | README, Architecture, Database, API, Security, Guides, Final-Year Report, Synopsis, Viva Guide | Verified | Published on GitHub (`https://github.com/Saubantik/QuizApp`) |

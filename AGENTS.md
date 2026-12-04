# AGENTS.md — QuizApp Development Guidelines

## Project Overview
**QuizApp** (*Learn. Challenge. Improve.*) is a full-stack intelligent quiz, examination, and learning management system built with Next.js (App Router), React, TypeScript (strict), Tailwind CSS, PostgreSQL, and Prisma ORM.

It completely replaces the legacy front-end-only Open Trivia DB / localStorage app with a secure, database-backed modular monolith featuring two strictly separated environments:
1. **User Panel** (`/user/*`, login at `/login/user`)
2. **Administrator Panel** (`/admin/*`, login at `/login/admin`)

## Architecture & Module Boundaries
- **Modular Monolith**: All core web and REST API logic lives in `src/app/` and `src/lib/`.
- **Server-Only Security**: Password hashing (`@node-rs/argon2`), DB-backed session management, RBAC guards, scoring engine, exam enforcement, and audit logging live strictly in server-only modules under `src/lib/`.
- **Explicit DTOs**: Never return raw Prisma `User` objects, password hashes, session tokens, or unpublished correct answers to clients.
- **No External Trivia APIs**: All questions are stored and managed in PostgreSQL.
- **No Fake Data**: Dashboard metrics, charts, leaderboards, and landing page statistics must derive from real database records (with clean empty states when no records exist).

## Coding Standards
- **Strict TypeScript**: No `any`, no `@ts-ignore`, no unsafe type assertions.
- **Validation**: All API inputs validated with centralized Zod schemas in `src/lib/validation/`.
- **Exact Numeric Scoring**: Use integer basis points or Prisma `Decimal` / fixed-scale arithmetic in `src/lib/scoring/` to avoid floating-point rounding drift.
- **Idempotency & Transactions**: Quiz/exam submissions, XP awards, and certificate issuance must execute inside Prisma transactions with unique constraints/idempotency checks.
- **Audit Logging**: All sensitive admin actions (login, role changes, user suspension, question/quiz/exam publication, manual grading corrections, settings updates) are logged to `AuditLog` with sensitive fields redacted.

## Security Rules
- Public registration (`/api/auth/register`) ALWAYS assigns `role = USER`.
- Admin creation is restricted to `npm run admin:create` or an authenticated `ADMIN`.
- Never allow deleting or demoting the last active `ADMIN`.
- Every `/admin/*` page and `/api/admin/*` endpoint enforces server-side `requireAdmin()`.
- Every `/user/*` page and `/api/user/*` endpoint enforces server-side `requireUser()` / resource ownership checks.
- Never leak correct answers or unpublished examination results via APIs, SSR props, chatbot, history, or analytics.

## Verification Checklist (After Every Phase)
1. `npm run typecheck`
2. `npm run lint`
3. `npm run test:unit`
4. `npm run build`
5. Update `TASKS.md` and `FEATURE_MATRIX.md` with honest statuses (`Not started`, `In progress`, `Implemented`, `Verified`, `Blocked`, `Optional`, `Disabled`).

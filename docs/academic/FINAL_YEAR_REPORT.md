# Final-Year Project Report — QuizApp

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

**Project Title**: QuizApp — Full-Stack Intelligent Quiz, Examination and Learning Management System  
**Tagline**: Learn. Challenge. Improve.  
**Team Members**:
- Saubantik Das *(Roll No.: [Configurable])*
- Avidan Gilbert *(Roll No.: [Configurable])*
- Ayush Passi *(Roll No.: [Configurable])*
- Pallab Sarkar *(Roll No.: [Configurable])*

**Institution / Department / Supervisor**: *[Configurable per university submission template]*

---

## 1. Abstract
QuizApp is a full-stack educational assessment and learning management platform developed to overcome the architectural, security, and persistence limitations of client-only quiz applications. Built using Next.js (App Router), React, TypeScript, Tailwind CSS, PostgreSQL, and Prisma ORM, QuizApp eliminates external trivia API dependencies through an administrator-managed independent question bank of 33 academic categories and over 1,000 verified questions. It enforces strict dual-panel separation between Learners (`/user/*`) and Administrators (`/admin/*`), implements Argon2id authentication with revocable HTTP-only database sessions and optional TOTP two-factor authentication, provides server-authoritative timers and centi-point scoring, supports formal examinations with manual descriptive grading and controlled result publication, and delivers real-time analytics, SM-2 spaced repetition, verifiable QR certificates, and a local database-backed Quiz Assistant.

## 2. Problem Statement & Existing System Limitations
Legacy client-side React quiz applications typically suffer from:
1. Reliance on third-party trivia APIs (e.g., Open Trivia DB) with unpredictable availability and non-academic content.
2. Storage of user accounts and score history in browser `localStorage`, causing data loss across devices and allowing trivial score tampering.
3. Simulated username-only authentication with no password hashing or role-based access control.
4. Absence of formal examination scheduling, manual descriptive grading, classroom management, or audit trails.

## 3. Proposed System & Objectives
QuizApp addresses every limitation through:
- **Normalized PostgreSQL Schema** (40+ relational models with foreign keys, unique constraints, and indexes).
- **Dual-Panel RBAC Architecture** with dedicated login portals (`/login/user` and `/login/admin`).
- **Immutable Attempt Snapshots** preserving historical results across question edits.
- **Deterministic Server-Side Scoring Engine** (`src/lib/scoring/engine.ts`) with negative marking, partial credit, numerical tolerances, and manual grading workflows.
- **Explainable Adaptive Learning & Spaced Repetition** (`src/lib/quiz-engine/selection.ts`).

## 4. Technology Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS, Recharts, Lucide React, Sonner.
- **Backend**: Node.js 20, Next.js Route Handlers (REST API), Zod validation, Argon2id (`@node-rs/argon2`), `otpauth`, `qrcode`, `xlsx`.
- **Database**: PostgreSQL 16, Prisma ORM 6.
- **Testing & DevOps**: Vitest, Playwright, ESLint, Prettier, Docker, Docker Compose, GitHub Actions CI.

## 5. Module Descriptions
1. **Authentication & Security Module** (`src/lib/auth/*`, `src/app/api/auth/*`): Registration, portal-aware login, Argon2id hashing, DB sessions, rate limiting, password recovery, TOTP 2FA.
2. **Independent Question Bank** (`src/app/admin/questions`, `prisma/seed-data/*`): 33 categories, 1,000+ validated questions, version history, CSV/XLSX/JSON exports.
3. **Quiz & Examination Engine** (`src/lib/scoring/engine.ts`, `src/lib/quiz-engine/finalize.ts`): Custom quiz builder, multiple modes, server-synced timers, autosave, manual grading, controlled publication.
4. **Analytics, Gamification & Assistant** (`src/app/user/analytics`, `src/lib/assistant/engine.ts`): Recharts progression/category charts, XP/levels/streaks/achievements, local DB-backed Quiz Assistant.
5. **Classrooms, Assignments, Revision & Certificates**: Join codes, deadlines, SM-2 flashcards, ICS study planner, public QR verification (`/verify/[code]`).

## 6. Known Limitations & Future Scope
- **Known Limitations**: Rate limiting defaults to an in-memory store on single-node deployments (Redis recommended for horizontal scaling); code-based questions do not execute arbitrary untrusted code on the server; real-time WebSocket multiplayer and optional external LLM integration are kept modular/optional outside the core P0 offline footprint.
- **Future Scope**: Dedicated Socket.IO multiplayer server, Redis distributed cache/rate-limiter, sandboxed code execution runner, and multi-language UI localization.

## 7. Official Technical References
- Next.js Documentation: https://nextjs.org/docs
- React Documentation: https://react.dev
- Prisma ORM Documentation: https://www.prisma.io/docs
- PostgreSQL 16 Documentation: https://www.postgresql.org/docs/16/
- OWASP Password Storage Cheat Sheet (Argon2id): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

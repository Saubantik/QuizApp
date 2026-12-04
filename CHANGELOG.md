# Changelog

## [1.0.0] — Initial Full-Stack Release
- Built complete Next.js 15 + TypeScript + Tailwind CSS + PostgreSQL + Prisma 6 modular monolith.
- Implemented Dual-Panel architecture with dedicated User (`/user/*`) and Administrator (`/admin/*`) portals and server-enforced RBAC.
- Built Argon2id authentication, revocable HTTP-only DB sessions, password recovery, rate limiting, and optional TOTP 2FA.
- Seeded independent question bank (33 categories, 1,024 unique validated questions) with zero external trivia APIs.
- Built Custom Quiz Builder, official quizzes, server-authoritative timers, Practice immediate feedback, Survival lives enforcement, formal Examinations, Manual Grading, and controlled result publication.
- Built Score History, Recharts Analytics, Global Leaderboard, Local Quiz Assistant, Classrooms, Assignments, SM-2 Flashcards, Study Planner (`.ics`), Verifiable QR Certificates, Command Palette (`Ctrl+K`), Onboarding Checklist, Personal Data Export, and Account Deletion.
- Added automated Vitest unit & security tests, Playwright E2E specs, GitHub Actions CI, Docker/Docker Compose, backup/restore scripts, Windows launchers, and complete technical & academic documentation.

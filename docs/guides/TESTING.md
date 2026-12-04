# QuizApp Testing Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Automated Test Suites

1. **TypeScript Strict Verification**:
   ```bash
   npm run typecheck
   ```
2. **ESLint Static Analysis**:
   ```bash
   npm run lint
   ```
3. **Unit & Security Regression Tests (Vitest — 4 files, 23 tests)**:
   ```bash
   npm run test:unit
   ```
   Covers:
   - `tests/unit/scoring.test.ts` (6 tests): Exact centi-point scoring, negative/partial marking, numerical tolerance, text alias normalization, descriptive deferral, practice vs ranked reward isolation.
   - `tests/unit/quiz-engine.test.ts` (9 tests): Unbiased Fisher-Yates shuffle, adaptive difficulty ladder, topic mastery thresholds, SM-2 spaced repetition, Quiz Assistant intent detection, spreadsheet formula injection neutralization, XP level curve, human-readable `formatLabel` / `formatAnswerValue` formatters, and 1,000+ unique seed question validation.
   - `tests/unit/security.test.ts` (4 tests): Argon2id hashing/verification, rate limiting, TOTP 2FA validation, recovery code hashing, sensitive field redaction.
   - `tests/unit/security-regression.test.ts` (4 tests): Validation schema enforcement, password strength rules, role-assignment safety, and export/ICS integrity.
4. **Live Full-Stack Integration & Security Suite (Vitest — 2 live E2E tests)**:
   ```bash
   npm run test:integration
   ```
   Verifies live `/api/health`, PostgreSQL, Redis, OpenAPI 3.1 spec, Socket.IO realtime server (`:4001/health`), registration role-injection protection, cross-panel RBAC (`403` on `/api/admin/*`), quiz lifecycle & double-submit idempotency, Daily Challenge, community moderation isolation, goals, bookmarks, Quiz Assistant, Personal Data Export redaction, and account deletion.
   Requires QuizApp to be running (`QuizApp.exe --start` or `npm run dev` + `npm run realtime:dev`).
5. **Browser End-to-End Tests (Playwright)**:
   ```bash
   npm run test:e2e
   ```
   Requires the application server and PostgreSQL database to be running locally.

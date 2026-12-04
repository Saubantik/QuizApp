# QuizApp Testing Guide (TESTING.md)

## Automated Test Suites

1. **TypeScript Strict Verification**:
   ```bash
   npm run typecheck
   ```
2. **ESLint Static Analysis**:
   ```bash
   npm run lint
   ```
3. **Unit & Security Regression Tests (Vitest)**:
   ```bash
   npm run test:unit
   ```
   Covers:
   - `tests/unit/scoring.test.ts`: Exact centi-point scoring, negative/partial marking, numerical tolerance, text alias normalization, descriptive deferral, practice vs ranked reward isolation.
   - `tests/unit/quiz-engine.test.ts`: Unbiased Fisher-Yates shuffle, adaptive difficulty ladder, topic mastery thresholds, SM-2 spaced repetition, Quiz Assistant intent detection, spreadsheet formula injection neutralization, XP level curve, and 1,000+ unique seed question validation.
   - `tests/unit/security.test.ts`: Argon2id hashing/verification, rate limiting, TOTP 2FA validation, recovery code hashing, sensitive field redaction.
   - `tests/unit/security-regression.test.ts`: Validation schema enforcement, password strength rules, role-assignment safety, and export/ICS integrity.
4. **End-to-End Tests (Playwright)**:
   ```bash
   npm run test:e2e
   ```
   Requires the application server and PostgreSQL database to be running locally.

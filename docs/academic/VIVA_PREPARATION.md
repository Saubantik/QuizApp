# QuizApp — Viva Preparation Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## 1. High-Level Explanation (30-Second Pitch)
QuizApp is a full-stack intelligent quiz, examination, and learning management system built with Next.js App Router, TypeScript, PostgreSQL, and Prisma ORM. It separates Learners (`/user/*`) and Administrators (`/admin/*`) with server-enforced Role-Based Access Control, replaces external trivia APIs with an independent 1,000+ question PostgreSQL bank, enforces all timers and scoring on the backend, and includes formal examinations with manual grading, analytics, spaced-repetition flashcards, QR-verifiable certificates, and a local database-backed Quiz Assistant.

## 2. Common Examiner Questions & Code-Backed Answers

**Q1. Why did you choose Argon2id over bcrypt or SHA-256?**  
*Answer*: Plain SHA-256 is fast and vulnerable to GPU brute-forcing. Argon2id (`src/lib/auth/password.ts` using `@node-rs/argon2`) is memory-hard (19 MiB memory cost), salted, and OWASP-recommended to resist both GPU cracking and side-channel attacks.

**Q2. How do you prevent a regular student from accessing the Admin Panel?**  
*Answer*: Defense in depth:
1. Public registration (`src/app/api/auth/register/route.ts`) hardcodes `role: Role.USER`.
2. `/api/auth/login` verifies `user.role` against the portal and rejects non-admins on `/login/admin`.
3. Every admin page layout (`src/app/admin/layout.tsx`) calls `requireAdminPage()` on the server, and every `/api/admin/*` route calls `requireApiAdmin()` (`src/lib/auth/session.ts`).

**Q3. What happens if an administrator edits a question after a student already took a quiz?**  
*Answer*: When an attempt starts (`src/app/api/attempts/start/route.ts`), QuizApp stores an immutable copy of the question text, options, version, and correct answer inside `AttemptQuestion.questionSnapshotJson`, and also creates `QuestionVersion` records on every edit. Historical results are never corrupted.

**Q4. How do you prevent floating-point rounding errors in negative or partial marking?**  
*Answer*: In `src/lib/scoring/engine.ts`, all marks are converted to integer centi-points (`toCentiPoints(marks) = Math.round(marks * 100)`), summed as exact integers, and converted back only at the end.

**Q5. How do you prevent a student from extending a quiz timer by refreshing the browser or changing their PC clock?**  
*Answer*: `Attempt.expiresAt` is computed on the server using UTC server time when the attempt starts. On refresh (`GET /api/attempts/[id]`), the server computes `remainingSeconds = expiresAt - Date.now()` and automatically finalizes expired attempts via `finalizeAttemptServerSide()`.

**Q6. How do you ensure unpublished examination answers and grades cannot leak?**  
*Answer*: During an active attempt, `GET /api/attempts/[id]` omits `correctAnswer`, `explanation`, and `isCorrect`. After submission of an examination, until an administrator calls `POST /api/admin/examinations/[id]/publish` (setting `publishedAt`), `GET /api/attempts/[id]`, `/api/user/history`, `/api/user/analytics`, and the Quiz Assistant (`src/lib/assistant/engine.ts`) all exclude unpublished examination records.

**Q7. How do you prevent duplicate submissions from awarding XP twice?**  
*Answer*: `finalizeAttemptServerSide()` (`src/lib/quiz-engine/finalize.ts`) executes inside `prisma.$transaction()` and immediately checks `if (attempt.status !== AttemptStatus.IN_PROGRESS) return attempt;`. Duplicate clicks or concurrent requests cannot re-award XP or ranking points.

**Q8. How does the Quiz Assistant work without a paid OpenAI/Gemini API key?**  
*Answer*: `src/lib/assistant/engine.ts` uses deterministic intent detection (`detectIntent()`) paired with authorized Prisma queries scoped to `userId` to return real latest/best/average scores, weak topics from `TopicMastery`, upcoming examinations, assignments, and leaderboard rank.

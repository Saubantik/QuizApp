# QuizApp Administrator Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## 1. Provisioning & Signing In
Public registration (`/register`) can never create administrator accounts. Provision an administrator securely via:
- **`QuizApp.exe`** → click **`Create Admin`** under *Quick Management*, or
- Terminal: `npm run admin:create`

Then sign in at **`/login/admin`**. Press **`Ctrl+K`** anywhere inside the console to jump between administrative modules.

## 2. Managing the Independent Question Bank (`/admin/questions` & `/admin/categories`)
- **Categories (`/admin/categories`)**: Organize subjects, toggle active status, and view question/quiz volumes across 33+ academic categories.
- **Create, Filter, Paginate & Versioned Edit (`/admin/questions`)**: Browse all 1,023+ questions with search, category, difficulty, and status filters plus pagination. Author questions across Single Choice, Multiple Choice, True/False, Fill in the Blank, Short Answer, Numerical, Code-Based, and Descriptive types. Clicking **Edit** opens the Versioned Question Editor modal (`v2`, `v3`, ...) while preserving historical attempt snapshots.
- **Bulk Import JSON**: Open **Bulk Import JSON**, run **Dry-Run Validate** first to catch malformed entries, then **Commit Import** (imported items are saved as drafts pending review until approved and published).
- **Safe Exports (`/admin/reports` & `/admin/questions`)**: Download formula-injection-safe **CSV**, **XLSX**, or **JSON** archives.

## 3. Running Formal Examinations & Manual Grading
1. **Create Examination (`/admin/examinations`)**: Select objective and/or descriptive questions, configure duration and passing marks, and activate the examination.
2. **Manual Grading (`/admin/grading`)**: Score descriptive student responses, add examiner feedback, and record audited grade adjustments (totals recalculate automatically inside a transaction).
3. **Publish Results (`/admin/examinations`)**: Click **Publish Results**. QuizApp verifies no descriptive answers remain ungraded, unlocks results for learners, sends in-app notifications, awards the `EXAM_EXCELLENCE` badge (for >= 85%), and issues QR-verifiable certificates to passing participants.

## 4. Classrooms, Assignments, Moderation & Governance
- **Classrooms (`/admin/classrooms`) & Assignments (`/admin/assignments`)**: Create classrooms with unique join codes, link quizzes to assignments with due dates, and automatically notify enrolled learners.
- **Moderation (`/admin/moderation`)**: Review learner-submitted **Question Reports** and **Approve & Publish** or **Reject** pending **Community Quizzes**.
- **User Management (`/admin/users`)**: Search accounts, suspend/reactivate users, and revoke active sessions (last active administrator is protected against accidental lockout).
- **Announcements (`/admin/announcements`)**: Broadcast normal, high, or urgent platform notices.
- **Platform Settings (`/admin/settings`)**: Toggle registration, guest mode, leaderboards, community quizzes, certificates, and **maintenance mode** (blocks learner logins while retaining admin access).
- **Audit Logs (`/admin/audit-logs`) & System Health (`/admin/system`)**: Inspect redacted administrative audit trails and verify PostgreSQL/Redis operational health.

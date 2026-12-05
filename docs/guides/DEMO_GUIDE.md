# QuizApp — University Demonstration Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Quick One-Click Setup Before Presentation

1. Double-click **`QuizApp.exe`** in the project folder to open the **QuizApp Desktop Control Center**.
2. Click **`Seed Demo Data`** under *Quick Management* (creates classroom `CS-DEMO-2026`, active timed midterm examination `EXAM-CS-MIDTERM` with objective + descriptive questions, and demo Admin & Learner accounts).
3. Click **`Launch QuizApp`** (verifies/installs prerequisites automatically, starts PostgreSQL 16 + Redis 7 + Web App + Socket.IO Multiplayer, and opens **`http://localhost:3000`**).

---

## 5-Minute Faculty Demonstration Script

1. **Landing Page (`/`)**:
   - Highlight QuizApp branding (*Learn. Challenge. Improve.*), live PostgreSQL statistics (**1,023 published questions**, **33 categories**), Light/Dark theme switching, and Dual-Panel Architecture overview.
2. **Portal Separation (`/login`)**:
   - Show the distinct **User Portal** (`/login/user`) and **Administrator Portal** (`/login/admin`).
   - Explain that public registration (`/register`) strictly assigns `role = USER`, while administrators are provisioned securely via **`Create Admin`** in **`QuizApp.exe`** or `npm run admin:create`.
3. **Administrator Workflow (`/login/admin` → `/admin/dashboard`)**:
   - Inspect live database KPIs and recent append-only audit logs.
   - Open **Question Bank** (`/admin/questions`): search across 1,023 independent PostgreSQL questions, create or inline-edit a question (creating version `v2`), and showcase **Bulk Import JSON (Dry-Run)** and **CSV/XLSX Export**.
   - Open **Examinations** (`/admin/examinations`): show the active timed examination (`EXAM-CS-MIDTERM`) containing objective + descriptive questions.
   - Sign out of Admin Panel.
4. **Learner Workflow (`/login/user` → `/user/dashboard`)**:
   - Show the personalized KPI cards, XP progress bar, **Daily Challenge** banner, and **`Ctrl+K` Command Palette**.
   - Open **Custom Quiz Builder** (`/user/custom-quiz`), pick a preset, observe the live eligible pool count, and start a quiz.
   - Answer questions on `/user/play/[attemptId]` (highlighting **KaTeX math rendering**, code blocks, flagging, and refreshing the browser to prove server-persisted progress & timer continuity), then submit.
   - Review **Detailed Results** (`/user/results/[attemptId]`): switch between **Q&A Review** (filters, explanations, Report Question) and **Stats & Charts** (Recharts).
   - Open **Quiz Assistant** (`/user/assistant`) and click `"What is my latest score?"` and `"Which topics should I improve?"` to prove real PostgreSQL-backed local intelligence.
5. **Security & Cross-Panel Examination Publication**:
   - While signed in as a `USER`, navigate directly to `/admin/dashboard` → redirected to `/forbidden` (**403 Access Denied**), proving server-side RBAC.
   - Complete the assigned examination (`EXAM-CS-MIDTERM`) → observe that scores and answers stay locked (**Pending Publication**).
   - Sign back in as Admin → grade the descriptive response in **Manual Grading** (`/admin/grading`) → click **Publish Results** in `/admin/examinations`.
   - Return to the User Panel → view the published exam result, open the **Printable PDF Certificate** (`/user/certificates`), and verify its QR code publicly at `/verify/[code]`.

When the presentation finishes, click **`Stop QuizApp`** inside **`QuizApp.exe`** to stop QuizApp cleanly while preserving all database data.

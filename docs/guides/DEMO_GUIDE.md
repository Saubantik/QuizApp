# QuizApp — University Demonstration Guide (DEMO_GUIDE.md)

## Quick 5-Minute Faculty Demonstration

1. **Landing Page (`/`)**: Highlight QuizApp branding (*Learn. Challenge. Improve.*), live PostgreSQL statistics, and the Dual-Panel Architecture overview.
2. **Portal Separation (`/login`)**: Show the distinct **User Portal** and **Administrator Portal**. Explain that public registration only creates `USER` accounts and admins are provisioned via `npm run admin:create`.
3. **Administrator Workflow (`/login/admin` → `/admin/dashboard`)**:
   - Inspect live database KPIs and audit logs.
   - Open **Question Bank** (`/admin/questions`): show the 1,000+ independent PostgreSQL questions, create a new question, and demonstrate CSV/XLSX export.
   - Open **Examinations** (`/admin/examinations`): show an active scheduled examination (`EXAM-CS-MIDTERM`) containing objective + descriptive questions.
   - Sign out of Admin Panel.
4. **Learner Workflow (`/login/user` → `/user/dashboard`)**:
   - Open **Custom Quiz Builder** (`/user/custom-quiz`), pick a preset or category, note the live eligible question pool count, and start a quiz.
   - Answer questions on `/user/play/[attemptId]`, flag a question, refresh the browser to prove server-persisted progress & timer continuity, then submit.
   - Review the **Detailed Results Page** (`/user/results/[attemptId]`): switch between **Q&A Tab** (with explanations & filters) and **Stats Tab** (Recharts accuracy chart).
   - Open **Quiz Assistant** (`/user/assistant`) and click `"What is my latest score?"` and `"Which topics should I improve?"` to prove live DB-backed local intelligence.
5. **Security & Cross-Panel Exam Publication**:
   - While logged in as a `USER`, navigate directly to `/admin/dashboard` → redirected to `/forbidden` (403 Access Denied), proving server-side RBAC.
   - Complete an examination, show that results remain locked (`Pending Publication`), log in as Admin to grade the descriptive response in `/admin/grading`, click **Publish Results** in `/admin/examinations`, and view the published result + QR-verifiable certificate in `/user/certificates` and `/verify/[code]`.

## Setting Up Demo Data Locally

1. Ensure PostgreSQL is running (`docker compose up -d postgres`).
2. Add `DEMO_ADMIN_PASSWORD` and `DEMO_USER_PASSWORD` to your local `.env`.
3. Run:
   ```bash
   npm run db:push
   npm run db:seed
   npm run demo:seed
   ```

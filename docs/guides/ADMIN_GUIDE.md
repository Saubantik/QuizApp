# QuizApp Administrator Guide (ADMIN_GUIDE.md)

## 1. Provisioning an Administrator
Public registration cannot create administrators. Run:
```bash
npm run admin:create
```
Then sign in at `/login/admin`.

## 2. Managing the Independent Question Bank (`/admin/questions`)
- Create questions across 33+ categories and 8+ question types (Single Choice, Multiple Choice, True/False, Fill in the Blank, Short Answer, Numerical, Code-Based, Descriptive).
- Use **Bulk Import JSON** with **Dry-Run Validate** before committing batches (imported records default to `DRAFT` / `PENDING_REVIEW`).
- Export filtered question sets safely to **CSV**, **XLSX**, or **JSON**.

## 3. Running Formal Examinations (`/admin/examinations` & `/admin/grading`)
1. Create an examination, select objective and/or descriptive questions, and configure duration and pass marks.
2. Learners complete the exam in `/user/examinations`. Results remain hidden while pending grading/publication.
3. Open **Manual Grading** (`/admin/grading`) to score descriptive responses and leave examiner comments.
4. Return to **Examinations** and click **Publish Results**. QuizApp notifies all participants and automatically issues QR-verifiable certificates to passing learners.

## 4. Governance & Operations
- **User Management (`/admin/users`)**: Search accounts, suspend/reactivate users, and revoke active sessions.
- **Audit Logs (`/admin/audit-logs`)**: Inspect all recorded administrative actions.
- **Platform Settings (`/admin/settings`)**: Toggle registration, leaderboards, guest mode, and certificates.

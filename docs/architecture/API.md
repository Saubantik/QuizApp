# QuizApp REST API Reference (API.md)

All API responses use a consistent envelope with a per-request `requestId` and `X-Request-Id` header:

```json
{
  "ok": true,
  "data": {},
  "requestId": "uuid"
}
```

Errors return `{ "ok": false, "error": { "code": "...", "message": "...", "details": {} }, "requestId": "uuid" }`.

## Live OpenAPI 3.1 Specification
Fetch the machine-readable OpenAPI 3.1 schema at:
`GET /api/openapi`

## Endpoint Groups
- **Health**: `GET /api/health`
- **Auth**: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/sessions`, `/api/auth/forgot-password`, `/api/auth/reset-password`
- **Quizzes & Attempts**: `/api/categories`, `/api/quizzes`, `/api/quizzes/pool-count`, `/api/daily-challenge`, `/api/attempts/start`, `/api/attempts/[id]`, `/api/attempts/[id]/answer`, `/api/attempts/[id]/submit`
- **Learner Features**: `/api/user/history`, `/api/user/analytics`, `/api/user/examinations`, `/api/user/classrooms`, `/api/user/community-quizzes`, `/api/user/revision`, `/api/user/study-planner`, `/api/user/goals`, `/api/user/bookmarks`, `/api/user/reports`, `/api/user/notifications`, `/api/user/settings`, `/api/user/export`, `/api/leaderboards`, `/api/chat`
- **Admin Operations (all require `ADMIN` role)**: `/api/admin/users`, `/api/admin/users/[id]`, `/api/admin/categories`, `/api/admin/categories/[id]`, `/api/admin/questions`, `/api/admin/questions/[id]`, `/api/admin/questions/import`, `/api/admin/questions/export`, `/api/admin/quizzes`, `/api/admin/examinations`, `/api/admin/examinations/[id]/publish`, `/api/admin/grading`, `/api/admin/classrooms`, `/api/admin/assignments`, `/api/admin/moderation`, `/api/admin/announcements`, `/api/admin/audit-logs`, `/api/admin/settings`

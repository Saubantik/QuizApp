# QuizApp REST API Reference

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Response Format & Request Tracing

Every API endpoint returns a standardized JSON envelope and an `X-Request-Id` header for server log correlation:

### Success Response
```json
{
  "ok": true,
  "data": {},
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Error Response
```json
{
  "ok": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Administrator privileges required."
  },
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

## Live OpenAPI 3.1 Schema
Fetch the complete machine-readable OpenAPI 3.1 specification at:
```http
GET /api/openapi
```

---

## Endpoint Directory

### Public & System
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness + live PostgreSQL latency & Redis/AI configuration status |
| `GET` | `/api/openapi` | Machine-readable OpenAPI 3.1 JSON specification |
| `POST` | `/api/contact` | Persist public contact/feedback message to PostgreSQL |
| `GET` | `/api/categories` | List active academic categories with question counts |
| `GET` | `/api/quizzes` | List published official and approved community quizzes |

### Authentication & Sessions
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Public learner registration (always enforces `role = USER`) |
| `POST` | `/api/auth/login` | Portal-aware login (`portal: "user" \| "admin"`), TOTP 2FA, maintenance-mode guard |
| `POST` | `/api/auth/logout` | Revoke active session and clear HTTP-only cookie |
| `GET` | `/api/auth/me` | Return explicit authenticated user DTO (no password hashes or secrets) |
| `GET` / `DELETE` | `/api/auth/sessions` | List active sessions or revoke specific / all other device sessions |
| `POST` | `/api/auth/forgot-password` | Generate 1-hour hashed password reset token & dispatch via SMTP/Mailpit |
| `POST` | `/api/auth/reset-password` | Verify reset token, update Argon2id hash, and revoke existing sessions |

### Quizzes, Daily Challenge & Attempt Lifecycle (`USER`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/quizzes/pool-count` | Return exact count of eligible published questions matching custom filters |
| `GET` / `POST` | `/api/daily-challenge` | Fetch or start today's UTC Daily Challenge (enforces 1 attempt/user/day) |
| `POST` | `/api/attempts/start` | Start an official quiz, custom quiz, assignment quiz, or examination attempt |
| `GET` | `/api/attempts/[id]` | Fetch active attempt (answers stripped) or permitted results (reconciles expiry) |
| `PATCH` | `/api/attempts/[id]/answer` | Autosave answer/flag, Practice Mode immediate check, Survival Mode lives |
| `POST` | `/api/attempts/[id]/submit` | Idempotently score attempt in a Prisma transaction; update XP, mastery & badges |

### Learner Features (`USER`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/user/history` | List completed attempts (`?format=csv` for formula-safe CSV download) |
| `GET` | `/api/user/analytics` | Score progression series and category mastery breakdown |
| `GET` | `/api/user/examinations` | List assigned formal examinations and attempt statuses |
| `GET` / `POST` | `/api/user/classrooms` | List enrolled classrooms or join via administrator join code |
| `GET` / `POST` | `/api/user/community-quizzes` | List or submit community quizzes (starts as `DRAFT` / `PENDING` moderation) |
| `GET` / `POST` | `/api/user/revision` | Fetch due SM-2 flashcards and submit recall ratings (1–4) |
| `GET` / `POST` / `PATCH` | `/api/user/study-planner` | Manage study sessions (`?format=ics` exports iCalendar file) |
| `GET` / `POST` / `PATCH` | `/api/user/goals` | Create and complete personal learning goals |
| `GET` / `POST` | `/api/user/bookmarks` | List or toggle quiz bookmarks |
| `POST` | `/api/user/reports` | Report a question for administrator moderation |
| `GET` / `PATCH` | `/api/user/notifications` | Read notification center or mark items read |
| `PATCH` / `DELETE` | `/api/user/settings` | Update profile, password, TOTP 2FA (setup/enable/disable), or delete account |
| `GET` | `/api/user/export` | Download privacy-safe JSON archive of personal learning data |
| `GET` | `/api/leaderboards` | Global competitive leaderboard (ranking points separated from practice XP) |
| `GET` / `POST` / `DELETE` | `/api/chat` | Multi-conversation persistent Quiz Assistant |

### Administrator Operations (`ADMIN` Only — Audited)
| Method | Endpoint | Description |
|---|---|---|
| `GET` / `PATCH` | `/api/admin/users` & `/api/admin/users/[id]` | Search accounts, suspend/activate, manage roles (last-admin protected), revoke sessions |
| `GET` / `POST` / `PATCH` | `/api/admin/categories` & `/[id]` | Manage academic categories and display order |
| `GET` / `POST` / `PATCH` | `/api/admin/questions` & `/[id]` | Search, create, versioned-edit, and publish/unpublish questions |
| `POST` / `GET` | `/api/admin/questions/import` & `/export` | Dry-run/commit bulk JSON import; export CSV, XLSX, or JSON |
| `GET` / `POST` | `/api/admin/quizzes` | Manage official published quizzes |
| `GET` / `POST` | `/api/admin/examinations` | Create & schedule formal examinations |
| `POST` | `/api/admin/examinations/[id]/publish` | Publish graded exam results, notify participants, issue certificates & badges |
| `GET` / `POST` | `/api/admin/grading` | Manual descriptive grading queue & audited gradebook corrections |
| `GET` / `POST` | `/api/admin/classrooms` & `/assignments` | Create classrooms (join codes) and publish assignments |
| `GET` / `PATCH` | `/api/admin/moderation` | Resolve question reports and approve/reject community quizzes |
| `GET` / `POST` | `/api/admin/announcements` | Broadcast platform-wide announcements |
| `GET` | `/api/admin/audit-logs` | Search append-only administrative audit logs |
| `GET` / `PATCH` | `/api/admin/settings` | Read and toggle platform feature flags (registration, maintenance mode, etc.) |

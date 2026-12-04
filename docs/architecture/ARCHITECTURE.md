# QuizApp System Architecture

## 1. High-Level Modular Monolith Architecture

QuizApp is engineered as a **modular monolith** using Next.js App Router, separating presentation, domain services (`src/lib/*`), centralized Zod validation (`src/lib/validation/schemas.ts`), and relational persistence via Prisma ORM and PostgreSQL.

```mermaid
flowchart LR
    Browser["Web Browser (Desktop / Mobile)"] --> NextApp["Next.js App Router"]
    subgraph NextApp
        Public["Public Website (/, /verify)"]
        Auth["Auth Portals (/login/user, /login/admin)"]
        UserUI["User Panel (/user/*)"]
        AdminUI["Admin Panel (/admin/*)"]
        API["Validated REST API (/api/*)"]
        Domain["Domain Engines (Scoring, Selection, Assistant, Audit)"]
    end
    API --> Domain
    Domain --> Prisma["Prisma ORM"]
    Prisma --> PG[("PostgreSQL 16")]
```

## 2. Dual-Panel Authentication & RBAC Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as /api/auth/login
    participant DB as PostgreSQL
    C->>A: POST { portal: "admin"|"user", identifier, password, totpCode? }
    A->>DB: Lookup User by email/username
    A->>A: Verify Argon2id password hash
    A->>A: Enforce portal-role policy (USER denied on admin portal)
    A->>DB: Create Session (SHA-256 tokenHash, roleSnapshot, TTL)
    A-->>C: Set HttpOnly SameSite=Lax cookie + redirectTo
```

## 3. Quiz & Examination Lifecycle

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: POST /api/attempts/start
    IN_PROGRESS --> IN_PROGRESS: PATCH /api/attempts/[id]/answer (autosave)
    IN_PROGRESS --> PENDING_GRADING: Submit (contains descriptive Qs)
    IN_PROGRESS --> GRADED: Submit (Examination, objective only)
    IN_PROGRESS --> EXPIRED: Server deadline reached
    IN_PROGRESS --> PUBLISHED: Submit (Standard Quiz)
    PENDING_GRADING --> GRADED: Admin Manual Grading
    GRADED --> PUBLISHED: Admin Publishes Exam Results
```

## 4. Key Architectural Decisions

1. **Unified Attempt Model**: Quizzes, custom quizzes, assignments, and formal examinations share `Attempt` and `AttemptQuestion` tables with immutable `questionSnapshotJson` and `configSnapshotJson` columns, guaranteeing historical grades remain intact even if an administrator edits or archives questions later.
2. **Exact Integer Centi-Point Scoring**: `src/lib/scoring/engine.ts` converts marks to integer hundredths (`Math.round(marks * 100)`) before summing, preventing IEEE-754 floating-point errors when applying fractional negative or partial marking.
3. **Strict Unpublished Exam Isolation**: `/api/attempts/[id]`, `/api/user/history`, `/api/user/analytics`, and `src/lib/assistant/engine.ts` all filter out unpublished examination scores and answers until `publishedAt` is set by an administrator.
4. **Local-First Operation**: All core features — including the Quiz Assistant, spaced repetition, and study planner — run locally against PostgreSQL with zero paid external APIs.

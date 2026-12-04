# QuizApp System Architecture

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## 1. High-Level Modular Monolith Architecture

QuizApp is engineered as a **modular monolith** using Next.js 15 App Router, cleanly separating presentation, domain engines (`src/lib/*`), centralized Zod validation (`src/lib/validation/schemas.ts`), relational persistence via Prisma ORM 6 + PostgreSQL 16, distributed rate limiting via Redis 7, and optional real-time multiplayer via an authenticated Socket.IO server (`server/realtime.ts`).

```mermaid
flowchart LR
    Browser["Web Browser (Desktop & Mobile · Light / Dark)"]

    subgraph QuizApp["QuizApp Web Application (Next.js 15 · :3000)"]
        Public["Public Website & Certificate Verify"]
        Portals["Dual Auth Portals (/login/user, /login/admin)"]
        UserPanel["Learner Panel (/user/*)"]
        AdminPanel["Admin Panel (/admin/*)"]
        REST["Zod-Validated REST API (/api/*)"]
        Engines["Domain Engines (Scoring, Adaptive, SM-2, Assistant, Audit)"]
        Public --> REST
        Portals --> REST
        UserPanel --> REST
        AdminPanel --> REST
        REST --> Engines
    end

    subgraph Infra["Data & Realtime Services"]
        RT["QuizApp Realtime Server (Socket.IO · :4001)"]
        Prisma["Prisma ORM 6"]
        PG[("PostgreSQL 16")]
        Redis[("Redis 7 Rate Limiter")]
    end

    Browser -->|"HTTP / HTTPS"| QuizApp
    Browser -.->|"WebSocket (Cookie Auth)"| RT
    Engines --> Prisma
    RT --> Prisma
    Prisma --> PG
    Engines --> Redis
```

## 2. Dual-Panel Authentication & RBAC Flow

```mermaid
sequenceDiagram
    participant C as Client Browser
    participant A as QuizApp /api/auth/login
    participant R as Redis Rate Limiter
    participant DB as PostgreSQL 16
    C->>A: POST { portal: "admin"|"user", identifier, password, totpCode? }
    A->>R: Check rate limit window (INCR + PEXPIRE)
    A->>DB: Lookup User by email/username
    A->>A: Verify Argon2id password hash & optional TOTP 2FA
    A->>A: Enforce portal-role policy & maintenance mode guard
    A->>DB: Create Session (SHA-256 tokenHash, roleSnapshot, TTL)
    A-->>C: Set HttpOnly SameSite=Lax cookie + redirectTo
```

## 3. Quiz & Examination Attempt Lifecycle

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: POST /api/attempts/start
    IN_PROGRESS --> IN_PROGRESS: PATCH /api/attempts/[id]/answer (autosave)
    IN_PROGRESS --> PENDING_GRADING: Submit (contains descriptive Qs)
    IN_PROGRESS --> GRADED: Submit (Examination, objective only)
    IN_PROGRESS --> EXPIRED: Server deadline reached
    IN_PROGRESS --> PUBLISHED: Submit (Standard Quiz / Daily Challenge)
    PENDING_GRADING --> GRADED: Admin Manual Grading (/admin/grading)
    GRADED --> PUBLISHED: Admin Publishes Exam Results
```

## 4. Key Architectural Decisions

1. **Unified Attempt Model**: Official quizzes, custom quizzes, daily challenges, classroom assignments, and formal examinations share `Attempt` and `AttemptQuestion` tables with immutable `questionSnapshotJson` and `configSnapshotJson` snapshots, guaranteeing historical grades remain intact even when questions are later edited or archived.
2. **Exact Integer Centi-Point Scoring**: `src/lib/scoring/engine.ts` converts marks into integer hundredths (`Math.round(marks * 100)`) before summing, preventing IEEE-754 floating-point drift during fractional negative or partial marking.
3. **Strict Unpublished Exam Isolation**: `/api/attempts/[id]`, `/api/user/history`, `/api/user/analytics`, `/api/user/export`, and the Quiz Assistant (`src/lib/assistant/engine.ts`) all exclude unpublished examination scores and answers until `publishedAt` is explicitly set by an administrator.
4. **Local-First Operation**: All core features — including the 1,023-question PostgreSQL bank, Quiz Assistant, SM-2 spaced repetition, Study Planner, and verifiable QR certificates — operate completely offline without paid APIs.

# QuizApp Documentation Hub

Welcome to the QuizApp documentation index. Use the links below to navigate architecture specs, operational runbooks, user/administrator guides, and academic project deliverables.

[&larr; Back to Main README](../README.md)

---

## 1. Architecture & Technical Specifications

| Document | What You'll Find Inside |
|---|---|
| [System Architecture](architecture/ARCHITECTURE.md) | Modular monolith design, Mermaid system/auth/lifecycle diagrams, and key architectural trade-offs |
| [Database Design](architecture/DATABASE.md) | PostgreSQL 16 & Prisma 6 schema overview, ER diagram, 3NF normalization, and snapshot strategy |
| [REST API Reference](architecture/API.md) | Response envelope format, endpoint directory, authentication rules, and live `/api/openapi` spec |
| [Security Architecture](architecture/SECURITY.md) | Argon2id hashing, HTTP-only DB sessions, RBAC enforcement, TOTP 2FA, exam isolation, and audit logging |

---

## 2. User, Administrator & Demonstration Guides

| Document | What You'll Find Inside |
|---|---|
| [User Guide](guides/USER_GUIDE.md) | Step-by-step learner walkthrough: quizzes, custom builder, exams, analytics, flashcards, certificates & settings |
| [Administrator Guide](guides/ADMIN_GUIDE.md) | Managing the question bank, bulk JSON imports, exports, exams, manual grading, classrooms & moderation |
| [University Demonstration Guide](guides/DEMO_GUIDE.md) | Complete 5-minute faculty presentation script and local demo-seed setup instructions |

---

## 3. Operations, Testing & Deployment

| Document | What You'll Find Inside |
|---|---|
| [Deployment Guide](guides/DEPLOYMENT.md) | Production environment requirements, Docker image build, TLS reverse proxy & readiness checks |
| [Testing Guide](guides/TESTING.md) | Running TypeScript, ESLint, Vitest unit/security suites, live E2E integration tests, and Playwright |
| [Backup & Recovery](guides/BACKUP_RECOVERY.md) | Creating and restoring PostgreSQL SQL dumps with confirmation safeguards |
| [Known Limitations](guides/KNOWN_LIMITATIONS.md) | Transparent engineering boundaries and optional extension configuration |
| [CI Workflow Template](ci-workflow.yml) | GitHub Actions workflow covering typecheck, lint, unit tests, schema push, seeding, and production build |

---

## 4. Academic Project Report & Viva Preparation

| Document | What You'll Find Inside |
|---|---|
| [Final-Year Project Report](academic/FINAL_YEAR_REPORT.md) | Structured academic report covering abstract, problem statement, proposed system, architecture, modules & references |
| [Project Synopsis](academic/SYNOPSIS.md) | Executive summary and expected impact for formal submission |
| [Viva Preparation Guide](academic/VIVA_PREPARATION.md) | Concise 30-second pitch and code-backed answers to likely examiner technical questions |

---

## Project Team
**Saubantik Das** · **Avidan Gilbert** · **Ayush Passi** · **Pallab Sarkar**

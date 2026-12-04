# Contributing to QuizApp

1. Follow strict TypeScript rules (no `any`, no `@ts-ignore`).
2. Keep all security-sensitive logic (auth, RBAC, scoring, grading, audit logging) in server-only modules under `src/lib/`.
3. Validate all API inputs with centralized Zod schemas in `src/lib/validation/schemas.ts`.
4. Before opening a PR, ensure all checks pass:
   ```bash
   npm run typecheck
   npm run lint
   npm run test:unit
   npm run build
   ```

# QuizApp Security Architecture

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Implemented Controls
1. **Password Security**: Argon2id hashing (`@node-rs/argon2`, 19 MiB memory cost, 2 iterations) in `src/lib/auth/password.ts`. Plaintext passwords are never logged or returned.
2. **Session Management**: 256-bit cryptographically random tokens hashed via SHA-256 before storage in `Session.tokenHash`. Delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies with shorter TTL for administrators.
3. **Strict Dual-Panel RBAC**:
   - Public registration (`/api/auth/register`) hardcodes `role = USER`.
   - Administrators are created exclusively via `npm run admin:create` or an existing `ADMIN`.
   - Last-admin protection prevents deleting, suspending, or demoting the final active `ADMIN`.
   - Every `/admin/*` page and `/api/admin/*` route enforces `requireAdminPage()` / `requireApiAdmin()`.
4. **Optional Two-Factor Authentication**: TOTP (RFC 6238 via `otpauth`) plus SHA-256 hashed single-use recovery codes.
5. **Assessment Integrity**:
   - Correct answers are stripped from `/api/attempts/[id]` while an attempt is `IN_PROGRESS`.
   - Unpublished examination scores and answers are withheld across `/api/attempts/[id]`, `/api/user/history`, `/api/user/analytics`, `/api/user/export`, and `Quiz Assistant` until `publishedAt` is set by an administrator.
   - Server-authoritative deadlines prevent client clock tampering or timer resets on refresh.
6. **Export & Log Hardening**:
   - CSV/XLSX exports neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`).
   - Structured logs and `AuditLog` entries automatically redact password, token, and secret keys.
7. **HTTP Security Headers**: Configured in `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`).

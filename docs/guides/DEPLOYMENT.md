# QuizApp Deployment Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Production Environment Requirements
- Node.js 20 LTS or Docker Engine
- PostgreSQL 16 (private network; do not expose port 5432 publicly)
- Reverse proxy (Nginx / Caddy / Traefik) with TLS/HTTPS termination
- Optional: Redis 7 (distributed rate limiting), SMTP provider (password recovery emails)

## Production Environment Variables
Set strong, unique values in your production secret store:
- `NODE_ENV="production"`
- `DATABASE_URL="postgresql://..."`
- `SESSION_SECRET="<64-char random hex>"`
- `NEXT_PUBLIC_APP_URL="https://quizapp.example.edu"`
- `ALLOW_DEMO_SEED="false"`
- `ADMIN_REQUIRE_2FA="true"`

## Build & Run Steps
```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start
```

Or build the multi-stage Docker image:
```bash
docker build -t quizapp:1.0.0 .
```

Verify readiness after deployment:
```bash
npm run health:check
```

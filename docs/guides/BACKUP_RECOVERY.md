# QuizApp Backup & Recovery Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## Creating a PostgreSQL Backup
Ensure the `quizapp-postgres` container is running, then execute:
```bash
npm run db:backup
```
Backups are written to `backups/quizapp-backup-<timestamp>.sql` (excluded from Git via `.gitignore`).

## Restoring a Backup
Restoring overwrites existing database contents and requires explicit `RESTORE` confirmation:
```bash
npm run db:restore -- backups/quizapp-backup-<timestamp>.sql
```

## Production Recommendations
- Store encrypted backups off-host (e.g., S3/GCS with versioning and lifecycle retention).
- Test restoration periodically against an isolated staging database.
- Never rely solely on local disk backups for production data.

# Project Synopsis — QuizApp

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

**Title**: QuizApp — Full-Stack Intelligent Quiz, Examination and Learning Management System  
**Tagline**: Learn. Challenge. Improve.  
**Team**: Saubantik Das, Avidan Gilbert, Ayush Passi, Pallab Sarkar

## Problem Background
Conventional student-built quiz applications depend on public trivia APIs and browser `localStorage`, resulting in insecure authentication, fragile client-side scoring, no examination workflow, and no cross-device persistence.

## Proposed Solution
QuizApp implements a secure modular monolith built on Next.js 15, TypeScript, Tailwind CSS, PostgreSQL, and Prisma ORM with:
1. Dedicated **User Panel** (`/user/*`) and **Administrator Panel** (`/admin/*`) enforced by server-side RBAC.
2. Independent PostgreSQL question bank (33 categories, 1,000+ validated questions, versioning, CSV/XLSX/JSON import/export).
3. Unified server-side scoring engine using exact centi-point integer arithmetic.
4. Formal Examination System with scheduled windows, server deadlines, manual descriptive grading, and controlled result publication.
5. Performance analytics, SM-2 spaced repetition, Study Planner (`.ics`), verifiable QR certificates, classrooms, assignments, and a local database-backed Quiz Assistant.

## Expected Impact
Provides an academically rigorous, zero-paid-API, commercial-grade assessment platform ready for both university final-year evaluation and institutional deployment.

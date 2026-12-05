# QuizApp User Guide

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

## 1. Account Creation & Navigation
1. Open **`/register`** to create a learner account (passwords require 8+ characters with uppercase, lowercase, and a number) and sign in at **`/login/user`**.
2. Use the collapsible left sidebar — or press **`Ctrl+K`** (`Cmd+K` on macOS) anywhere — to jump directly to any Learner Panel screen.
3. Switch seamlessly between **Light** and **Dark** themes using the theme toggle in the top header.

## 2. Discovering & Taking Quizzes
- **Daily Challenge (`/user/dashboard`)**: Click **Play Daily Challenge** on the dashboard banner to complete today's shared challenge for **+100 bonus XP**.
- **Explore Quizzes (`/user/quizzes`)**: Search official and approved community quizzes, bookmark favorites, and launch immediately.
- **Custom Quiz Builder (`/user/custom-quiz`)**: Pick a preset (*Quick Quiz*, *General Practice*, *Exam Preparation*, *Hard Challenge*, *Speed Test*, *Review Mistakes*), select categories/difficulty/mode, verify the live eligible question pool count, and start.
- **Gameplay (`/user/play/[attemptId]`)**:
  - Answers autosave continuously to PostgreSQL; refreshing the browser restores your saved progress and remaining server countdown.
  - Navigate via the Question Navigator panel or keyboard shortcuts (**`←` / `→`** navigate, **`A–D` / `1–4`** select options, **`F`** flag).
  - In **Practice Mode**, click **Check Answer** for immediate explanations.
  - In **Survival Mode**, keep track of your 3 server-enforced lives.

## 3. Results, Analytics, Revision & Planning
- **Results (`/user/results/[attemptId]`)**: Switch between **Q&A Review** (with filters, option-resolved answers like `B. Stack`, KaTeX math, code blocks, explanations, and **Report Question**) and **Stats & Charts**, or click **Print / Save PDF**.
- **Score History (`/user/history`)**: Filter completed attempts by mode or search term, and download a CSV export.
- **Performance Analytics (`/user/analytics`)**: Track score progression over time alongside category accuracy and evidence-based **Topic Mastery**.
- **Revision & Flashcards (`/user/revision`)**: Review cards scheduled by the SM-2 spaced-repetition algorithm (*Again*, *Hard*, *Good*, *Easy*).
- **Study Planner (`/user/study-planner`)**: Schedule upcoming revision blocks and click **Export Calendar (.ics)** to import them into Google Calendar, Apple Calendar, or Outlook.

## 4. Examinations, Classrooms, Certificates & Community
- **Examinations (`/user/examinations`)**: Start or resume assigned timed examinations. Grades and answer keys remain locked until the administrator publishes results.
- **Classrooms & Assignments (`/user/classrooms`, `/user/assignments`)**: Join a classroom with its code, read announcements, and click **Start Assignment Quiz** directly on linked assignments.
- **Achievements & Learning Goals (`/user/achievements`)**: Track 14 badges and manage your personal daily/weekly/monthly learning targets.
- **Certificates (`/user/certificates`)**: Open any earned certificate's **Print / PDF** view for a frame-ready PDF with embedded QR code, or share the `/verify/[code]` link.
- **Community Quiz Studio (`/user/create-quiz`)**: Submit community quizzes for administrator moderation.
- **Quiz Assistant (`/user/assistant`)**: Ask about your latest/best scores, weak topics, upcoming exams, assignments, or leaderboard rank across persistent conversations.
- **Real-Time Multiplayer (`/user/multiplayer`)**: Create or join a live 6-character Socket.IO quiz room.

## 5. Profile, 2FA & Privacy (`/user/settings`)
Update your profile and time zone, change your password, enable or disable **Two-Factor Authentication** via a scannable authenticator QR code (with one-click recovery code copy), revoke other browser sessions, download a **Personal Data JSON Export**, or delete and anonymize your account.

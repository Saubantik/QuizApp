# QuizApp User Guide (USER_GUIDE.md)

## 1. Getting Started
1. Visit `/register` to create your learner account and sign in at `/login/user`.
2. Use the sidebar or press **`Ctrl+K`** to jump to any section quickly.

## 2. Taking Quizzes & Custom Quizzes
- **Explore Quizzes (`/user/quizzes`)**: Attempt official quizzes and bookmark favorites.
- **Custom Quiz Builder (`/user/custom-quiz`)**: Choose presets (Quick Quiz, General Practice, Exam Prep, Speed Test, Review Mistakes), select categories/difficulty/mode, check the live eligible question pool count, and start.
- **Gameplay (`/user/play/[attemptId]`)**: Answers autosave automatically to PostgreSQL. Refreshing the page restores your progress and remaining server time. In Practice Mode, use **Check Answer** for immediate explanations; in Survival Mode, watch your 3 lives.

## 3. Reviewing Results, Analytics & Revision
- **Results (`/user/results/[attemptId]`)**: Switch between **Q&A Review** (with filters) and **Stats & Charts**, or click **Print / Save PDF**.
- **Score History (`/user/history`)**: Filter past attempts and export to CSV.
- **Analytics (`/user/analytics`)**: View score progression and category mastery.
- **Revision (`/user/revision`)**: Study flashcards with SM-2 spaced repetition.
- **Study Planner (`/user/study-planner`)**: Schedule sessions and export `.ics` calendar files.
- **Quiz Assistant (`/user/assistant`)**: Ask about your latest/best scores, weak topics, upcoming exams, or leaderboard rank.
- **Certificates (`/user/certificates`)**: View earned certificates with QR verification codes.
- **Settings (`/user/settings`)**: Update profile, enable TOTP 2FA, revoke sessions, export personal JSON data, or delete your account.

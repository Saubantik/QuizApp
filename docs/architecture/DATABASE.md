# QuizApp Database Architecture

[&larr; Back to Documentation Hub](../README.md) · [&larr; Main README](../../README.md)

QuizApp uses **PostgreSQL 16** managed via **Prisma ORM 6** (`prisma/schema.prisma`).

## Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o{ Session : owns
    User ||--o{ Attempt : takes
    User ||--o{ TopicMastery : tracks
    User ||--o{ Certificate : earns
    User ||--o{ ChatConversation : owns
    Category ||--o{ Question : groups
    Question ||--o{ QuestionVersion : versions
    Quiz ||--o{ QuizQuestion : includes
    Quiz ||--o{ Attempt : generates
    Examination ||--o{ ExaminationQuestion : includes
    Examination ||--o{ Attempt : generates
    Attempt ||--o{ AttemptQuestion : snapshots
    Classroom ||--o{ ClassroomMember : enrolls
    Classroom ||--o{ Assignment : assigns
    ChatConversation ||--o{ ChatMessage : contains
```

## Key Design & Normalization Guarantees
1. **3NF Compliance**: Non-key attributes depend strictly on their primary keys; many-to-many relationships use explicit join tables (`QuestionTag`, `QuizQuestion`, `ExaminationQuestion`, `ClassroomMember`, `UserAchievement`).
2. **Immutable Historical Snapshots**: `AttemptQuestion.questionSnapshotJson` and `Attempt.configSnapshotJson` preserve exact question wording, options, correct answers, and grading policy even if questions are edited or archived later.
3. **Exact Decimal Precision**: `maxMarks`, `negativeMarks`, `marksAwarded`, `rawScore`, `maxScore`, `percentage`, and `accuracy` use PostgreSQL `DECIMAL` columns paired with centi-point integer arithmetic in `src/lib/scoring/engine.ts`.
4. **UTC Timestamps**: All `DateTime` columns store UTC timestamps.

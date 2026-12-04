import { NextRequest } from "next/server";
import {
  AttemptStatus,
  Difficulty,
  ExaminationStatus,
  Prisma,
  PublicationStatus,
  QuestionType,
  QuizMode,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { customQuizStartSchema } from "@/lib/validation/schemas";
import { secureShuffle } from "@/lib/quiz-engine/selection";
import { formatLabel } from "@/lib/utils";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

interface RawOption {
  id: string;
  text: string;
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();

    // 1. Formal Examination Attempt
    if (body.examinationId) {
      const exam = await prisma.examination.findUnique({
        where: { id: String(body.examinationId) },
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
            include: { question: { include: { category: { select: { id: true, name: true } } } } },
          },
          assignments: { where: { userId: user.id } },
          classroom: { include: { members: { where: { userId: user.id } } } },
        },
      });

      if (!exam) throw new AppError("Examination not found.", 404, "NOT_FOUND");
      const now = new Date();
      if (exam.status !== ExaminationStatus.ACTIVE && exam.status !== ExaminationStatus.SCHEDULED) {
        throw new AppError("This examination is not open for attempts.", 403, "EXAM_CLOSED");
      }
      if (now < exam.scheduledStart || now > exam.scheduledEnd) {
        throw new AppError("This examination is outside its scheduled availability window.", 403, "OUTSIDE_WINDOW");
      }

      const eligible =
        exam.assignToAll ||
        exam.assignments.length > 0 ||
        (exam.classroom?.members.length ?? 0) > 0;
      if (!eligible) {
        throw new AppError("You are not assigned to this examination.", 403, "NOT_ELIGIBLE");
      }

      // Resume existing in-progress attempt if present
      const existingActive = await prisma.attempt.findFirst({
        where: { userId: user.id, examinationId: exam.id, status: AttemptStatus.IN_PROGRESS },
      });
      if (existingActive) {
        return apiSuccess({ attemptId: existingActive.id, resumed: true }, 200, requestId);
      }

      const priorCount = await prisma.attempt.count({
        where: { userId: user.id, examinationId: exam.id },
      });
      const maxAllowed = exam.assignments[0]?.maxAttemptsOverride ?? exam.maxAttempts;
      if (priorCount >= maxAllowed) {
        throw new AppError("Maximum examination attempts reached.", 403, "MAX_ATTEMPTS_REACHED");
      }

      const extraTime = exam.assignments[0]?.extraTimeSec ?? 0;
      const effectiveDurationSec = exam.durationSec + extraTime;
      const expiresAt = new Date(
        Math.min(now.getTime() + effectiveDurationSec * 1000, exam.scheduledEnd.getTime())
      );

      const ordered = exam.randomizeQuestions
        ? secureShuffle(exam.questions)
        : exam.questions;

      const attempt = await prisma.attempt.create({
        data: {
          userId: user.id,
          examinationId: exam.id,
          title: exam.title,
          mode: QuizMode.EXAMINATION,
          status: AttemptStatus.IN_PROGRESS,
          startedAt: now,
          expiresAt,
          totalQuestions: ordered.length,
          configSnapshotJson: {
            negativeMarking: exam.negativeMarking,
            passingMarks: Number(exam.passingMarks),
            totalMarks: Number(exam.totalMarks),
            allowHints: false,
            showExplanations: false,
            restrictNavigation: exam.restrictNavigation,
            rankedEligible: false,
            timeLimitSec: effectiveDurationSec,
          },
          attemptQuestions: {
            create: ordered.map((eq, idx) => {
              const rawOpts = Array.isArray(eq.question.optionsJson)
                ? (eq.question.optionsJson as unknown as RawOption[])
                : null;
              const opts =
                rawOpts && exam.randomizeOptions ? secureShuffle(rawOpts) : rawOpts;
              return {
                questionId: eq.questionId,
                questionVersion: eq.question.version,
                orderIndex: idx,
                sectionName: eq.sectionName,
                maxMarks: eq.maxMarks,
                negativeMarks: eq.negativeMarks,
                requiresManualGrade: eq.question.questionType === QuestionType.DESCRIPTIVE,
                questionSnapshotJson: {
                  code: eq.question.code,
                  categoryId: eq.question.categoryId,
                  categoryName: eq.question.category.name,
                  difficulty: eq.question.difficulty,
                  questionType: eq.question.questionType,
                  questionText: eq.question.questionText,
                  options: opts,
                  correctAnswer: eq.question.correctAnswerJson,
                  acceptedAliases: eq.question.acceptedAliasesJson,
                  numericalTolerance: eq.question.numericalTolerance,
                  explanation: eq.question.explanation,
                  hint: null,
                  codeSnippet: eq.question.codeSnippet,
                  codeLanguage: eq.question.codeLanguage,
                  mathNotation: eq.question.mathNotation,
                } as Prisma.InputJsonValue,
              };
            }),
          },
        },
      });

      return apiSuccess({ attemptId: attempt.id, resumed: false }, 201, requestId);
    }

    // 2. Official Quiz Attempt
    if (body.quizId) {
      const quiz = await prisma.quiz.findUnique({
        where: { id: String(body.quizId) },
        include: {
          quizQuestions: {
            orderBy: { orderIndex: "asc" },
            include: { question: { include: { category: { select: { id: true, name: true } } } } },
          },
        },
      });
      if (!quiz || quiz.publicationStatus !== PublicationStatus.PUBLISHED) {
        throw new AppError("Quiz not found or not published.", 404, "NOT_FOUND");
      }

      if (quiz.maxAttempts) {
        const count = await prisma.attempt.count({
          where: { userId: user.id, quizId: quiz.id },
        });
        if (count >= quiz.maxAttempts) {
          throw new AppError("Maximum attempts reached for this quiz.", 403, "MAX_ATTEMPTS");
        }
      }

      // If starting via an assignment, enforce classroom membership, deadline, and maxAttempts
      const assignmentId = typeof body.assignmentId === "string" ? body.assignmentId : null;
      if (assignmentId) {
        const assignment = await prisma.assignment.findUnique({
          where: { id: assignmentId },
          include: {
            classroom: { include: { members: { where: { userId: user.id } } } },
          },
        });
        if (!assignment || !assignment.isPublished) {
          throw new AppError("Assignment not found or not published.", 404, "ASSIGNMENT_NOT_FOUND");
        }
        if (assignment.classroom.members.length === 0) {
          throw new AppError("You must join the classroom before attempting this assignment.", 403, "NOT_ENROLLED");
        }
        if (!assignment.allowLate && assignment.dueAt < new Date()) {
          throw new AppError("This assignment deadline has passed and late submissions are disabled.", 403, "ASSIGNMENT_OVERDUE");
        }
        const usedAttempts = await prisma.attempt.count({
          where: { userId: user.id, assignmentId: assignment.id },
        });
        if (usedAttempts >= assignment.maxAttempts) {
          throw new AppError("Maximum assignment attempts reached.", 403, "MAX_ATTEMPTS");
        }
      }

      let selectedQuestions = quiz.quizQuestions.map((qq) => qq.question);
      if (selectedQuestions.length === 0) {
        const pool = await prisma.question.findMany({
          where: {
            publicationStatus: PublicationStatus.PUBLISHED,
            reviewStatus: "APPROVED",
            questionType: { not: QuestionType.DESCRIPTIVE },
            ...(quiz.categoryId ? { categoryId: quiz.categoryId } : {}),
            ...(quiz.difficulty ? { difficulty: quiz.difficulty } : {}),
          },
          include: { category: { select: { id: true, name: true } } },
          take: Math.max(quiz.questionCount * 3, 50),
        });
        selectedQuestions = secureShuffle(pool).slice(0, quiz.questionCount);
      } else if (quiz.randomizeQuestions) {
        selectedQuestions = secureShuffle(selectedQuestions);
      }

      if (selectedQuestions.length === 0) {
        throw new AppError("No eligible published questions available for this quiz.", 400, "INSUFFICIENT_POOL");
      }

      const now = new Date();
      const expiresAt =
        quiz.timeLimitSec > 0 ? new Date(now.getTime() + quiz.timeLimitSec * 1000) : null;

      const attempt = await prisma.attempt.create({
        data: {
          userId: user.id,
          quizId: quiz.id,
          assignmentId: typeof body.assignmentId === "string" ? body.assignmentId : null,
          title: quiz.title,
          mode: quiz.mode,
          status: AttemptStatus.IN_PROGRESS,
          startedAt: now,
          expiresAt,
          livesRemaining: quiz.mode === QuizMode.SURVIVAL ? 3 : null,
          totalQuestions: selectedQuestions.length,
          configSnapshotJson: {
            passingPercent: quiz.passingPercent,
            negativeMarking: quiz.negativeMarking,
            partialMarking: quiz.partialMarking,
            allowHints: quiz.allowHints,
            showExplanations: quiz.showExplanations,
            rankedEligible: quiz.rankedEligible,
            timeLimitSec: quiz.timeLimitSec,
          },
          attemptQuestions: {
            create: selectedQuestions.map((q, idx) => {
              const rawOpts = Array.isArray(q.optionsJson)
                ? (q.optionsJson as unknown as RawOption[])
                : null;
              const opts = rawOpts && quiz.randomizeOptions ? secureShuffle(rawOpts) : rawOpts;
              return {
                questionId: q.id,
                questionVersion: q.version,
                orderIndex: idx,
                maxMarks: q.maxMarks,
                negativeMarks: q.negativeMarks,
                requiresManualGrade: q.questionType === QuestionType.DESCRIPTIVE,
                questionSnapshotJson: {
                  code: q.code,
                  categoryId: q.categoryId,
                  categoryName: q.category.name,
                  difficulty: q.difficulty,
                  questionType: q.questionType,
                  questionText: q.questionText,
                  options: opts,
                  correctAnswer: q.correctAnswerJson,
                  acceptedAliases: q.acceptedAliasesJson,
                  numericalTolerance: q.numericalTolerance,
                  explanation: q.explanation,
                  hint: quiz.allowHints ? q.hint : null,
                  codeSnippet: q.codeSnippet,
                  codeLanguage: q.codeLanguage,
                  mathNotation: q.mathNotation,
                } as Prisma.InputJsonValue,
              };
            }),
          },
        },
      });

      return apiSuccess({ attemptId: attempt.id }, 201, requestId);
    }

    // 3. Custom Quiz Builder (or Review Mistakes Mode)
    const parsed = customQuizStartSchema.parse(body.customConfig ?? body);

    let pool;
    if (parsed.mode === QuizMode.REVIEW_MISTAKES) {
      // Only pull incorrect questions from non-exam or published attempts
      const wrongItems = await prisma.attemptQuestion.findMany({
        where: {
          attempt: {
            userId: user.id,
            OR: [{ examinationId: null }, { publishedAt: { not: null } }],
          },
          isCorrect: false,
          questionId: { not: null },
        },
        select: { questionId: true },
        distinct: ["questionId"],
        take: parsed.questionCount * 2,
      });
      const qIds = wrongItems
        .map((w) => w.questionId)
        .filter((id): id is string => Boolean(id));
      pool = await prisma.question.findMany({
        where: { id: { in: qIds }, publicationStatus: PublicationStatus.PUBLISHED },
        include: { category: { select: { id: true, name: true } } },
      });
    } else {
      pool = await prisma.question.findMany({
        where: {
          publicationStatus: PublicationStatus.PUBLISHED,
          reviewStatus: "APPROVED",
          questionType:
            parsed.questionTypes.length > 0
              ? { in: parsed.questionTypes }
              : { not: QuestionType.DESCRIPTIVE },
          ...(parsed.categoryIds.length > 0
            ? { categoryId: { in: parsed.categoryIds } }
            : {}),
          ...(parsed.difficulty ? { difficulty: parsed.difficulty as Difficulty } : {}),
        },
        include: { category: { select: { id: true, name: true } } },
        take: Math.max(parsed.questionCount * 4, 120),
      });
    }

    if (pool.length < parsed.questionCount && parsed.mode !== QuizMode.REVIEW_MISTAKES) {
      throw new AppError(
        `Only ${pool.length} eligible published question(s) match your configuration (requested ${parsed.questionCount}).`,
        400,
        "INSUFFICIENT_QUESTIONS"
      );
    }
    if (pool.length === 0) {
      throw new AppError("No eligible questions found for this mode.", 400, "INSUFFICIENT_QUESTIONS");
    }

    const chosen = (parsed.randomizeQuestions ? secureShuffle(pool) : pool).slice(
      0,
      Math.min(parsed.questionCount, pool.length)
    );

    const now = new Date();
    const effectiveTime =
      parsed.mode === QuizMode.PRACTICE || parsed.mode === QuizMode.FLASHCARD
        ? 0
        : parsed.timeLimitSec;
    const expiresAt =
      effectiveTime > 0 ? new Date(now.getTime() + effectiveTime * 1000) : null;

    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        title: `Custom ${formatLabel(parsed.mode)} Quiz (${chosen.length} ${chosen.length === 1 ? "Question" : "Questions"})`,
        mode: parsed.mode,
        status: AttemptStatus.IN_PROGRESS,
        startedAt: now,
        expiresAt,
        livesRemaining: parsed.mode === QuizMode.SURVIVAL ? 3 : null,
        totalQuestions: chosen.length,
        configSnapshotJson: {
          passingPercent: parsed.passingPercent,
          negativeMarking: parsed.negativeMarking,
          partialMarking: parsed.partialMarking,
          allowHints: parsed.allowHints,
          showExplanations: parsed.showExplanations,
          rankedEligible:
            parsed.mode === QuizMode.CLASSIC || parsed.mode === QuizMode.SPEED,
          timeLimitSec: effectiveTime,
        },
        attemptQuestions: {
          create: chosen.map((q, idx) => {
            const rawOpts = Array.isArray(q.optionsJson)
              ? (q.optionsJson as unknown as RawOption[])
              : null;
            const opts = rawOpts && parsed.randomizeOptions ? secureShuffle(rawOpts) : rawOpts;
            return {
              questionId: q.id,
              questionVersion: q.version,
              orderIndex: idx,
              maxMarks: q.maxMarks,
              negativeMarks: q.negativeMarks,
              requiresManualGrade: q.questionType === QuestionType.DESCRIPTIVE,
              questionSnapshotJson: {
                code: q.code,
                categoryId: q.categoryId,
                categoryName: q.category.name,
                difficulty: q.difficulty,
                questionType: q.questionType,
                questionText: q.questionText,
                options: opts,
                correctAnswer: q.correctAnswerJson,
                acceptedAliases: q.acceptedAliasesJson,
                numericalTolerance: q.numericalTolerance,
                explanation: q.explanation,
                hint: parsed.allowHints ? q.hint : null,
                codeSnippet: q.codeSnippet,
                codeLanguage: q.codeLanguage,
                mathNotation: q.mathNotation,
              } as Prisma.InputJsonValue,
            };
          }),
        },
      },
    });

    return apiSuccess({ attemptId: attempt.id }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

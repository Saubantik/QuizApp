import { NextRequest } from "next/server";
import { AttemptStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { finalizeAttemptServerSide } from "@/lib/quiz-engine/finalize";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

interface QuestionSnapshot {
  code?: string;
  categoryId?: string;
  categoryName?: string;
  difficulty?: string;
  questionType: string;
  questionText: string;
  options?: Array<{ id: string; text: string }> | null;
  correctAnswer?: unknown;
  explanation?: string | null;
  hint?: string | null;
  codeSnippet?: string | null;
  codeLanguage?: string | null;
  mathNotation?: string | null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const user = await requireApiAuth();
    const { id } = await context.params;

    let attempt = await prisma.attempt.findUnique({
      where: { id },
      include: {
        attemptQuestions: { orderBy: { orderIndex: "asc" } },
        examination: { select: { id: true, title: true, allowReviewAfterPublish: true } },
      },
    });

    if (!attempt) throw new AppError("Attempt not found.", 404, "NOT_FOUND");
    if (attempt.userId !== user.id && user.role !== Role.ADMIN) {
      throw new AppError("You are not authorized to view this attempt.", 403, "FORBIDDEN");
    }

    // Server-authoritative expiration reconciliation on read
    if (
      attempt.status === AttemptStatus.IN_PROGRESS &&
      attempt.expiresAt &&
      attempt.expiresAt <= new Date()
    ) {
      await finalizeAttemptServerSide(attempt.id, true);
      attempt = await prisma.attempt.findUniqueOrThrow({
        where: { id },
        include: {
          attemptQuestions: { orderBy: { orderIndex: "asc" } },
          examination: { select: { id: true, title: true, allowReviewAfterPublish: true } },
        },
      });
    }

    const isInProgress = attempt.status === AttemptStatus.IN_PROGRESS;
    const isUnpublishedExam =
      Boolean(attempt.examinationId) &&
      attempt.publishedAt === null &&
      user.role !== Role.ADMIN;

    // Strict unpublished examination isolation: never leak score or answers before admin publishes
    if (!isInProgress && isUnpublishedExam) {
      return apiSuccess(
        {
          attempt: {
            id: attempt.id,
            title: attempt.title,
            mode: attempt.mode,
            status: attempt.status,
            submittedAt: attempt.submittedAt,
            totalQuestions: attempt.totalQuestions,
            answeredCount: attempt.answeredCount,
            resultsPendingPublication: true,
          },
          questions: [],
        },
        200,
        requestId
      );
    }

    const canRevealAnswers =
      !isInProgress &&
      (!attempt.examinationId ||
        (attempt.publishedAt !== null && (attempt.examination?.allowReviewAfterPublish ?? true)) ||
        user.role === Role.ADMIN);

    const remainingSeconds =
      isInProgress && attempt.expiresAt
        ? Math.max(0, Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000))
        : null;

    const sanitizedQuestions = attempt.attemptQuestions.map((aq) => {
      const snap = aq.questionSnapshotJson as unknown as QuestionSnapshot;
      return {
        id: aq.id,
        questionId: aq.questionId,
        orderIndex: aq.orderIndex,
        sectionName: aq.sectionName,
        code: snap.code,
        categoryName: snap.categoryName,
        difficulty: snap.difficulty,
        questionType: snap.questionType,
        questionText: snap.questionText,
        options: snap.options ?? null,
        hint: snap.hint ?? null,
        codeSnippet: snap.codeSnippet ?? null,
        codeLanguage: snap.codeLanguage ?? null,
        mathNotation: snap.mathNotation ?? null,
        maxMarks: Number(aq.maxMarks),
        negativeMarks: Number(aq.negativeMarks),
        selectedAnswer: aq.selectedAnswerJson,
        isFlagged: aq.isFlagged,
        timeSpentSec: aq.timeSpentSec,
        // Answers, correctness & explanations are ONLY included when permitted
        ...(canRevealAnswers
          ? {
              correctAnswer: snap.correctAnswer,
              explanation: snap.explanation,
              isCorrect: aq.isCorrect,
              marksAwarded: Number(aq.marksAwarded),
              examinerComment: aq.examinerComment,
            }
          : {}),
      };
    });

    return apiSuccess(
      {
        attempt: {
          id: attempt.id,
          title: attempt.title,
          mode: attempt.mode,
          status: attempt.status,
          startedAt: attempt.startedAt,
          expiresAt: attempt.expiresAt,
          submittedAt: attempt.submittedAt,
          publishedAt: attempt.publishedAt,
          remainingSeconds,
          totalQuestions: attempt.totalQuestions,
          answeredCount: attempt.answeredCount,
          correctCount: canRevealAnswers ? attempt.correctCount : null,
          incorrectCount: canRevealAnswers ? attempt.incorrectCount : null,
          skippedCount: canRevealAnswers ? attempt.skippedCount : null,
          rawScore: canRevealAnswers ? Number(attempt.rawScore) : null,
          maxScore: canRevealAnswers ? Number(attempt.maxScore) : null,
          percentage: canRevealAnswers ? Number(attempt.percentage) : null,
          accuracy: canRevealAnswers ? Number(attempt.accuracy) : null,
          passed: canRevealAnswers ? attempt.passed : null,
          grade: canRevealAnswers ? attempt.grade : null,
          timeSpentSec: attempt.timeSpentSec,
          xpAwarded: attempt.xpAwarded,
          livesRemaining: attempt.livesRemaining,
          config: attempt.configSnapshotJson,
          resultsPendingPublication: false,
        },
        questions: sanitizedQuestions,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

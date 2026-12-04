import { NextRequest } from "next/server";
import { AttemptStatus, Prisma, QuestionType, QuizMode } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { gradeSingleQuestion } from "@/lib/scoring/engine";
import { finalizeAttemptServerSide } from "@/lib/quiz-engine/finalize";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

interface SnapshotAnswerCheck {
  questionType: QuestionType;
  correctAnswer: unknown;
  acceptedAliases?: string[] | null;
  numericalTolerance?: number | null;
  explanation?: string | null;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const body = await req.json();

    const attempt = await prisma.attempt.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        mode: true,
        examinationId: true,
        status: true,
        expiresAt: true,
        livesRemaining: true,
      },
    });

    if (!attempt) throw new AppError("Attempt not found.", 404, "NOT_FOUND");
    if (attempt.userId !== user.id) throw new AppError("Forbidden.", 403, "FORBIDDEN");
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new AppError("This attempt has already been submitted.", 400, "ALREADY_SUBMITTED");
    }
    if (attempt.expiresAt && attempt.expiresAt <= new Date()) {
      await finalizeAttemptServerSide(attempt.id, true);
      throw new AppError("Time has expired — your attempt has been finalized.", 400, "ATTEMPT_EXPIRED");
    }

    const attemptQuestionId = String(body.attemptQuestionId ?? "");
    const aq = await prisma.attemptQuestion.findFirst({
      where: { id: attemptQuestionId, attemptId: id },
    });
    if (!aq) throw new AppError("Question not found in attempt.", 404, "NOT_FOUND");

    await prisma.attemptQuestion.update({
      where: { id: aq.id },
      data: {
        ...(body.selectedAnswer !== undefined
          ? {
              selectedAnswerJson:
                body.selectedAnswer === null
                  ? Prisma.JsonNull
                  : (body.selectedAnswer as Prisma.InputJsonValue),
              answeredAt: body.selectedAnswer === null ? null : new Date(),
            }
          : {}),
        ...(typeof body.isFlagged === "boolean" ? { isFlagged: body.isFlagged } : {}),
        ...(typeof body.timeSpentSec === "number" && body.timeSpentSec >= 0
          ? { timeSpentSec: Math.min(7200, Math.floor(body.timeSpentSec)) }
          : {}),
      },
    });

    if (typeof body.focusLossIncrement === "number" && body.focusLossIncrement > 0) {
      await prisma.attempt.update({
        where: { id },
        data: { focusLossCount: { increment: 1 } },
      });
    }

    // Practice Mode immediate feedback (strictly prohibited during formal examinations)
    let practiceFeedback: { isCorrect: boolean | null; explanation: string | null } | undefined;
    if (
      body.checkAnswer === true &&
      attempt.mode === QuizMode.PRACTICE &&
      !attempt.examinationId &&
      body.selectedAnswer !== undefined
    ) {
      const snap = aq.questionSnapshotJson as unknown as SnapshotAnswerCheck;
      const graded = gradeSingleQuestion({
        questionType: snap.questionType,
        correctAnswer: snap.correctAnswer,
        selectedAnswer: body.selectedAnswer,
        acceptedAliases: snap.acceptedAliases,
        numericalTolerance: snap.numericalTolerance,
        maxMarks: Number(aq.maxMarks),
        negativeMarks: 0,
        applyNegativeMarking: false,
        allowPartialMarking: false,
      });
      practiceFeedback = {
        isCorrect: graded.isCorrect,
        explanation: snap.explanation ?? null,
      };
    }

    // Survival Mode server-side lives enforcement
    let livesRemaining = attempt.livesRemaining;
    let survivalEnded = false;
    if (
      attempt.mode === QuizMode.SURVIVAL &&
      !attempt.examinationId &&
      body.selectedAnswer !== undefined &&
      aq.answeredAt === null
    ) {
      const snap = aq.questionSnapshotJson as unknown as SnapshotAnswerCheck;
      const graded = gradeSingleQuestion({
        questionType: snap.questionType,
        correctAnswer: snap.correctAnswer,
        selectedAnswer: body.selectedAnswer,
        acceptedAliases: snap.acceptedAliases,
        numericalTolerance: snap.numericalTolerance,
        maxMarks: Number(aq.maxMarks),
        negativeMarks: 0,
        applyNegativeMarking: false,
        allowPartialMarking: false,
      });
      if (graded.isCorrect === false && livesRemaining !== null) {
        livesRemaining = Math.max(0, livesRemaining - 1);
        await prisma.attempt.update({
          where: { id: attempt.id },
          data: { livesRemaining },
        });
        if (livesRemaining <= 0) {
          await finalizeAttemptServerSide(attempt.id, false);
          survivalEnded = true;
        }
      }
    }

    return apiSuccess(
      {
        saved: true,
        ...(practiceFeedback ? { practiceFeedback } : {}),
        ...(livesRemaining !== null ? { livesRemaining } : {}),
        ...(survivalEnded ? { survivalEnded: true } : {}),
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

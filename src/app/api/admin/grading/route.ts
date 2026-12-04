import { NextRequest } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { manualGradeSchema } from "@/lib/validation/schemas";
import { summarizeAttempt } from "@/lib/scoring/engine";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const pendingItems = await prisma.attemptQuestion.findMany({
      where: {
        requiresManualGrade: true,
        attempt: { status: { in: [AttemptStatus.PENDING_GRADING, AttemptStatus.SUBMITTED, AttemptStatus.GRADED] } },
      },
      orderBy: [{ gradedAt: "asc" }, { answeredAt: "desc" }],
      take: 100,
      include: {
        attempt: {
          select: {
            id: true,
            title: true,
            status: true,
            examinationId: true,
            user: { select: { fullName: true, username: true } },
          },
        },
      },
    });
    return apiSuccess({ items: pendingItems }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const parsed = manualGradeSchema.parse(body);

    const item = await prisma.attemptQuestion.findUnique({
      where: { id: parsed.attemptQuestionId },
      include: {
        attempt: {
          include: {
            examination: { select: { passingMarks: true, totalMarks: true } },
            quiz: { select: { passingPercent: true } },
            attemptQuestions: true,
          },
        },
      },
    });

    if (!item) throw new AppError("Attempt question not found.", 404, "NOT_FOUND");
    const maxMarks = Number(item.maxMarks);
    if (parsed.marks > maxMarks) {
      throw new AppError(`Marks cannot exceed maximum marks (${maxMarks}).`, 400, "MARKS_EXCEED_MAX");
    }

    const previousMarks = Number(item.marksAwarded);
    const isCorrection = item.gradedAt !== null;

    await prisma.$transaction(async (tx) => {
      await tx.attemptQuestion.update({
        where: { id: item.id },
        data: {
          manualScore: parsed.marks,
          marksAwarded: parsed.marks,
          isCorrect: parsed.marks >= maxMarks * 0.5,
          examinerComment: parsed.comment ?? null,
          gradedById: admin.id,
          gradedAt: new Date(),
        },
      });

      if (isCorrection) {
        await tx.gradeCorrection.create({
          data: {
            attemptQuestionId: item.id,
            previousMarks,
            newMarks: parsed.marks,
            reason: parsed.reason ?? "Examiner grade adjustment",
            correctedById: admin.id,
          },
        });
      }

      // Recalculate attempt totals consistently
      const allQs = await tx.attemptQuestion.findMany({
        where: { attemptId: item.attemptId },
      });

      const passingPercent = item.attempt.examination
        ? Number(item.attempt.examination.totalMarks) > 0
          ? (Number(item.attempt.examination.passingMarks) /
              Number(item.attempt.examination.totalMarks)) *
            100
          : 50
        : (item.attempt.quiz?.passingPercent ?? 60);

      const summary = summarizeAttempt(
        allQs.map((q) => ({
          answered: q.selectedAnswerJson !== null,
          requiresManualGrade: q.requiresManualGrade,
          isCorrect: q.isCorrect,
          marksAwarded: Number(q.marksAwarded),
          maxMarks: Number(q.maxMarks),
          manuallyGraded: q.gradedAt !== null,
        })),
        passingPercent
      );

      await tx.attempt.update({
        where: { id: item.attemptId },
        data: {
          correctCount: summary.correctCount,
          incorrectCount: summary.incorrectCount,
          rawScore: summary.rawScore,
          maxScore: summary.maxScore,
          percentage: summary.percentage,
          accuracy: summary.accuracy,
          passed: summary.passed,
          grade: summary.grade,
          gradedAt: summary.hasPendingManualGrading ? null : new Date(),
          status: summary.hasPendingManualGrading
            ? AttemptStatus.PENDING_GRADING
            : item.attempt.publishedAt
              ? AttemptStatus.PUBLISHED
              : AttemptStatus.GRADED,
        },
      });
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: isCorrection ? "GRADE_CORRECTED" : "MANUAL_GRADE_RECORDED",
      resource: "AttemptQuestion",
      resourceId: item.id,
      requestId,
      previous: { marksAwarded: previousMarks },
      next: { marksAwarded: parsed.marks, comment: parsed.comment },
      reason: parsed.reason ?? null,
      ipAddress,
    });

    return apiSuccess({ graded: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

import { NextRequest } from "next/server";
import { Difficulty, Prisma, PublicationStatus, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { id } = await context.params;
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) throw new AppError("Question not found.", 404, "NOT_FOUND");

    const nextVersion = existing.version + 1;

    const updated = await prisma.$transaction(async (tx) => {
      const q = await tx.question.update({
        where: { id },
        data: {
          ...(typeof body.questionText === "string" ? { questionText: body.questionText.trim() } : {}),
          ...(body.difficulty && Object.values(Difficulty).includes(body.difficulty)
            ? { difficulty: body.difficulty }
            : {}),
          ...(body.options !== undefined ? { optionsJson: body.options as Prisma.InputJsonValue } : {}),
          ...(body.correctAnswer !== undefined
            ? { correctAnswerJson: body.correctAnswer as Prisma.InputJsonValue }
            : {}),
          ...(typeof body.explanation === "string" ? { explanation: body.explanation.trim() } : {}),
          ...(typeof body.hint === "string" ? { hint: body.hint.trim() || null } : {}),
          ...(body.publicationStatus &&
          Object.values(PublicationStatus).includes(body.publicationStatus)
            ? {
                publicationStatus: body.publicationStatus,
                archivedAt: body.publicationStatus === "ARCHIVED" ? new Date() : null,
              }
            : {}),
          ...(body.reviewStatus && Object.values(ReviewStatus).includes(body.reviewStatus)
            ? { reviewStatus: body.reviewStatus, reviewerId: admin.id }
            : {}),
          version: nextVersion,
        },
      });

      await tx.questionVersion.create({
        data: {
          questionId: id,
          version: nextVersion,
          snapshotJson: {
            questionText: q.questionText,
            optionsJson: q.optionsJson,
            correctAnswerJson: q.correctAnswerJson,
            explanation: q.explanation,
          },
          editedById: admin.id,
          changeNote: typeof body.changeNote === "string" ? body.changeNote : "Updated by admin",
        },
      });

      return q;
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "QUESTION_UPDATED",
      resource: "Question",
      resourceId: id,
      requestId,
      previous: { version: existing.version, publicationStatus: existing.publicationStatus },
      next: { version: updated.version, publicationStatus: updated.publicationStatus },
      ipAddress,
    });

    return apiSuccess({ question: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

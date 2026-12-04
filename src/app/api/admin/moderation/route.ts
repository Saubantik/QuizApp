import { NextRequest } from "next/server";
import { ModerationStatus, PublicationStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const [reports, communityQuizzes] = await Promise.all([
      prisma.questionReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          question: { select: { code: true, questionText: true } },
          reporter: { select: { username: true } },
        },
      }),
      prisma.quiz.findMany({
        where: { isCommunity: true },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          creator: { select: { username: true } },
          category: { select: { name: true } },
        },
      }),
    ]);
    return apiSuccess({ reports, communityQuizzes }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function PATCH(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const id = String(body.id ?? "");
    const status = body.status as ModerationStatus;

    if (body.targetType === "COMMUNITY_QUIZ") {
      const updatedQuiz = await prisma.quiz.update({
        where: { id },
        data: {
          moderationStatus: status,
          publicationStatus:
            status === ModerationStatus.APPROVED
              ? PublicationStatus.PUBLISHED
              : PublicationStatus.UNPUBLISHED,
        },
      });
      await recordAuditLog({
        actorId: admin.id,
        actorRole: admin.role,
        action: "COMMUNITY_QUIZ_MODERATED",
        resource: "Quiz",
        resourceId: id,
        requestId,
        next: { moderationStatus: status, publicationStatus: updatedQuiz.publicationStatus },
        ipAddress,
      });
      return apiSuccess({ quiz: updatedQuiz }, 200, requestId);
    }

    const moderationNote = typeof body.moderationNote === "string" ? body.moderationNote : null;
    const updated = await prisma.questionReport.update({
      where: { id },
      data: { status, moderationNote, resolvedById: admin.id },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "MODERATION_REPORT_UPDATED",
      resource: "QuestionReport",
      resourceId: id,
      requestId,
      next: { status, moderationNote },
      ipAddress,
    });

    return apiSuccess({ report: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

import { NextRequest } from "next/server";
import { AttemptStatus, ExaminationStatus, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { generateShortCode } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { id } = await context.params;
    const { ipAddress } = await getClientMetadata();

    const exam = await prisma.examination.findUnique({ where: { id } });
    if (!exam) throw new AppError("Examination not found.", 404, "NOT_FOUND");

    // Check if any descriptive answers are still ungraded
    const pendingManual = await prisma.attemptQuestion.count({
      where: {
        attempt: { examinationId: id, status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.PENDING_GRADING] } },
        requiresManualGrade: true,
        gradedAt: null,
      },
    });

    if (pendingManual > 0) {
      throw new AppError(
        `Cannot publish results yet: ${pendingManual} descriptive response(s) are still awaiting manual grading.`,
        400,
        "PENDING_MANUAL_GRADING"
      );
    }

    const now = new Date();
    const attempts = await prisma.attempt.findMany({
      where: {
        examinationId: id,
        status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED, AttemptStatus.PENDING_GRADING, AttemptStatus.EXPIRED] },
      },
      include: { user: { select: { id: true, fullName: true } } },
    });

    const template = await prisma.certificateTemplate.findFirst({
      where: { isActive: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.examination.update({
        where: { id },
        data: {
          status: ExaminationStatus.RESULTS_PUBLISHED,
          resultsPublishedAt: now,
        },
      });

      for (const att of attempts) {
        await tx.attempt.update({
          where: { id: att.id },
          data: {
            status: AttemptStatus.PUBLISHED,
            publishedAt: now,
          },
        });

        await tx.notification.upsert({
          where: { dedupeKey: `exam-published-${id}-${att.userId}` },
          update: {},
          create: {
            userId: att.userId,
            type: NotificationType.EXAM_RESULT,
            title: "Examination Results Published",
            message: `Results for "${exam.title}" are now available to view.`,
            linkUrl: `/user/results/${att.id}`,
            dedupeKey: `exam-published-${id}-${att.userId}`,
          },
        });

        if (exam.certificateEligible && att.passed) {
          const existingCert = await tx.certificate.findFirst({
            where: { userId: att.userId, attemptId: att.id },
          });
          if (!existingCert) {
            await tx.certificate.create({
              data: {
                verificationCode: generateShortCode("CERT", 8),
                userId: att.userId,
                templateId: template?.id ?? null,
                attemptId: att.id,
                recipientName: att.user.fullName,
                assessmentTitle: exam.title,
                scoreText: `${Number(att.percentage).toFixed(1)}% (${att.grade ?? "PASS"})`,
              },
            });
          }
        }

        // Unlock EXAM_EXCELLENCE achievement for >= 85% published examination scores
        if (att.passed && Number(att.percentage) >= 85) {
          const examAch = await tx.achievement.findUnique({ where: { code: "EXAM_EXCELLENCE" } });
          if (examAch) {
            const already = await tx.userAchievement.findUnique({
              where: { userId_achievementId: { userId: att.userId, achievementId: examAch.id } },
            });
            if (!already) {
              await tx.userAchievement.create({
                data: { userId: att.userId, achievementId: examAch.id },
              });
              await tx.user.update({
                where: { id: att.userId },
                data: { xp: { increment: examAch.xpReward } },
              });
            }
          }
        }
      }
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "EXAMINATION_RESULTS_PUBLISHED",
      resource: "Examination",
      resourceId: id,
      requestId,
      next: { publishedAttempts: attempts.length },
      ipAddress,
    });

    return apiSuccess({ publishedAttempts: attempts.length }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

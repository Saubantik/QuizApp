import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { quizSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const quizzes = await prisma.quiz.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { name: true } },
        _count: { select: { attempts: true, quizQuestions: true } },
      },
    });
    return apiSuccess({ quizzes }, 200, requestId);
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
    const parsed = quizSchema.parse(body);

    const slug = `${slugify(parsed.title)}-${Date.now().toString(36).slice(-4)}`;

    const quiz = await prisma.quiz.create({
      data: {
        slug,
        title: parsed.title,
        description: parsed.description ?? null,
        instructions: parsed.instructions ?? null,
        categoryId: parsed.categoryId || null,
        difficulty: parsed.difficulty ?? null,
        mode: parsed.mode,
        isOfficial: true,
        isPublic: parsed.isPublic,
        publicationStatus: parsed.publicationStatus,
        questionCount: parsed.questionCount,
        timeLimitSec: parsed.timeLimitSec,
        perQuestionSec: parsed.perQuestionSec ?? null,
        passingPercent: parsed.passingPercent,
        negativeMarking: parsed.negativeMarking,
        partialMarking: parsed.partialMarking,
        randomizeQuestions: parsed.randomizeQuestions,
        randomizeOptions: parsed.randomizeOptions,
        allowHints: parsed.allowHints,
        showExplanations: parsed.showExplanations,
        maxAttempts: parsed.maxAttempts ?? null,
        rankedEligible: parsed.rankedEligible,
        creatorId: admin.id,
        ...(parsed.questionIds && parsed.questionIds.length > 0
          ? {
              quizQuestions: {
                create: parsed.questionIds.map((qId, idx) => ({
                  questionId: qId,
                  orderIndex: idx,
                })),
              },
            }
          : {}),
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "QUIZ_CREATED",
      resource: "Quiz",
      resourceId: quiz.id,
      requestId,
      next: { title: quiz.title, publicationStatus: quiz.publicationStatus },
      ipAddress,
    });

    return apiSuccess({ quiz }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

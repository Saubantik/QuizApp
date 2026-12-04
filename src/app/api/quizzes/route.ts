import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const quizzes = await prisma.quiz.findMany({
      where: {
        publicationStatus: "PUBLISHED",
        isPublic: true,
        moderationStatus: "APPROVED",
      },
      orderBy: [{ isOfficial: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { attempts: true } },
      },
    });
    return apiSuccess({ quizzes }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

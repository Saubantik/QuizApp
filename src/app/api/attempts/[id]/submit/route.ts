import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { finalizeAttemptServerSide } from "@/lib/quiz-engine/finalize";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { id } = await context.params;

    const attempt = await prisma.attempt.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!attempt) throw new AppError("Attempt not found.", 404, "NOT_FOUND");
    if (attempt.userId !== user.id) throw new AppError("Forbidden.", 403, "FORBIDDEN");

    const finalized = await finalizeAttemptServerSide(id, false);
    return apiSuccess(
      {
        attemptId: finalized.id,
        status: finalized.status,
        resultsPendingPublication:
          Boolean(finalized.examinationId) && finalized.publishedAt === null,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

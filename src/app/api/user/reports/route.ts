import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const questionId = String(body.questionId ?? "");
    const reason = String(body.reason ?? "").trim();
    const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) : null;

    if (!questionId || reason.length < 3) {
      throw new AppError("Question ID and a reason are required.", 400, "VALIDATION_ERROR");
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true },
    });
    if (!question) throw new AppError("Question not found.", 404, "NOT_FOUND");

    const report = await prisma.questionReport.create({
      data: {
        questionId,
        reporterId: user.id,
        reason: reason.slice(0, 200),
        details,
      },
      select: { id: true, status: true },
    });

    return apiSuccess({ report }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

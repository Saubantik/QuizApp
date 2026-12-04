import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const bookmarks = await prisma.quizBookmark.findMany({
      where: { userId: user.id },
      select: { quizId: true, createdAt: true },
    });
    return apiSuccess({ quizIds: bookmarks.map((b) => b.quizId) }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const quizId = String(body.quizId ?? "");
    if (!quizId) throw new AppError("quizId is required.", 400, "VALIDATION_ERROR");

    const existing = await prisma.quizBookmark.findUnique({
      where: { userId_quizId: { userId: user.id, quizId } },
    });

    if (existing) {
      await prisma.quizBookmark.delete({ where: { id: existing.id } });
      return apiSuccess({ bookmarked: false }, 200, requestId);
    }

    await prisma.quizBookmark.create({
      data: { userId: user.id, quizId },
    });
    return apiSuccess({ bookmarked: true }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

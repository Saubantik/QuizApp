import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const goals = await prisma.learningGoal.findMany({
      where: { userId: user.id },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    });
    return apiSuccess({ goals }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const goalType = String(body.goalType ?? "WEEKLY_QUIZZES");
    const targetValue = Math.max(1, Math.min(1000, Number(body.targetValue ?? 5)));
    const period = String(body.period ?? "WEEKLY");

    if (title.length < 3) {
      throw new AppError("Goal title must be at least 3 characters.", 400, "VALIDATION_ERROR");
    }

    const goal = await prisma.learningGoal.create({
      data: {
        userId: user.id,
        title,
        goalType,
        targetValue,
        period,
      },
    });
    return apiSuccess({ goal }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function PATCH(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const id = String(body.id ?? "");
    const completed = Boolean(body.completed);

    await prisma.learningGoal.updateMany({
      where: { id, userId: user.id },
      data: {
        isActive: !completed,
        completedAt: completed ? new Date() : null,
      },
    });
    return apiSuccess({ updated: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

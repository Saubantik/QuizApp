import { NextRequest } from "next/server";
import { Difficulty, ModerationStatus, PublicationStatus, QuizMode } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { slugify } from "@/lib/utils";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const quizzes = await prisma.quiz.findMany({
      where: { creatorId: user.id, isCommunity: true },
      orderBy: { createdAt: "desc" },
      include: { category: { select: { name: true } } },
    });
    return apiSuccess({ quizzes }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const setting = await prisma.platformSetting.findUnique({
      where: { key: "community_quizzes_enabled" },
    });
    if (setting && setting.valueJson === false) {
      throw new AppError("Community quizzes are currently disabled by the administrator.", 403, "DISABLED");
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "").trim();
    const categoryId = body.categoryId ? String(body.categoryId) : null;
    const difficulty =
      body.difficulty && Object.values(Difficulty).includes(body.difficulty as Difficulty)
        ? (body.difficulty as Difficulty)
        : Difficulty.MEDIUM;
    const questionCount = Math.min(30, Math.max(3, Number(body.questionCount ?? 10)));
    const timeLimitSec = Math.min(3600, Math.max(60, Number(body.timeLimitSec ?? 600)));

    if (title.length < 3) {
      throw new AppError("Quiz title must be at least 3 characters.", 400, "VALIDATION_ERROR");
    }

    const slug = `community-${slugify(title)}-${Date.now().toString(36).slice(-4)}`;
    // Community quizzes ALWAYS start as DRAFT + PENDING moderation and isOfficial=false
    const quiz = await prisma.quiz.create({
      data: {
        slug,
        title,
        description: description || null,
        categoryId,
        difficulty,
        mode: QuizMode.CLASSIC,
        isOfficial: false,
        isCommunity: true,
        isPublic: true,
        publicationStatus: PublicationStatus.DRAFT,
        moderationStatus: ModerationStatus.PENDING,
        questionCount,
        timeLimitSec,
        rankedEligible: false,
        creatorId: user.id,
      },
    });

    return apiSuccess({ quiz }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

import { NextRequest } from "next/server";
import { Difficulty, Prisma, PublicationStatus, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireApiAuth();
    const { searchParams } = new URL(req.url);
    const categoryIds = searchParams.get("categoryIds")?.split(",").filter(Boolean) ?? [];
    const difficulty = searchParams.get("difficulty") as Difficulty | null;
    const questionTypes = searchParams
      .get("questionTypes")
      ?.split(",")
      .filter((t): t is QuestionType => Object.values(QuestionType).includes(t as QuestionType)) ?? [];

    const where: Prisma.QuestionWhereInput = {
      publicationStatus: PublicationStatus.PUBLISHED,
      reviewStatus: "APPROVED",
      ...(categoryIds.length > 0 ? { categoryId: { in: categoryIds } } : {}),
      ...(difficulty && Object.values(Difficulty).includes(difficulty) ? { difficulty } : {}),
      ...(questionTypes.length > 0 ? { questionType: { in: questionTypes } } : {}),
    };

    const availableCount = await prisma.question.count({ where });
    return apiSuccess({ availableCount }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

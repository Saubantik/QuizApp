import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();

    const [attempts, masteries] = await Promise.all([
      prisma.attempt.findMany({
        where: {
          userId: user.id,
          status: { in: ["GRADED", "PUBLISHED"] },
          OR: [{ examinationId: null }, { publishedAt: { not: null } }],
        },
        orderBy: { submittedAt: "asc" },
        take: 60,
        select: {
          id: true,
          title: true,
          percentage: true,
          accuracy: true,
          correctCount: true,
          incorrectCount: true,
          skippedCount: true,
          timeSpentSec: true,
          submittedAt: true,
        },
      }),
      prisma.topicMastery.findMany({
        where: { userId: user.id },
        orderBy: { accuracy: "desc" },
        include: { category: { select: { name: true } } },
      }),
    ]);

    const progression = attempts.map((a, idx) => ({
      index: idx + 1,
      label: a.submittedAt ? a.submittedAt.toISOString().slice(5, 10) : `#${idx + 1}`,
      title: a.title,
      score: Number(a.percentage),
      accuracy: Number(a.accuracy),
    }));

    const avgScore =
      progression.length > 0
        ? Math.round(
            (progression.reduce((s, p) => s + p.score, 0) / progression.length) * 10
          ) / 10
        : 0;

    const categoryBreakdown = masteries.map((m) => ({
      category: m.category.name,
      accuracy: Number(m.accuracy),
      answered: m.totalAnswered,
      correct: m.totalCorrect,
      masteryLevel: m.masteryLevel,
    }));

    return apiSuccess(
      {
        totalCompleted: attempts.length,
        avgScore,
        progression,
        categoryBreakdown,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

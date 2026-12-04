import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const currentUser = await requireApiAuth();

    const leaders = await prisma.user.findMany({
      where: { role: "USER", status: "ACTIVE" },
      orderBy: [{ rankingPoints: "desc" }, { xp: "desc" }, { createdAt: "asc" }],
      take: 50,
      select: {
        id: true,
        username: true,
        fullName: true,
        level: true,
        xp: true,
        rankingPoints: true,
        currentStreak: true,
        _count: {
          select: {
            attempts: { where: { status: { in: ["GRADED", "PUBLISHED"] } } },
          },
        },
      },
    });

    const ranked = leaders.map((u, idx) => ({
      rank: idx + 1,
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      level: u.level,
      xp: u.xp,
      rankingPoints: u.rankingPoints,
      currentStreak: u.currentStreak,
      completedQuizzes: u._count.attempts,
      isCurrentUser: u.id === currentUser.id,
    }));

    return apiSuccess({ leaderboard: ranked }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

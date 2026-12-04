import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, createRequestId } from "@/lib/api-response";

/**
 * Privacy-compliant personal data export (excludes passwordHash, TOTP secrets, and unpublished exam answers).
 */
export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();

    const [profile, attempts, masteries, goals, studyPlan, certificates, achievements] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: {
            fullName: true,
            username: true,
            email: true,
            bio: true,
            timezone: true,
            xp: true,
            level: true,
            rankingPoints: true,
            currentStreak: true,
            longestStreak: true,
            createdAt: true,
          },
        }),
        prisma.attempt.findMany({
          where: {
            userId: user.id,
            OR: [{ examinationId: null }, { publishedAt: { not: null } }],
          },
          orderBy: { createdAt: "desc" },
          select: {
            title: true,
            mode: true,
            status: true,
            percentage: true,
            accuracy: true,
            passed: true,
            grade: true,
            submittedAt: true,
          },
        }),
        prisma.topicMastery.findMany({
          where: { userId: user.id },
          include: { category: { select: { name: true } } },
        }),
        prisma.learningGoal.findMany({ where: { userId: user.id } }),
        prisma.studyPlanItem.findMany({ where: { userId: user.id } }),
        prisma.certificate.findMany({
          where: { userId: user.id },
          select: {
            verificationCode: true,
            assessmentTitle: true,
            scoreText: true,
            issuedAt: true,
            revokedAt: true,
          },
        }),
        prisma.userAchievement.findMany({
          where: { userId: user.id },
          include: { achievement: { select: { name: true, description: true } } },
        }),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      application: "QuizApp",
      profile,
      attempts,
      topicMasteries: masteries.map((m) => ({
        category: m.category.name,
        accuracy: Number(m.accuracy),
        totalAnswered: m.totalAnswered,
        masteryLevel: m.masteryLevel,
      })),
      learningGoals: goals,
      studyPlan,
      certificates,
      achievements: achievements.map((a) => ({
        name: a.achievement.name,
        unlockedAt: a.unlockedAt,
      })),
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="quizapp-personal-data.json"',
      },
    });
  } catch (error) {
    return apiError(error, requestId);
  }
}

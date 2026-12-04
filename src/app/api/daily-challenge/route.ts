import { AttemptStatus, PublicationStatus, QuizMode } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { secureShuffle } from "@/lib/quiz-engine/selection";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getOrCreateTodayChallenge() {
  const today = getTodayUtcKey();
  const existing = await prisma.dailyChallenge.findUnique({
    where: { challengeDate: today },
    include: { quiz: { select: { id: true, title: true, questionCount: true, timeLimitSec: true } } },
  });
  if (existing) return existing;

  // Deterministic rotation across published official quizzes so all learners get equivalent conditions
  const officialQuizzes = await prisma.quiz.findMany({
    where: { isOfficial: true, publicationStatus: PublicationStatus.PUBLISHED },
    orderBy: { slug: "asc" },
    select: { id: true, title: true, questionCount: true, timeLimitSec: true },
  });
  if (officialQuizzes.length === 0) return null;

  const dayNum = Math.floor(Date.now() / 86400000);
  const chosen = officialQuizzes[dayNum % officialQuizzes.length]!;

  return prisma.dailyChallenge.upsert({
    where: { challengeDate: today },
    update: {},
    create: {
      challengeDate: today,
      title: `Daily Challenge (${today}): ${chosen.title}`,
      description: "Complete today's featured challenge under equal conditions for +100 bonus XP.",
      quizId: chosen.id,
      xpReward: 100,
      isPublished: true,
    },
    include: { quiz: { select: { id: true, title: true, questionCount: true, timeLimitSec: true } } },
  });
}

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const challenge = await getOrCreateTodayChallenge();
    if (!challenge) {
      return apiSuccess({ challenge: null, userAttempt: null }, 200, requestId);
    }

    const userAttempt = await prisma.attempt.findFirst({
      where: { userId: user.id, dailyChallengeId: challenge.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, percentage: true, passed: true },
    });

    return apiSuccess({ challenge, userAttempt }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const challenge = await getOrCreateTodayChallenge();
    if (!challenge) {
      throw new AppError("No daily challenge available today.", 404, "NO_DAILY_CHALLENGE");
    }

    // Prevent repeated claims of today's daily challenge
    const existingAttempt = await prisma.attempt.findFirst({
      where: { userId: user.id, dailyChallengeId: challenge.id },
      select: { id: true, status: true },
    });
    if (existingAttempt) {
      return apiSuccess(
        {
          attemptId: existingAttempt.id,
          alreadyStarted: true,
          status: existingAttempt.status,
        },
        200,
        requestId
      );
    }

    const pool = await prisma.question.findMany({
      where: { publicationStatus: PublicationStatus.PUBLISHED, reviewStatus: "APPROVED", questionType: "SINGLE_CHOICE" },
      include: { category: { select: { id: true, name: true } } },
      take: 60,
    });
    const chosen = secureShuffle(pool).slice(0, Math.min(challenge.quiz.questionCount, 10));
    if (chosen.length === 0) {
      throw new AppError("No eligible questions available for daily challenge.", 400, "INSUFFICIENT_POOL");
    }

    const now = new Date();
    const timeLimitSec = challenge.quiz.timeLimitSec || 480;
    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        quizId: challenge.quizId,
        dailyChallengeId: challenge.id,
        title: challenge.title,
        mode: QuizMode.DAILY_CHALLENGE,
        status: AttemptStatus.IN_PROGRESS,
        startedAt: now,
        expiresAt: new Date(now.getTime() + timeLimitSec * 1000),
        totalQuestions: chosen.length,
        configSnapshotJson: {
          passingPercent: 60,
          negativeMarking: false,
          partialMarking: false,
          allowHints: false,
          showExplanations: true,
          rankedEligible: true,
          timeLimitSec,
        },
        attemptQuestions: {
          create: chosen.map((q, idx) => ({
            questionId: q.id,
            questionVersion: q.version,
            orderIndex: idx,
            maxMarks: q.maxMarks,
            negativeMarks: 0,
            questionSnapshotJson: {
              code: q.code,
              categoryId: q.categoryId,
              categoryName: q.category.name,
              difficulty: q.difficulty,
              questionType: q.questionType,
              questionText: q.questionText,
              options: q.optionsJson,
              correctAnswer: q.correctAnswerJson,
              explanation: q.explanation,
              codeSnippet: q.codeSnippet,
              mathNotation: q.mathNotation,
            },
          })),
        },
      },
    });

    return apiSuccess({ attemptId: attempt.id, alreadyStarted: false }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

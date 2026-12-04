import { AttemptStatus, NotificationType, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  calculateRewards,
  gradeSingleQuestion,
  summarizeAttempt,
} from "@/lib/scoring/engine";
import { computeMasteryLevel } from "@/lib/quiz-engine/selection";
import { computeLevelFromXp, generateShortCode } from "@/lib/utils";

interface SnapshotData {
  categoryId?: string;
  questionType: QuestionType;
  correctAnswer: unknown;
  acceptedAliases?: string[] | null;
  numericalTolerance?: number | null;
}

interface ConfigSnapshot {
  passingPercent?: number;
  passingMarks?: number;
  totalMarks?: number;
  negativeMarking?: boolean;
  partialMarking?: boolean;
  rankedEligible?: boolean;
  timeLimitSec?: number;
}

/**
 * Concurrency-safe, idempotent server-side attempt finalizer.
 * Evaluates answers exclusively from stored snapshots and updates XP, Mastery, Achievements & Certificates.
 */
export async function finalizeAttemptServerSide(
  attemptId: string,
  expiredByTimer: boolean
) {
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.attempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: {
        attemptQuestions: { orderBy: { orderIndex: "asc" } },
        user: {
          select: {
            id: true,
            fullName: true,
            xp: true,
            rankingPoints: true,
            currentStreak: true,
            longestStreak: true,
            lastActivityDate: true,
          },
        },
      },
    });

    // Idempotency guard: if already finalized, return without duplicating XP or records
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return attempt;
    }

    const config = (attempt.configSnapshotJson ?? {}) as ConfigSnapshot;
    const applyNeg = Boolean(config.negativeMarking);
    const allowPartial = Boolean(config.partialMarking);

    const gradedItems: Array<{
      id: string;
      categoryId?: string;
      answered: boolean;
      requiresManualGrade: boolean;
      isCorrect: boolean | null;
      marksAwarded: number;
      maxMarks: number;
    }> = [];

    for (const aq of attempt.attemptQuestions) {
      const snap = aq.questionSnapshotJson as unknown as SnapshotData;
      const result = gradeSingleQuestion({
        questionType: snap.questionType,
        correctAnswer: snap.correctAnswer,
        selectedAnswer: aq.selectedAnswerJson,
        acceptedAliases: snap.acceptedAliases,
        numericalTolerance: snap.numericalTolerance,
        maxMarks: Number(aq.maxMarks),
        negativeMarks: Number(aq.negativeMarks),
        applyNegativeMarking: applyNeg,
        allowPartialMarking: allowPartial,
      });

      await tx.attemptQuestion.update({
        where: { id: aq.id },
        data: {
          isCorrect: result.isCorrect,
          marksAwarded: result.marksAwarded,
          requiresManualGrade: result.requiresManualGrade,
        },
      });

      gradedItems.push({
        id: aq.id,
        categoryId: snap.categoryId,
        answered: result.answered,
        requiresManualGrade: result.requiresManualGrade,
        isCorrect: result.isCorrect,
        marksAwarded: result.marksAwarded,
        maxMarks: Number(aq.maxMarks),
      });
    }

    const passingPercent =
      config.passingMarks !== undefined && config.totalMarks && config.totalMarks > 0
        ? (config.passingMarks / config.totalMarks) * 100
        : (config.passingPercent ?? 60);

    const summary = summarizeAttempt(gradedItems, passingPercent);
    const now = new Date();
    const timeSpentSec = Math.max(
      1,
      Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000)
    );

    const isExam = Boolean(attempt.examinationId);
    const nextStatus = summary.hasPendingManualGrading
      ? AttemptStatus.PENDING_GRADING
      : isExam
        ? expiredByTimer
          ? AttemptStatus.EXPIRED
          : AttemptStatus.GRADED
        : AttemptStatus.PUBLISHED;

    const rewards = calculateRewards({
      mode: attempt.mode,
      correctCount: summary.correctCount,
      totalQuestions: summary.totalQuestions,
      percentage: summary.percentage,
      passed: summary.passed,
      rankedEligible: Boolean(config.rankedEligible),
      timeSpentSec,
      timeLimitSec: config.timeLimitSec ?? 0,
    });

    // Add Daily Challenge bonus XP when completing a scheduled daily challenge
    let dailyBonusXp = 0;
    if (attempt.dailyChallengeId) {
      const dc = await tx.dailyChallenge.findUnique({
        where: { id: attempt.dailyChallengeId },
        select: { xpReward: true },
      });
      dailyBonusXp = dc?.xpReward ?? 100;
    }

    const totalAttemptXp = rewards.xp + dailyBonusXp;

    const updatedAttempt = await tx.attempt.update({
      where: { id: attempt.id },
      data: {
        status: nextStatus,
        submittedAt: now,
        gradedAt: summary.hasPendingManualGrading ? null : now,
        publishedAt: isExam ? null : now,
        answeredCount: summary.answeredCount,
        correctCount: summary.correctCount,
        incorrectCount: summary.incorrectCount,
        skippedCount: summary.skippedCount,
        rawScore: summary.rawScore,
        maxScore: summary.maxScore,
        percentage: summary.percentage,
        accuracy: summary.accuracy,
        passed: summary.passed,
        grade: summary.grade,
        timeSpentSec,
        xpAwarded: totalAttemptXp,
        rankingPointsDelta: rewards.rankingPoints,
      },
    });

    // Update Topic Mastery first (only for non-exam attempts so unpublished exams do not leak)
    if (!isExam) {
      const catBuckets = new Map<string, { answered: number; correct: number }>();
      for (const item of gradedItems) {
        if (!item.categoryId || !item.answered) continue;
        const cur = catBuckets.get(item.categoryId) ?? { answered: 0, correct: 0 };
        cur.answered += 1;
        if (item.isCorrect) cur.correct += 1;
        catBuckets.set(item.categoryId, cur);
      }

      for (const [categoryId, stats] of catBuckets.entries()) {
        const prev = await tx.topicMastery.findUnique({
          where: { userId_categoryId: { userId: attempt.userId, categoryId } },
        });
        const totalAnswered = (prev?.totalAnswered ?? 0) + stats.answered;
        const totalCorrect = (prev?.totalCorrect ?? 0) + stats.correct;
        const acc = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 10000) / 100 : 0;
        const masteryLevel = computeMasteryLevel(totalAnswered, acc);

        await tx.topicMastery.upsert({
          where: { userId_categoryId: { userId: attempt.userId, categoryId } },
          update: {
            attemptsCount: { increment: 1 },
            totalAnswered,
            totalCorrect,
            accuracy: acc,
            masteryLevel,
            lastPracticedAt: now,
          },
          create: {
            userId: attempt.userId,
            categoryId,
            attemptsCount: 1,
            totalAnswered,
            totalCorrect,
            accuracy: acc,
            masteryLevel,
            lastPracticedAt: now,
          },
        });
      }
    }

    // Compute updated learning streak
    const todayStr = now.toISOString().slice(0, 10);
    const lastStr = attempt.user.lastActivityDate?.toISOString().slice(0, 10);
    const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);

    let nextStreak = attempt.user.currentStreak;
    if (lastStr !== todayStr) {
      nextStreak = lastStr === yesterdayStr ? attempt.user.currentStreak + 1 : 1;
    }
    const longestStreak = Math.max(attempt.user.longestStreak, nextStreak);

    // Evaluate all eligible achievements idempotently
    const [completedAgg, distinctCategories, masteriesWithSlug] = await Promise.all([
      tx.attempt.aggregate({
        where: { userId: attempt.userId, status: { in: ["GRADED", "PUBLISHED"] } },
        _count: { id: true },
        _avg: { percentage: true },
      }),
      tx.topicMastery.count({ where: { userId: attempt.userId } }),
      tx.topicMastery.findMany({
        where: { userId: attempt.userId },
        include: { category: { select: { slug: true } } },
      }),
    ]);

    const completedTotal = completedAgg._count.id;
    const avgOverall = Number(completedAgg._avg.percentage ?? 0);
    const correctBySlug = new Map(
      masteriesWithSlug.map((m) => [m.category.slug, m.totalCorrect])
    );

    const candidateCodes: string[] = [];
    if (completedTotal >= 1) candidateCodes.push("FIRST_QUIZ");
    if (completedTotal >= 25) candidateCodes.push("QUIZ_VETERAN");
    if (completedTotal >= 10 && avgOverall >= 70) candidateCodes.push("CONSISTENT_LEARNER");
    if (distinctCategories >= 5) candidateCodes.push("KNOWLEDGE_EXPLORER");
    if (nextStreak >= 7) candidateCodes.push("SEVEN_DAY_STREAK");
    if (nextStreak >= 30) candidateCodes.push("THIRTY_DAY_STREAK");
    if (attempt.dailyChallengeId) candidateCodes.push("DAILY_CHALLENGER");
    if (!isExam && summary.totalQuestions >= 5 && summary.percentage === 100) {
      candidateCodes.push("PERFECT_SCORE");
    }
    if (
      !isExam &&
      summary.passed &&
      config.timeLimitSec &&
      config.timeLimitSec > 0 &&
      timeSpentSec < config.timeLimitSec * 0.5
    ) {
      candidateCodes.push("QUICK_THINKER");
    }
    if ((correctBySlug.get("computer-science") ?? 0) >= 25) candidateCodes.push("CS_EXPERT");
    if ((correctBySlug.get("mathematics") ?? 0) >= 25) candidateCodes.push("MATH_MASTER");
    if ((correctBySlug.get("cybersecurity") ?? 0) >= 20) candidateCodes.push("CYBER_SPECIALIST");

    let achievementBonusXp = 0;
    if (candidateCodes.length > 0) {
      const achs = await tx.achievement.findMany({
        where: { code: { in: candidateCodes } },
      });
      for (const ach of achs) {
        const exists = await tx.userAchievement.findUnique({
          where: { userId_achievementId: { userId: attempt.userId, achievementId: ach.id } },
        });
        if (!exists) {
          await tx.userAchievement.create({
            data: { userId: attempt.userId, achievementId: ach.id },
          });
          achievementBonusXp += ach.xpReward;
          await tx.notification.upsert({
            where: { dedupeKey: `ach-${ach.code}-${attempt.userId}` },
            update: {},
            create: {
              userId: attempt.userId,
              type: NotificationType.ACHIEVEMENT,
              title: `Achievement Unlocked: ${ach.name}`,
              message: `${ach.description} (+${ach.xpReward} XP)`,
              linkUrl: "/user/achievements",
              dedupeKey: `ach-${ach.code}-${attempt.userId}`,
            },
          });
        }
      }
    }

    // Update user XP, Level, Ranking Points & Learning Streak atomically
    const totalXpGain = totalAttemptXp + achievementBonusXp;
    const nextXp = attempt.user.xp + totalXpGain;
    const levelInfo = computeLevelFromXp(nextXp);

    await tx.user.update({
      where: { id: attempt.userId },
      data: {
        xp: nextXp,
        level: levelInfo.level,
        rankingPoints: { increment: rewards.rankingPoints },
        currentStreak: nextStreak,
        longestStreak,
        lastActivityDate: now,
      },
    });

    if (totalXpGain > 0) {
      await tx.xpTransaction.create({
        data: {
          userId: attempt.userId,
          amount: totalXpGain,
          reason: `Completed ${attempt.title}`,
          referenceType: "ATTEMPT",
          referenceId: attempt.id,
        },
      });
    }

    // Issue certificate for high-scoring official quizzes (>= 70%)
    if (!isExam && attempt.quizId && summary.percentage >= 70) {
      const template = await tx.certificateTemplate.findFirst({
        where: { isActive: true },
      });
      await tx.certificate.create({
        data: {
          verificationCode: generateShortCode("CERT", 8),
          userId: attempt.userId,
          templateId: template?.id ?? null,
          attemptId: attempt.id,
          recipientName: attempt.user.fullName,
          assessmentTitle: attempt.title,
          scoreText: `${summary.percentage.toFixed(1)}% (${summary.grade})`,
        },
      });
    }

    // If linked to an assignment, update AssignmentSubmission
    if (attempt.assignmentId) {
      await tx.assignmentSubmission.upsert({
        where: {
          assignmentId_userId: { assignmentId: attempt.assignmentId, userId: attempt.userId },
        },
        update: {
          attemptId: attempt.id,
          status: "GRADED",
          submittedAt: now,
          marks: summary.rawScore,
          gradedAt: now,
        },
        create: {
          assignmentId: attempt.assignmentId,
          userId: attempt.userId,
          attemptId: attempt.id,
          status: "GRADED",
          submittedAt: now,
          marks: summary.rawScore,
          gradedAt: now,
        },
      });
    }

    return updatedAttempt;
  });
}

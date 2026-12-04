import Link from "next/link";
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  MessageSquareText,
  Play,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { computeLevelFromXp, formatLabel } from "@/lib/utils";
import { OnboardingCard } from "@/components/layout/OnboardingCard";
import { DailyChallengeBanner } from "@/components/quiz/DailyChallengeBanner";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function UserDashboardPage() {
  const user = await requireUserPage();
  const levelInfo = computeLevelFromXp(user.xp);

  const publishedFilter = {
    userId: user.id,
    status: { in: ["GRADED" as const, "PUBLISHED" as const] },
    OR: [{ examinationId: null }, { publishedAt: { not: null } }],
  };

  const [
    recentAttempts,
    agg,
    bestAttempt,
    upcomingExams,
    weakTopics,
    unlockedAchievements,
    higherRankedCount,
  ] = await Promise.all([
    prisma.attempt.findMany({
      where: publishedFilter,
      orderBy: { submittedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        mode: true,
        percentage: true,
        correctCount: true,
        totalQuestions: true,
        passed: true,
        submittedAt: true,
      },
    }),
    prisma.attempt.aggregate({
      where: publishedFilter,
      _count: { id: true },
      _avg: { percentage: true, accuracy: true },
      _sum: { correctCount: true, answeredCount: true, timeSpentSec: true },
    }),
    prisma.attempt.findFirst({
      where: publishedFilter,
      orderBy: { percentage: "desc" },
      select: { percentage: true },
    }),
    prisma.examination.findMany({
      where: {
        status: { in: ["SCHEDULED", "ACTIVE"] },
        scheduledEnd: { gte: new Date() },
        OR: [
          { assignToAll: true },
          { assignments: { some: { userId: user.id } } },
          { classroom: { members: { some: { userId: user.id } } } },
        ],
      },
      orderBy: { scheduledStart: "asc" },
      take: 3,
      select: { id: true, title: true, subject: true, status: true, durationSec: true },
    }),
    prisma.topicMastery.findMany({
      where: { userId: user.id, totalAnswered: { gte: 3 } },
      orderBy: { accuracy: "asc" },
      take: 3,
      include: { category: { select: { name: true } } },
    }),
    prisma.userAchievement.count({ where: { userId: user.id } }),
    prisma.user.count({
      where: { role: "USER", status: "ACTIVE", rankingPoints: { gt: user.rankingPoints } },
    }),
  ]);

  const completedCount = agg._count.id;
  const avgScore = Number(agg._avg.percentage ?? 0).toFixed(1);
  const highestScore = Number(bestAttempt?.percentage ?? 0).toFixed(1);
  const rank = higherRankedCount + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome, {user.fullName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Level {levelInfo.level} · {levelInfo.title} · {user.xp} XP ({levelInfo.progressPercent}% to Level {levelInfo.level + 1})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/user/quizzes"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Play className="h-3.5 w-3.5" /> Start Quiz
          </Link>
          <Link
            href="/user/custom-quiz"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Custom Quiz
          </Link>
          <Link
            href="/user/assistant"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
          >
            <MessageSquareText className="h-3.5 w-3.5" /> Ask Quiz Assistant
          </Link>
        </div>
      </div>

      {/* XP Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${levelInfo.progressPercent}%` }}
        />
      </div>

      <OnboardingCard
        hasAttempts={completedCount > 0}
        initiallyDismissed={user.onboardingDismissed}
      />

      <DailyChallengeBanner />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Completed Quizzes"
          value={completedCount}
          subtext={`${agg._sum.correctCount ?? 0}/${agg._sum.answeredCount ?? 0} answers correct`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Average Score"
          value={`${avgScore}%`}
          subtext={`Personal best: ${highestScore}%`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Learning Streak"
          value={`${user.currentStreak} day${user.currentStreak === 1 ? "" : "s"}`}
          subtext={`Longest: ${user.longestStreak} days`}
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="Global Rank"
          value={`#${rank}`}
          subtext={`${user.rankingPoints} pts · ${unlockedAchievements} badges`}
          icon={<Trophy className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Quiz &amp; Exam Attempts</CardTitle>
              <CardDescription>Your latest completed quizzes and published examinations.</CardDescription>
            </div>
            <Link href="/user/history" className="text-xs font-medium text-primary hover:underline">
              Full history &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            {recentAttempts.length === 0 ? (
              <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                You haven&apos;t completed a quiz yet.{" "}
                <Link href="/user/quizzes" className="font-medium text-primary hover:underline">
                  Explore official quizzes
                </Link>{" "}
                or build a custom quiz to get started!
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentAttempts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div className="min-w-0">
                      <Link
                        href={`/user/results/${a.id}`}
                        className="truncate font-medium hover:text-primary hover:underline"
                      >
                        {a.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatLabel(a.mode)} · {a.correctCount}/{a.totalQuestions} correct
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={a.passed ? "success" : "destructive"}>
                        {Number(a.percentage).toFixed(1)}%
                      </Badge>
                      <Link
                        href={`/user/results/${a.id}`}
                        className="text-xs text-primary hover:underline"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Upcoming Examinations</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {upcomingExams.length === 0 ? (
                <p className="text-xs text-muted-foreground">No active or upcoming exams assigned.</p>
              ) : (
                upcomingExams.map((ex) => (
                  <div key={ex.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{ex.title}</p>
                      <Badge>{formatLabel(ex.status)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ex.subject} · {Math.round(ex.durationSec / 60)} min
                    </p>
                    <Link
                      href="/user/examinations"
                      className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                    >
                      Open Exam Portal &rarr;
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Recommended Focus Areas</CardTitle>
              <Award className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {weakTopics.length === 0 ? (
                <p className="text-muted-foreground">
                  Answer at least 3 questions in a category to receive explainable weak-topic recommendations.
                </p>
              ) : (
                weakTopics.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2">
                    <span className="font-medium">{t.category.name}</span>
                    <Badge variant="warning">{Number(t.accuracy).toFixed(0)}% accuracy</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

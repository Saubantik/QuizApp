import { prisma } from "@/lib/db/prisma";
import { formatLabel } from "@/lib/utils";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [byDifficulty, topCategories, totalAttempts, passCount] = await Promise.all([
    prisma.question.groupBy({
      by: ["difficulty"],
      _count: { id: true },
    }),
    prisma.category.findMany({
      orderBy: { questions: { _count: "desc" } },
      take: 10,
      select: { name: true, _count: { select: { questions: true, quizzes: true } } },
    }),
    prisma.attempt.count({ where: { status: { in: ["GRADED", "PUBLISHED"] } } }),
    prisma.attempt.count({ where: { status: { in: ["GRADED", "PUBLISHED"] }, passed: true } }),
  ]);

  const passRate = totalAttempts > 0 ? ((passCount / totalAttempts) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Analytics &amp; Question Quality</h1>
        <p className="text-sm text-muted-foreground">
          Aggregated real-time distribution across the question bank and learner assessments.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Completed Assessments" value={totalAttempts} />
        <StatCard label="Passing Attempts" value={passCount} />
        <StatCard label="Platform Pass Rate" value={`${passRate}%`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Question Bank by Difficulty</CardTitle>
            <CardDescription>Distribution of questions across all 5 difficulty tiers.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {byDifficulty.map((row) => (
              <div key={row.difficulty} className="flex items-center justify-between text-sm">
                <Badge variant="outline">{formatLabel(row.difficulty)}</Badge>
                <span className="font-mono font-semibold">{row._count.id}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 10 Categories by Question Volume</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {topCategories.map((c) => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span>{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  {c._count.questions} questions · {c._count.quizzes} quizzes
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

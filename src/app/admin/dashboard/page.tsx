import Link from "next/link";
import {
  Users,
  HelpCircle,
  ClipboardList,
  PenTool,
  FolderTree,
  FileCheck2,
  School,
  BarChart3,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatLabel } from "@/lib/utils";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    totalQuestions,
    publishedQuestions,
    totalCategories,
    totalQuizzes,
    completedAttempts,
    activeExams,
    pendingGrading,
    activeClassrooms,
    avgScoreAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.user.count({ where: { role: "USER", status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
    prisma.question.count(),
    prisma.question.count({ where: { publicationStatus: "PUBLISHED" } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.quiz.count(),
    prisma.attempt.count({ where: { status: { in: ["GRADED", "PUBLISHED"] } } }),
    prisma.examination.count({ where: { status: { in: ["SCHEDULED", "ACTIVE"] } } }),
    prisma.attemptQuestion.count({ where: { requiresManualGrade: true, gradedAt: null } }),
    prisma.classroom.count({ where: { isArchived: false } }),
    prisma.attempt.aggregate({
      where: { status: { in: ["GRADED", "PUBLISHED"] } },
      _avg: { percentage: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { username: true } } },
    }),
  ]);

  const avgPlatformScore = Number(avgScoreAgg._avg.percentage ?? 0).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Administrator Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Real-time overview of learners, assessments, and administrative activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/questions"
            className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            + Add Question
          </Link>
          <Link
            href="/admin/quizzes"
            className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
          >
            Create Quiz
          </Link>
          <Link
            href="/admin/examinations"
            className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
          >
            Schedule Exam
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registered Learners"
          value={totalUsers}
          subtext={`${activeUsers} active · ${suspendedUsers} suspended`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Question Bank"
          value={totalQuestions.toLocaleString()}
          subtext={`${publishedQuestions.toLocaleString()} published`}
          icon={<HelpCircle className="h-4 w-4" />}
        />
        <StatCard
          label="Completed Attempts"
          value={completedAttempts.toLocaleString()}
          subtext={`Avg platform score: ${avgPlatformScore}%`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Pending Manual Grading"
          value={pendingGrading}
          subtext={`${activeExams} active/scheduled exams`}
          icon={<PenTool className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Categories" value={totalCategories} icon={<FolderTree className="h-4 w-4" />} />
        <StatCard label="Official Quizzes" value={totalQuizzes} icon={<FileCheck2 className="h-4 w-4" />} />
        <StatCard label="Active Classrooms" value={activeClassrooms} icon={<School className="h-4 w-4" />} />
        <StatCard label="Active Examinations" value={activeExams} icon={<ClipboardList className="h-4 w-4" />} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Administrative Activity</CardTitle>
            <CardDescription>Append-only audit trail of administrative operations.</CardDescription>
          </div>
          <Link href="/admin/audit-logs" className="text-xs font-medium text-primary hover:underline">
            View all logs &rarr;
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No administrative events logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Resource</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2">Timestamp (UTC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary">{formatLabel(log.action)}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{log.resource}</td>
                      <td className="py-2.5 pr-4 text-xs">
                        {log.actor?.username ?? log.actorRole ?? "System"}
                      </td>
                      <td className="py-2.5 text-xs text-muted-foreground">
                        {log.createdAt.toISOString().replace("T", " ").slice(0, 19)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

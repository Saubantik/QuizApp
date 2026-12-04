import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { formatLabel } from "@/lib/utils";
import { StartAssignmentButton } from "@/components/quiz/StartAssignmentButton";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function UserAssignmentsPage() {
  const user = await requireUserPage();
  const memberships = await prisma.classroomMember.findMany({
    where: { userId: user.id },
    select: { classroomId: true },
  });
  const classroomIds = memberships.map((m) => m.classroomId);

  const assignments = await prisma.assignment.findMany({
    where: { classroomId: { in: classroomIds }, isPublished: true },
    orderBy: { dueAt: "asc" },
    include: {
      classroom: { select: { name: true } },
      quiz: { select: { id: true, title: true } },
      submissions: { where: { userId: user.id } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Assignments</h1>
        <p className="text-sm text-muted-foreground">
          Track upcoming, overdue, and graded classroom assignments.
        </p>
      </div>

      {assignments.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No classroom assignments right now.{" "}
            <Link href="/user/classrooms" className="font-medium text-primary hover:underline">
              Join a classroom
            </Link>{" "}
            to receive assignments.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {assignments.map((a) => {
            const sub = a.submissions[0];
            const overdue = !sub && a.dueAt < new Date();
            return (
              <Card key={a.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
                  <div>
                    <CardTitle className="text-base">{a.title}</CardTitle>
                    <CardDescription>
                      {a.classroom.name} · Due {a.dueAt.toISOString().slice(0, 10)} · Max Marks:{" "}
                      {Number(a.maxMarks)}
                    </CardDescription>
                  </div>
                  <Badge variant={sub ? "success" : overdue ? "destructive" : "warning"}>
                    {formatLabel(sub ? sub.status : overdue ? "OVERDUE" : "PENDING")}
                  </Badge>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{a.instructions ?? "Complete the associated assessment before the deadline."}</span>
                  {sub?.attemptId ? (
                    <Link
                      href={`/user/results/${sub.attemptId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      View Submission Result &rarr;
                    </Link>
                  ) : a.quiz ? (
                    <StartAssignmentButton
                      quizId={a.quiz.id}
                      assignmentId={a.id}
                      disabled={overdue && !a.allowLate}
                    />
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const exams = await prisma.examination.findMany({
      where: {
        status: { notIn: ["DRAFT", "ARCHIVED"] },
        OR: [
          { assignToAll: true },
          { assignments: { some: { userId: user.id } } },
          { classroom: { members: { some: { userId: user.id } } } },
        ],
      },
      orderBy: { scheduledStart: "desc" },
      include: {
        attempts: {
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, status: true, publishedAt: true },
        },
      },
    });

    const data = exams.map((ex) => ({
      id: ex.id,
      code: ex.code,
      title: ex.title,
      subject: ex.subject,
      description: ex.description,
      status: ex.status,
      scheduledStart: ex.scheduledStart,
      scheduledEnd: ex.scheduledEnd,
      durationSec: ex.durationSec,
      totalMarks: ex.totalMarks,
      passingMarks: ex.passingMarks,
      maxAttempts: ex.maxAttempts,
      myAttempts: ex.attempts,
    }));

    return apiSuccess({ examinations: data }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

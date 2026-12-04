import { NextRequest } from "next/server";
import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { assignmentSchema } from "@/lib/validation/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const assignments = await prisma.assignment.findMany({
      orderBy: { dueAt: "desc" },
      include: {
        classroom: { select: { name: true } },
        quiz: { select: { title: true } },
        _count: { select: { submissions: true } },
      },
    });
    return apiSuccess({ assignments }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const parsed = assignmentSchema.parse(body);

    const assignment = await prisma.assignment.create({
      data: {
        title: parsed.title,
        instructions: parsed.instructions ?? null,
        classroomId: parsed.classroomId,
        quizId: parsed.quizId || null,
        dueAt: new Date(parsed.dueAt),
        maxMarks: parsed.maxMarks,
        maxAttempts: parsed.maxAttempts,
        allowLate: parsed.allowLate,
        creatorId: admin.id,
      },
    });

    // Notify classroom members
    const members = await prisma.classroomMember.findMany({
      where: { classroomId: parsed.classroomId },
      select: { userId: true },
    });

    if (members.length > 0) {
      await prisma.notification.createMany({
        data: members.map((m) => ({
          userId: m.userId,
          type: NotificationType.ASSIGNMENT_NEW,
          title: "New Assignment Published",
          message: `"${assignment.title}" is due on ${assignment.dueAt.toISOString().slice(0, 10)}.`,
          linkUrl: "/user/assignments",
          dedupeKey: `assignment-${assignment.id}-${m.userId}`,
        })),
        skipDuplicates: true,
      });
    }

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "ASSIGNMENT_CREATED",
      resource: "Assignment",
      resourceId: assignment.id,
      requestId,
      next: { title: assignment.title, classroomId: assignment.classroomId },
      ipAddress,
    });

    return apiSuccess({ assignment }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const memberships = await prisma.classroomMember.findMany({
      where: { userId: user.id },
      include: {
        classroom: {
          include: {
            announcements: { orderBy: { createdAt: "desc" }, take: 5 },
            _count: { select: { members: true, assignments: true, examinations: true } },
          },
        },
      },
    });
    return apiSuccess(
      { classrooms: memberships.map((m) => m.classroom) },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const joinCode = String(body.joinCode ?? "").trim().toUpperCase();

    const classroom = await prisma.classroom.findUnique({
      where: { joinCode },
    });
    if (!classroom || classroom.isArchived) {
      throw new AppError("Invalid or archived classroom join code.", 404, "INVALID_JOIN_CODE");
    }

    await prisma.classroomMember.upsert({
      where: { classroomId_userId: { classroomId: classroom.id, userId: user.id } },
      update: {},
      create: { classroomId: classroom.id, userId: user.id, role: "STUDENT" },
    });

    return apiSuccess({ joined: true, classroomName: classroom.name }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

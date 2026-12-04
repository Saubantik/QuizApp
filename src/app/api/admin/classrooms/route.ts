import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { classroomSchema } from "@/lib/validation/schemas";
import { generateShortCode } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const classrooms = await prisma.classroom.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { members: true, assignments: true, examinations: true } },
      },
    });
    return apiSuccess({ classrooms }, 200, requestId);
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
    const parsed = classroomSchema.parse(body);

    const classroom = await prisma.classroom.create({
      data: {
        name: parsed.name,
        subject: parsed.subject,
        description: parsed.description ?? null,
        joinCode: generateShortCode("CLS", 6),
        creatorId: admin.id,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "CLASSROOM_CREATED",
      resource: "Classroom",
      resourceId: classroom.id,
      requestId,
      next: { name: classroom.name, joinCode: classroom.joinCode },
      ipAddress,
    });

    return apiSuccess({ classroom }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

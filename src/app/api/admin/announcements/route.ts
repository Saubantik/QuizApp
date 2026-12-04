import { NextRequest } from "next/server";
import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return apiSuccess({ announcements }, 200, requestId);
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
    const title = String(body.title ?? "").trim();
    const content = String(body.content ?? "").trim();
    const priority = String(body.priority ?? "NORMAL");

    if (title.length < 3 || content.length < 5) {
      throw new AppError("Announcement title and content are required.", 400, "VALIDATION_ERROR");
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        priority,
        authorId: admin.id,
        isPublished: true,
      },
    });

    const activeUsers = await prisma.user.findMany({
      where: { role: "USER", status: "ACTIVE" },
      select: { id: true },
    });

    if (activeUsers.length > 0) {
      await prisma.notification.createMany({
        data: activeUsers.map((u) => ({
          userId: u.id,
          type: NotificationType.ANNOUNCEMENT,
          title,
          message: content.slice(0, 240),
          linkUrl: "/user/dashboard",
          dedupeKey: `announcement-${announcement.id}-${u.id}`,
        })),
        skipDuplicates: true,
      });
    }

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "ANNOUNCEMENT_PUBLISHED",
      resource: "Announcement",
      resourceId: announcement.id,
      requestId,
      next: { title, recipients: activeUsers.length },
      ipAddress,
    });

    return apiSuccess({ announcement }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

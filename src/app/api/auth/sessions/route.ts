import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiAuth();
    const sessions = await prisma.session.findMany({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
        lastSeenAt: true,
      },
    });
    return apiSuccess(
      {
        currentSessionId: user.sessionId,
        sessions,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function DELETE(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiAuth();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");

    if (sessionId === "others") {
      await prisma.session.updateMany({
        where: { userId: user.id, id: { not: user.sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else if (sessionId) {
      await prisma.session.updateMany({
        where: { id: sessionId, userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return apiSuccess({ revoked: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

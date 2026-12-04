import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAdmin } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action")?.trim() || undefined;
    const logs = await prisma.auditLog.findMany({
      where: action ? { action: { contains: action, mode: "insensitive" } } : {},
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        actor: { select: { username: true, email: true } },
      },
    });
    return apiSuccess({ logs }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

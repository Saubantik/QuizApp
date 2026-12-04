import { NextRequest } from "next/server";
import { Role, AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { countActiveAdmins, getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { id } = await context.params;
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, status: true, fullName: true, email: true },
    });
    if (!target) {
      throw new AppError("User not found.", 404, "NOT_FOUND");
    }

    const nextStatus = body.status as AccountStatus | undefined;
    const nextRole = body.role as Role | undefined;
    const revokeSessions = Boolean(body.revokeSessions);
    const reason = typeof body.reason === "string" ? body.reason.trim() : null;

    // Protect last active administrator from suspension, deletion, or demotion
    const removingAdmin =
      target.role === Role.ADMIN &&
      target.status === AccountStatus.ACTIVE &&
      ((nextRole && nextRole !== Role.ADMIN) ||
        (nextStatus && nextStatus !== AccountStatus.ACTIVE));

    if (removingAdmin) {
      const activeAdmins = await countActiveAdmins();
      if (activeAdmins <= 1) {
        throw new AppError(
          "Cannot suspend, delete, or demote the last active administrator.",
          400,
          "LAST_ADMIN_PROTECTED"
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(nextStatus && Object.values(AccountStatus).includes(nextStatus)
          ? { status: nextStatus }
          : {}),
        ...(nextRole && Object.values(Role).includes(nextRole) ? { role: nextRole } : {}),
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (revokeSessions || nextStatus === AccountStatus.SUSPENDED || nextStatus === AccountStatus.DELETED) {
      await prisma.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: revokeSessions ? "ADMIN_USER_SESSION_REVOKED" : "ADMIN_USER_UPDATED",
      resource: "User",
      resourceId: id,
      requestId,
      previous: { role: target.role, status: target.status },
      next: { role: updated.role, status: updated.status, revokeSessions },
      reason,
      ipAddress,
    });

    return apiSuccess({ user: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

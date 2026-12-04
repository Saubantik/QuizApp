import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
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

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new AppError("Category not found.", 404, "NOT_FOUND");

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
        ...(typeof body.description === "string" ? { description: body.description.trim() } : {}),
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.displayOrder === "number" ? { displayOrder: body.displayOrder } : {}),
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "CATEGORY_UPDATED",
      resource: "Category",
      resourceId: id,
      requestId,
      previous: { name: existing.name, isActive: existing.isActive },
      next: { name: updated.name, isActive: updated.isActive },
      ipAddress,
    });

    return apiSuccess({ category: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

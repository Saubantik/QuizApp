import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: "asc" } });
    return apiSuccess({ settings }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function PATCH(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const key = String(body.key ?? "").trim();
    const value = body.value as Prisma.InputJsonValue;

    const existing = await prisma.platformSetting.findUnique({ where: { key } });
    const updated = await prisma.platformSetting.upsert({
      where: { key },
      update: { valueJson: value, updatedById: admin.id },
      create: { key, valueJson: value, updatedById: admin.id },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "PLATFORM_SETTING_UPDATED",
      resource: "PlatformSetting",
      resourceId: key,
      requestId,
      previous: existing?.valueJson,
      next: value,
      ipAddress,
    });

    return apiSuccess({ setting: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

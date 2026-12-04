import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { redactSensitive } from "@/lib/logger";

export interface AuditInput {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  requestId?: string | null;
  previous?: unknown;
  next?: unknown;
  reason?: string | null;
  ipAddress?: string | null;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId ?? null,
        requestId: input.requestId ?? null,
        previousJson:
          input.previous !== undefined
            ? (redactSensitive(input.previous) as Prisma.InputJsonValue)
            : undefined,
        newJson:
          input.next !== undefined
            ? (redactSensitive(input.next) as Prisma.InputJsonValue)
            : undefined,
        reason: input.reason ?? null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch {
    // Audit log failure should never leak internal stack traces, but is noted on stderr
    console.error("[AuditLog] Failed to persist audit entry:", input.action, input.resource);
  }
}

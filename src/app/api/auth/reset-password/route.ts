import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { resetPasswordSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/auth/password";
import { hashToken } from "@/lib/auth/session";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);

    const tokenHash = hashToken(parsed.token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new AppError("This password reset link is invalid or has expired.", 400, "INVALID_TOKEN");
    }

    const newHash = await hashPassword(parsed.password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: newHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all existing sessions on password reset
      prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return apiSuccess({ reset: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

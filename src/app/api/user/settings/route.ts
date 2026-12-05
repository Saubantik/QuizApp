import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { AccountStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { clearSessionCookie, countActiveAdmins, requireApiAuth } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  generateRecoveryCodes,
  generateTotpSetup,
  hashRecoveryCode,
  verifyTotpCode,
} from "@/lib/auth/totp";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function PATCH(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiAuth();
    const body = await req.json();

    if (body.action === "dismiss_onboarding") {
      await prisma.user.update({
        where: { id: user.id },
        data: { onboardingDismissed: true },
      });
      return apiSuccess({ dismissed: true }, 200, requestId);
    }

    if (body.action === "change_password") {
      const currentPassword = String(body.currentPassword ?? "");
      const newPassword = String(body.newPassword ?? "");
      if (newPassword.length < 8) {
        throw new AppError("New password must be at least 8 characters.", 400, "WEAK_PASSWORD");
      }
      const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      const ok = await verifyPassword(dbUser.passwordHash, currentPassword);
      if (!ok) {
        throw new AppError("Current password is incorrect.", 400, "INVALID_PASSWORD");
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(newPassword) },
      });
      return apiSuccess({ passwordUpdated: true }, 200, requestId);
    }

    if (body.action === "setup_2fa") {
      const setup = generateTotpSetup(user.username);
      const qrDataUrl = await QRCode.toDataURL(setup.otpauthUrl, {
        width: 180,
        margin: 1,
      });
      await prisma.user.update({
        where: { id: user.id },
        data: { totpSecret: setup.secret, totpEnabled: false },
      });
      return apiSuccess({ ...setup, qrDataUrl }, 200, requestId);
    }

    if (body.action === "enable_2fa") {
      const code = String(body.code ?? "");
      const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      if (!dbUser.totpSecret || !verifyTotpCode(dbUser.totpSecret, code)) {
        throw new AppError("Invalid 6-digit verification code.", 400, "INVALID_2FA");
      }
      const recoveryCodes = generateRecoveryCodes(8);
      await prisma.$transaction([
        prisma.user.update({ where: { id: user.id }, data: { totpEnabled: true } }),
        prisma.recoveryCode.deleteMany({ where: { userId: user.id } }),
        prisma.recoveryCode.createMany({
          data: recoveryCodes.map((c) => ({
            userId: user.id,
            codeHash: hashRecoveryCode(c),
          })),
        }),
      ]);
      return apiSuccess({ enabled: true, recoveryCodes }, 200, requestId);
    }

    if (body.action === "disable_2fa") {
      await prisma.user.update({
        where: { id: user.id },
        data: { totpEnabled: false, totpSecret: null },
      });
      return apiSuccess({ disabled: true }, 200, requestId);
    }

    // Default: profile & preferences update
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(typeof body.fullName === "string" && body.fullName.trim().length >= 2
          ? { fullName: body.fullName.trim() }
          : {}),
        ...(typeof body.bio === "string" ? { bio: body.bio.trim().slice(0, 400) } : {}),
        ...(typeof body.timezone === "string" ? { timezone: body.timezone } : {}),
        ...(typeof body.profilePublic === "boolean" ? { profilePublic: body.profilePublic } : {}),
        ...(typeof body.soundEnabled === "boolean" ? { soundEnabled: body.soundEnabled } : {}),
      },
      select: { fullName: true, bio: true, timezone: true, profilePublic: true, soundEnabled: true },
    });

    return apiSuccess({ profile: updated }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function DELETE() {
  const requestId = createRequestId();
  try {
    const user = await requireApiAuth();

    if (user.role === Role.ADMIN) {
      const admins = await countActiveAdmins();
      if (admins <= 1) {
        throw new AppError(
          "Cannot delete the last active administrator account.",
          400,
          "LAST_ADMIN_PROTECTED"
        );
      }
    }

    const suffix = Date.now().toString(36);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          status: AccountStatus.DELETED,
          fullName: "Deleted User",
          username: `deleted_${suffix}`,
          email: `deleted_${suffix}@anonymized.local`,
          bio: null,
          avatarUrl: null,
          totpEnabled: false,
          totpSecret: null,
          profilePublic: false,
        },
      }),
      prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await clearSessionCookie();
    return apiSuccess({ deleted: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

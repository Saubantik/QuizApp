import { NextRequest } from "next/server";
import { Role, AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validation/schemas";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, getClientMetadata } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { verifyTotpCode, hashRecoveryCode } from "@/lib/auth/totp";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const { ipAddress, userAgent } = await getClientMetadata();
    const limit = await checkRateLimit(`login:${ipAddress ?? "local"}`, 20, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError("Too many login attempts. Please wait a few minutes.", 429, "RATE_LIMITED");
    }

    const raw = await req.json();
    const portal = raw?.portal === "admin" ? "admin" : "user";
    const parsed = loginSchema.parse(raw);
    const identifier = parsed.identifier.trim();

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { username: identifier },
        ],
      },
    });

    if (!user) {
      await prisma.loginActivity.create({
        data: {
          identifier,
          portal,
          success: false,
          ipAddress,
          userAgent,
          failureReason: "INVALID_CREDENTIALS",
        },
      });
      throw new AppError("Invalid username/email or password.", 401, "INVALID_CREDENTIALS");
    }

    const validPassword = await verifyPassword(user.passwordHash, parsed.password);
    if (!validPassword) {
      await prisma.loginActivity.create({
        data: {
          userId: user.id,
          identifier,
          portal,
          success: false,
          ipAddress,
          userAgent,
          failureReason: "INVALID_PASSWORD",
        },
      });
      if (user.role === Role.ADMIN) {
        await recordAuditLog({
          actorId: user.id,
          actorRole: user.role,
          action: "ADMIN_LOGIN_FAILED",
          resource: "Session",
          requestId,
          ipAddress,
          reason: "Invalid password",
        });
      }
      throw new AppError("Invalid username/email or password.", 401, "INVALID_CREDENTIALS");
    }

    if (user.status !== AccountStatus.ACTIVE) {
      await prisma.loginActivity.create({
        data: {
          userId: user.id,
          identifier,
          portal,
          success: false,
          ipAddress,
          userAgent,
          failureReason: `ACCOUNT_${user.status}`,
        },
      });
      throw new AppError(
        "This account is currently suspended or inactive. Contact an administrator.",
        403,
        "ACCOUNT_INACTIVE"
      );
    }

    // Strict portal-role enforcement: portal NEVER alters user's actual role
    if (portal === "admin" && user.role !== Role.ADMIN) {
      await prisma.loginActivity.create({
        data: {
          userId: user.id,
          identifier,
          portal,
          success: false,
          ipAddress,
          userAgent,
          failureReason: "NON_ADMIN_AT_ADMIN_PORTAL",
        },
      });
      throw new AppError(
        "Administrator access denied. Please sign in through the User Portal.",
        403,
        "ADMIN_ACCESS_DENIED"
      );
    }

    if (portal === "user" && user.role === Role.ADMIN) {
      throw new AppError(
        "Administrator accounts must sign in through the dedicated Administrator Portal (/login/admin).",
        403,
        "USE_ADMIN_PORTAL"
      );
    }

    // Respect platform maintenance mode for learner sign-ins (administrators retain access)
    if (user.role !== Role.ADMIN) {
      const maint = await prisma.platformSetting.findUnique({
        where: { key: "maintenance_mode" },
      });
      if (maint?.valueJson === true) {
        throw new AppError(
          "QuizApp is currently in maintenance mode. Please try again shortly.",
          503,
          "MAINTENANCE_MODE"
        );
      }
    }

    // Optional TOTP 2FA verification when enabled on the account
    if (user.totpEnabled && user.totpSecret) {
      if (!parsed.totpCode) {
        return apiSuccess(
          { requiresTwoFactor: true },
          200,
          requestId
        );
      }

      let verified = verifyTotpCode(user.totpSecret, parsed.totpCode);
      if (!verified) {
        // Check one-time recovery codes
        const hashed = hashRecoveryCode(parsed.totpCode);
        const rec = await prisma.recoveryCode.findFirst({
          where: { userId: user.id, codeHash: hashed, usedAt: null },
        });
        if (rec) {
          await prisma.recoveryCode.update({
            where: { id: rec.id },
            data: { usedAt: new Date() },
          });
          verified = true;
        }
      }

      if (!verified) {
        throw new AppError("Invalid two-factor authentication code.", 401, "INVALID_2FA");
      }
    }

    await createSession(user.id, user.role, parsed.rememberMe);
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await prisma.loginActivity.create({
      data: {
        userId: user.id,
        identifier,
        portal,
        success: true,
        ipAddress,
        userAgent,
      },
    });

    if (user.role === Role.ADMIN) {
      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "ADMIN_LOGIN_SUCCESS",
        resource: "Session",
        requestId,
        ipAddress,
      });
    }

    return apiSuccess(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          username: user.username,
          email: user.email,
          role: user.role,
        },
        redirectTo: user.role === Role.ADMIN ? "/admin/dashboard" : "/user/dashboard",
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

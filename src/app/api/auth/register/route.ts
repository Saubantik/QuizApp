import { NextRequest } from "next/server";
import { Role, AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/auth/password";
import { createSession, getClientMetadata } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const { ipAddress } = await getClientMetadata();
    const limit = await checkRateLimit(`register:${ipAddress ?? "local"}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new AppError("Too many registration attempts. Please try again later.", 429, "RATE_LIMITED");
    }

    // Respect platform registration setting
    const regSetting = await prisma.platformSetting.findUnique({
      where: { key: "registration_enabled" },
    });
    if (regSetting && regSetting.valueJson === false) {
      throw new AppError("New registrations are currently disabled by the administrator.", 403, "REGISTRATION_DISABLED");
    }

    const body = await req.json();
    const parsed = registerSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: parsed.email }, { username: parsed.username }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      if (existing.email === parsed.email) {
        throw new AppError("An account with this email already exists.", 409, "EMAIL_TAKEN");
      }
      throw new AppError("This username is already taken.", 409, "USERNAME_TAKEN");
    }

    const passwordHash = await hashPassword(parsed.password);

    // Public registration ALWAYS enforces Role.USER — never accepts role from client
    const user = await prisma.user.create({
      data: {
        fullName: parsed.fullName,
        username: parsed.username,
        email: parsed.email,
        passwordHash,
        role: Role.USER,
        status: AccountStatus.ACTIVE,
        lastLoginAt: new Date(),
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        role: true,
      },
    });

    await createSession(user.id, Role.USER, false);

    return apiSuccess({ user }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

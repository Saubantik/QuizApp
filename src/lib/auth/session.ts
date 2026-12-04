import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Role, AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/api-response";

export const SESSION_COOKIE_NAME = "quizapp_session";

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: Role;
  status: AccountStatus;
  avatarUrl: string | null;
  timezone: string;
  language: string;
  theme: string;
  soundEnabled: boolean;
  reducedMotion: boolean;
  xp: number;
  level: number;
  rankingPoints: number;
  currentStreak: number;
  longestStreak: number;
  onboardingDismissed: boolean;
  totpEnabled: boolean;
  sessionId: string;
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export async function getClientMetadata(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ipAddress = forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip");
  const userAgent = h.get("user-agent")?.slice(0, 300) ?? null;
  return { ipAddress, userAgent };
}

export async function createSession(
  userId: string,
  role: Role,
  rememberMe = false
): Promise<{ sessionId: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const { ipAddress, userAgent } = await getClientMetadata();

  const defaultAdminHours = Number(process.env.ADMIN_SESSION_TTL_HOURS ?? 8);
  const defaultUserHours = Number(process.env.USER_SESSION_TTL_HOURS ?? 168);
  const ttlHours =
    role === Role.ADMIN
      ? Math.min(defaultAdminHours, 24)
      : rememberMe
        ? Math.max(defaultUserHours, 336)
        : defaultUserHours;

  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId,
      roleSnapshot: role,
      ipAddress,
      userAgent,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { sessionId: session.id, expiresAt };
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await prisma.session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  await clearSessionCookie();
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
          role: true,
          status: true,
          avatarUrl: true,
          timezone: true,
          language: true,
          theme: true,
          soundEnabled: true,
          reducedMotion: true,
          xp: true,
          level: true,
          rankingPoints: true,
          currentStreak: true,
          longestStreak: true,
          onboardingDismissed: true,
          totpEnabled: true,
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }

  if (session.user.status !== AccountStatus.ACTIVE) {
    return null;
  }

  // Ensure role has not drifted since session creation
  if (session.user.role !== session.roleSnapshot) {
    return null;
  }

  return {
    ...session.user,
    sessionId: session.id,
  };
}

/**
 * Server Component guard for User Panel pages.
 */
export async function requireUserPage(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login/user");
  }
  if (user.role === Role.ADMIN) {
    redirect("/admin/dashboard");
  }
  return user;
}

/**
 * Server Component guard for Admin Panel pages.
 */
export async function requireAdminPage(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login/admin");
  }
  if (user.role !== Role.ADMIN) {
    redirect("/forbidden");
  }
  return user;
}

/**
 * API Route guard for any authenticated account (USER or ADMIN).
 */
export async function requireApiAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }
  return user;
}

/**
 * API Route guard for USER-only endpoints.
 */
export async function requireApiUser(): Promise<AuthenticatedUser> {
  const user = await requireApiAuth();
  if (user.role !== Role.USER) {
    throw new AppError("This endpoint is restricted to learner accounts.", 403, "FORBIDDEN");
  }
  return user;
}

/**
 * API Route guard for ADMIN-only endpoints.
 */
export async function requireApiAdmin(): Promise<AuthenticatedUser> {
  const user = await requireApiAuth();
  if (user.role !== Role.ADMIN) {
    throw new AppError("Administrator privileges required.", 403, "FORBIDDEN");
  }
  return user;
}

export async function countActiveAdmins(): Promise<number> {
  return prisma.user.count({
    where: { role: Role.ADMIN, status: AccountStatus.ACTIVE },
  });
}

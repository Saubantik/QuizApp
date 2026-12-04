import { NextRequest } from "next/server";
import { Role, AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAdmin } from "@/lib/auth/session";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const role = searchParams.get("role") as Role | null;
    const status = searchParams.get("status") as AccountStatus | null;
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? 25)));

    const where = {
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" as const } },
              { username: { contains: q, mode: "insensitive" as const } },
              { email: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(role && Object.values(Role).includes(role) ? { role } : {}),
      ...(status && Object.values(AccountStatus).includes(status) ? { status } : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
          role: true,
          status: true,
          xp: true,
          level: true,
          rankingPoints: true,
          createdAt: true,
          lastLoginAt: true,
          _count: { select: { attempts: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return apiSuccess({ users, total, page, pageSize }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

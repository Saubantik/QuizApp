import { prisma } from "@/lib/db/prisma";
import { apiSuccess, createRequestId } from "@/lib/api-response";
import { NextResponse } from "next/server";

export async function GET() {
  const requestId = createRequestId();
  const started = Date.now();
  let dbStatus: "healthy" | "unhealthy" = "unhealthy";
  let dbLatencyMs = 0;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "healthy";
    dbLatencyMs = Date.now() - started;
  } catch {
    dbStatus = "unhealthy";
  }

  const payload = {
    status: dbStatus === "healthy" ? "ok" : "degraded",
    version: "1.0.0",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      database: { status: dbStatus, latencyMs: dbLatencyMs },
      redis: { status: process.env.REDIS_URL ? "configured" : "not_configured" },
      aiProvider: { status: process.env.AI_PROVIDER ? "configured" : "disabled_local_only" },
    },
  };

  if (dbStatus !== "healthy") {
    return NextResponse.json(
      { ok: false, data: payload, requestId },
      { status: 503 }
    );
  }

  return apiSuccess(payload, 200, requestId);
}

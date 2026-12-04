import { NextResponse } from "next/server";
import crypto from "crypto";
import { ZodError } from "zod";
import { logger } from "@/lib/logger";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST", details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function apiSuccess<T>(data: T, status = 200, requestId = createRequestId()) {
  return NextResponse.json(
    {
      ok: true,
      data,
      requestId,
    },
    {
      status,
      headers: { "X-Request-Id": requestId },
    }
  );
}

export function apiError(
  error: unknown,
  requestId = createRequestId()
) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
        requestId,
      },
      { status: error.statusCode, headers: { "X-Request-Id": requestId } }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data.",
          details: error.flatten().fieldErrors,
        },
        requestId,
      },
      { status: 400, headers: { "X-Request-Id": requestId } }
    );
  }

  logger.error("Unhandled API error", {
    requestId,
    error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
  });

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred. Please try again later.",
      },
      requestId,
    },
    { status: 500, headers: { "X-Request-Id": requestId } }
  );
}

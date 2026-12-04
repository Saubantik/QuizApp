import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { contactFeedbackSchema } from "@/lib/validation/schemas";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const body = await req.json();
    const parsed = contactFeedbackSchema.parse(body);

    const record = await prisma.contactFeedback.create({
      data: parsed,
      select: { id: true, createdAt: true },
    });

    return apiSuccess({ submitted: true, id: record.id }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

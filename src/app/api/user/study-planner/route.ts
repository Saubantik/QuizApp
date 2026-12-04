import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { buildIcsCalendar } from "@/lib/export/helpers";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format");

    const items = await prisma.studyPlanItem.findMany({
      where: { userId: user.id },
      orderBy: { scheduledFor: "asc" },
      include: { category: { select: { name: true } } },
    });

    if (format === "ics") {
      const ics = buildIcsCalendar(
        items.map((i) => ({
          uid: i.id,
          title: `QuizApp Study: ${i.title}`,
          description: i.notes ?? undefined,
          start: i.scheduledFor,
          durationMin: i.durationMin,
        }))
      );
      return new NextResponse(ics, {
        status: 200,
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Content-Disposition": 'attachment; filename="quizapp-study-plan.ics"',
        },
      });
    }

    return apiSuccess({ items }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    if (title.length < 2) throw new AppError("Title is required.", 400, "VALIDATION_ERROR");

    const item = await prisma.studyPlanItem.create({
      data: {
        userId: user.id,
        title,
        categoryId: body.categoryId || null,
        scheduledFor: new Date(body.scheduledFor ?? Date.now() + 86400000),
        durationMin: Math.min(240, Math.max(10, Number(body.durationMin ?? 30))),
        itemType: String(body.itemType ?? "QUIZ"),
        notes: typeof body.notes === "string" ? body.notes.trim() : null,
      },
    });
    return apiSuccess({ item }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function PATCH(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const id = String(body.id ?? "");
    const isCompleted = Boolean(body.isCompleted);

    await prisma.studyPlanItem.updateMany({
      where: { id, userId: user.id },
      data: { isCompleted, completedAt: isCompleted ? new Date() : null },
    });
    return apiSuccess({ updated: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

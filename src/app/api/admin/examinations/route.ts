import { NextRequest } from "next/server";
import { ExaminationStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { examinationSchema } from "@/lib/validation/schemas";
import { generateShortCode } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const examinations = await prisma.examination.findMany({
      orderBy: { scheduledStart: "desc" },
      include: {
        category: { select: { name: true } },
        classroom: { select: { name: true } },
        _count: { select: { questions: true, attempts: true } },
      },
    });
    return apiSuccess({ examinations }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const parsed = examinationSchema.parse(body);

    const start = new Date(parsed.scheduledStart);
    const end = new Date(parsed.scheduledEnd);
    if (end <= start) {
      throw new AppError("Scheduled end time must be after start time.", 400, "INVALID_SCHEDULE");
    }

    const questions = await prisma.question.findMany({
      where: { id: { in: parsed.questionIds } },
      select: { id: true, maxMarks: true, negativeMarks: true, questionType: true },
    });

    if (questions.length === 0) {
      throw new AppError("No valid questions selected for the examination.", 400, "NO_QUESTIONS");
    }

    const totalMarks = questions.reduce((sum, q) => sum + Number(q.maxMarks), 0);
    const now = new Date();
    const initialStatus =
      start <= now && end > now ? ExaminationStatus.ACTIVE : ExaminationStatus.SCHEDULED;

    const exam = await prisma.examination.create({
      data: {
        code: generateShortCode("EXAM", 6),
        title: parsed.title,
        description: parsed.description ?? null,
        subject: parsed.subject,
        instructions: parsed.instructions ?? null,
        categoryId: parsed.categoryId || null,
        status: initialStatus,
        scheduledStart: start,
        scheduledEnd: end,
        durationSec: parsed.durationSec,
        totalMarks,
        passingMarks: Math.min(parsed.passingMarks, totalMarks),
        negativeMarking: parsed.negativeMarking,
        maxAttempts: parsed.maxAttempts,
        randomizeQuestions: parsed.randomizeQuestions,
        randomizeOptions: parsed.randomizeOptions,
        restrictNavigation: parsed.restrictNavigation,
        allowReviewAfterPublish: parsed.allowReviewAfterPublish,
        certificateEligible: parsed.certificateEligible,
        assignToAll: parsed.assignToAll,
        classroomId: parsed.classroomId || null,
        creatorId: admin.id,
        questions: {
          create: questions.map((q, idx) => ({
            questionId: q.id,
            sectionName:
              q.questionType === "DESCRIPTIVE"
                ? "Section B — Descriptive"
                : "Section A — Objective",
            orderIndex: idx,
            maxMarks: q.maxMarks,
            negativeMarks: q.negativeMarks,
          })),
        },
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "EXAMINATION_CREATED",
      resource: "Examination",
      resourceId: exam.id,
      requestId,
      next: { code: exam.code, title: exam.title, status: exam.status },
      ipAddress,
    });

    return apiSuccess({ examination: exam }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

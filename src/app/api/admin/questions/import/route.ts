import { NextRequest } from "next/server";
import { Difficulty, Prisma, PublicationStatus, QuestionType, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { generateShortCode } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

interface ImportRow {
  categorySlug?: string;
  difficulty?: string;
  questionType?: string;
  questionText?: string;
  options?: Array<{ id: string; text: string }>;
  correctAnswer?: unknown;
  explanation?: string;
  maxMarks?: number;
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const admin = await requireApiAdmin();
    const { ipAddress } = await getClientMetadata();
    const body = await req.json();
    const dryRun = Boolean(body.dryRun);
    const items: ImportRow[] = Array.isArray(body.questions) ? body.questions : [];

    if (items.length === 0) {
      throw new AppError("Provide an array of questions to import.", 400, "EMPTY_IMPORT");
    }
    if (items.length > 500) {
      throw new AppError("Maximum 500 questions per import batch.", 400, "BATCH_TOO_LARGE");
    }

    const categories = await prisma.category.findMany({
      select: { id: true, slug: true, name: true },
    });
    const catBySlug = new Map(categories.map((c) => [c.slug.toLowerCase(), c.id]));
    const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

    const validRecords: Prisma.QuestionCreateManyInput[] = [];
    const errors: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < items.length; i++) {
      const row = items[i]!;
      const text = row.questionText?.trim();
      if (!text || text.length < 5) {
        errors.push({ index: i, error: "Question text must be at least 5 characters." });
        continue;
      }
      const catKey = (row.categorySlug ?? "general-knowledge").toLowerCase();
      const categoryId = catBySlug.get(catKey) ?? catByName.get(catKey) ?? categories[0]?.id;
      if (!categoryId) {
        errors.push({ index: i, error: "No matching category found." });
        continue;
      }
      if (row.correctAnswer === undefined || row.correctAnswer === null || row.correctAnswer === "") {
        errors.push({ index: i, error: "correctAnswer is required." });
        continue;
      }

      const difficulty =
        row.difficulty && Object.values(Difficulty).includes(row.difficulty as Difficulty)
          ? (row.difficulty as Difficulty)
          : Difficulty.MEDIUM;

      const questionType =
        row.questionType && Object.values(QuestionType).includes(row.questionType as QuestionType)
          ? (row.questionType as QuestionType)
          : QuestionType.SINGLE_CHOICE;

      validRecords.push({
        code: generateShortCode("QIMP", 6),
        categoryId,
        difficulty,
        questionType,
        questionText: text,
        optionsJson: row.options ? (row.options as Prisma.InputJsonValue) : Prisma.JsonNull,
        correctAnswerJson: row.correctAnswer as Prisma.InputJsonValue,
        explanation: row.explanation?.trim() ?? null,
        maxMarks: typeof row.maxMarks === "number" && row.maxMarks > 0 ? row.maxMarks : 1,
        reviewStatus: ReviewStatus.PENDING_REVIEW,
        publicationStatus: PublicationStatus.DRAFT,
        authorId: admin.id,
      });
    }

    let insertedCount = 0;
    if (!dryRun && validRecords.length > 0) {
      const result = await prisma.question.createMany({
        data: validRecords,
        skipDuplicates: true,
      });
      insertedCount = result.count;

      await recordAuditLog({
        actorId: admin.id,
        actorRole: admin.role,
        action: "QUESTIONS_BULK_IMPORTED",
        resource: "Question",
        requestId,
        next: { validCount: validRecords.length, insertedCount, errorCount: errors.length },
        ipAddress,
      });
    }

    return apiSuccess(
      {
        dryRun,
        totalSubmitted: items.length,
        validCount: validRecords.length,
        insertedCount,
        errors,
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

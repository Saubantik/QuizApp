import { NextRequest } from "next/server";
import { Difficulty, Prisma, PublicationStatus, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getClientMetadata, requireApiAdmin } from "@/lib/auth/session";
import { questionSchema } from "@/lib/validation/schemas";
import { generateShortCode } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit/logger";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const categoryId = searchParams.get("categoryId") || undefined;
    const difficulty = searchParams.get("difficulty") as Difficulty | null;
    const questionType = searchParams.get("questionType") as QuestionType | null;
    const status = searchParams.get("status") as PublicationStatus | null;
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? 25)));

    const where: Prisma.QuestionWhereInput = {
      ...(q
        ? {
            OR: [
              { questionText: { contains: q, mode: "insensitive" } },
              { code: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(difficulty && Object.values(Difficulty).includes(difficulty) ? { difficulty } : {}),
      ...(questionType && Object.values(QuestionType).includes(questionType)
        ? { questionType }
        : {}),
      ...(status && Object.values(PublicationStatus).includes(status)
        ? { publicationStatus: status }
        : {}),
    };

    const [questions, total] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: { select: { id: true, name: true } },
        },
      }),
      prisma.question.count({ where }),
    ]);

    return apiSuccess({ questions, total, page, pageSize }, 200, requestId);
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
    const parsed = questionSchema.parse(body);

    const code = generateShortCode("Q", 6);

    const question = await prisma.$transaction(async (tx) => {
      const created = await tx.question.create({
        data: {
          code,
          categoryId: parsed.categoryId,
          difficulty: parsed.difficulty,
          questionType: parsed.questionType,
          answerFormat: parsed.answerFormat ?? null,
          questionText: parsed.questionText,
          optionsJson: parsed.options ? (parsed.options as Prisma.InputJsonValue) : Prisma.JsonNull,
          correctAnswerJson: parsed.correctAnswer as Prisma.InputJsonValue,
          acceptedAliasesJson: parsed.acceptedAliases
            ? (parsed.acceptedAliases as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          numericalTolerance: parsed.numericalTolerance ?? null,
          explanation: parsed.explanation ?? null,
          hint: parsed.hint ?? null,
          maxMarks: parsed.maxMarks,
          negativeMarks: parsed.negativeMarks,
          timeLimitSec: parsed.timeLimitSec ?? null,
          codeSnippet: parsed.codeSnippet ?? null,
          codeLanguage: parsed.codeLanguage ?? null,
          mathNotation: parsed.mathNotation ?? null,
          imageUrl: parsed.imageUrl ?? null,
          sourceRef: parsed.sourceRef ?? null,
          reviewStatus: parsed.reviewStatus,
          publicationStatus: parsed.publicationStatus,
          authorId: admin.id,
          reviewerId: parsed.reviewStatus === "APPROVED" ? admin.id : null,
        },
      });

      await tx.questionVersion.create({
        data: {
          questionId: created.id,
          version: 1,
          snapshotJson: {
            questionText: created.questionText,
            optionsJson: created.optionsJson,
            correctAnswerJson: created.correctAnswerJson,
            explanation: created.explanation,
          },
          editedById: admin.id,
          changeNote: "Initial version",
        },
      });

      return created;
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: admin.role,
      action: "QUESTION_CREATED",
      resource: "Question",
      resourceId: question.id,
      requestId,
      next: { code: question.code, publicationStatus: question.publicationStatus },
      ipAddress,
    });

    return apiSuccess({ question }, 201, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

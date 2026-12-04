import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { computeNextSpacedRepetition } from "@/lib/quiz-engine/selection";
import { apiError, apiSuccess, AppError, createRequestId } from "@/lib/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();

    // Pull published non-descriptive questions for flashcard revision (prioritizing due reviews)
    const dueReviews = await prisma.flashcardReview.findMany({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
      take: 15,
      include: {
        question: {
          include: { category: { select: { name: true } } },
        },
      },
    });

    if (dueReviews.length > 0) {
      return apiSuccess(
        {
          cards: dueReviews.map((r) => ({
            questionId: r.question.id,
            category: r.question.category.name,
            difficulty: r.question.difficulty,
            questionText: r.question.questionText,
            options: r.question.optionsJson,
            correctAnswer: r.question.correctAnswerJson,
            explanation: r.question.explanation,
            intervalDays: r.intervalDays,
          })),
        },
        200,
        requestId
      );
    }

    const fresh = await prisma.question.findMany({
      where: { publicationStatus: "PUBLISHED", reviewStatus: "APPROVED", isDemo: true },
      take: 12,
      include: { category: { select: { name: true } } },
    });

    return apiSuccess(
      {
        cards: fresh.map((q) => ({
          questionId: q.id,
          category: q.category.name,
          difficulty: q.difficulty,
          questionText: q.questionText,
          options: q.optionsJson,
          correctAnswer: q.correctAnswerJson,
          explanation: q.explanation,
          intervalDays: 1,
        })),
      },
      200,
      requestId
    );
  } catch (error) {
    return apiError(error, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const body = await req.json();
    const questionId = String(body.questionId ?? "");
    const rating = Number(body.rating);
    if (![1, 2, 3, 4].includes(rating)) {
      throw new AppError("Rating must be 1 (Again), 2 (Hard), 3 (Good), or 4 (Easy).", 400, "INVALID_RATING");
    }

    const existing = await prisma.flashcardReview.findUnique({
      where: { userId_questionId: { userId: user.id, questionId } },
    });

    const next = computeNextSpacedRepetition({
      easeFactor: existing?.easeFactor ?? 2.5,
      intervalDays: existing?.intervalDays ?? 1,
      repetitions: existing?.repetitions ?? 0,
      rating: rating as 1 | 2 | 3 | 4,
    });

    await prisma.flashcardReview.upsert({
      where: { userId_questionId: { userId: user.id, questionId } },
      update: {
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        repetitions: next.repetitions,
        lastReviewedAt: new Date(),
        nextReviewAt: next.nextReviewAt,
        lastRating: rating,
      },
      create: {
        userId: user.id,
        questionId,
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        repetitions: next.repetitions,
        lastReviewedAt: new Date(),
        nextReviewAt: next.nextReviewAt,
        lastRating: rating,
      },
    });

    return apiSuccess({ nextReviewAt: next.nextReviewAt, intervalDays: next.intervalDays }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

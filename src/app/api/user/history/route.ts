import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { buildCsv } from "@/lib/export/helpers";
import { apiError, apiSuccess, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format");

    const attempts = await prisma.attempt.findMany({
      where: {
        userId: user.id,
        status: { in: ["GRADED", "PUBLISHED"] },
        // Strict unpublished exam isolation
        OR: [{ examinationId: null }, { publishedAt: { not: null } }],
      },
      orderBy: { submittedAt: "desc" },
      take: 200,
      select: {
        id: true,
        title: true,
        mode: true,
        totalQuestions: true,
        correctCount: true,
        rawScore: true,
        maxScore: true,
        percentage: true,
        accuracy: true,
        passed: true,
        grade: true,
        timeSpentSec: true,
        submittedAt: true,
        examinationId: true,
      },
    });

    if (format === "csv") {
      const headers = [
        "Date (UTC)",
        "Title",
        "Mode",
        "Correct",
        "Total",
        "Percentage",
        "Accuracy",
        "Grade",
        "Status",
        "TimeSec",
      ];
      const rows = attempts.map((a) => [
        a.submittedAt?.toISOString().slice(0, 19).replace("T", " ") ?? "",
        a.title,
        a.mode,
        a.correctCount,
        a.totalQuestions,
        Number(a.percentage).toFixed(1),
        Number(a.accuracy).toFixed(1),
        a.grade ?? "",
        a.passed ? "PASS" : "FAIL",
        a.timeSpentSec,
      ]);
      const csv = buildCsv(headers, rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="quizapp-score-history.csv"',
        },
      });
    }

    return apiSuccess({ attempts }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId);
  }
}

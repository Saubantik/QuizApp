import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAdmin } from "@/lib/auth/session";
import { buildCsv, buildXlsxBuffer } from "@/lib/export/helpers";
import { apiError, createRequestId } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireApiAdmin();
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") ?? "csv").toLowerCase();
    const categoryId = searchParams.get("categoryId") || undefined;

    const questions = await prisma.question.findMany({
      where: { ...(categoryId ? { categoryId } : {}) },
      include: { category: { select: { name: true, slug: true } } },
      orderBy: { code: "asc" },
      take: 2000,
    });

    if (format === "json") {
      return new NextResponse(JSON.stringify(questions, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="quizapp-questions.json"',
        },
      });
    }

    const headers = [
      "Code",
      "Category",
      "Difficulty",
      "Type",
      "Status",
      "Question",
      "Options",
      "CorrectAnswer",
      "Explanation",
      "MaxMarks",
    ];

    const rows = questions.map((q) => [
      q.code,
      q.category.name,
      q.difficulty,
      q.questionType,
      q.publicationStatus,
      q.questionText,
      q.optionsJson ? JSON.stringify(q.optionsJson) : "",
      JSON.stringify(q.correctAnswerJson),
      q.explanation ?? "",
      Number(q.maxMarks),
    ]);

    if (format === "xlsx") {
      const buf = buildXlsxBuffer("Questions", headers, rows);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="quizapp-questions.xlsx"',
        },
      });
    }

    const csv = buildCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="quizapp-questions.csv"',
      },
    });
  } catch (error) {
    return apiError(error, requestId);
  }
}

import { describe, it, expect } from "vitest";
import { QuestionType } from "@prisma/client";
import { registerSchema, questionSchema, examinationSchema } from "@/lib/validation/schemas";
import { gradeSingleQuestion, summarizeAttempt } from "@/lib/scoring/engine";
import { buildCsv, buildIcsCalendar } from "@/lib/export/helpers";

describe("Security Regression & Integrity Tests", () => {
  it("registration schema rejects weak passwords and strips injected role fields", () => {
    const weak = registerSchema.safeParse({
      fullName: "Test User",
      username: "test_user",
      email: "test@example.com",
      password: "password",
      confirmPassword: "password",
      acceptTerms: true,
    });
    expect(weak.success).toBe(false);

    const injected = registerSchema.parse({
      fullName: "Test User",
      username: "test_user",
      email: "TEST@EXAMPLE.COM",
      password: "Str0ngPassword!",
      confirmPassword: "Str0ngPassword!",
      acceptTerms: true,
      role: "ADMIN", // Attempted privilege escalation payload
    });
    expect("role" in injected).toBe(false);
    expect(injected.email).toBe("test@example.com");
  });

  it("validates question and examination schemas strictly", () => {
    expect(
      questionSchema.safeParse({
        categoryId: "cat1",
        questionText: "Hi", // too short
        correctAnswer: "A",
      }).success
    ).toBe(false);

    expect(
      examinationSchema.safeParse({
        title: "Midterm",
        subject: "CS",
        scheduledStart: new Date().toISOString(),
        scheduledEnd: new Date(Date.now() + 3600000).toISOString(),
        questionIds: [], // must have at least 1 question
      }).success
    ).toBe(false);
  });

  it("grades MATCHING and ORDERING questions accurately and clamps negative percentages to 0%", () => {
    const ordering = gradeSingleQuestion({
      questionType: QuestionType.ORDERING,
      correctAnswer: ["1", "2", "3"],
      selectedAnswer: ["1", "2", "3"],
      maxMarks: 2,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: false,
    });
    expect(ordering.isCorrect).toBe(true);
    expect(ordering.marksAwarded).toBe(2);

    const matchingPartial = gradeSingleQuestion({
      questionType: QuestionType.MATCHING,
      correctAnswer: { A: "1", B: "2" },
      selectedAnswer: { A: "1", B: "9" },
      maxMarks: 2,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: true,
    });
    expect(matchingPartial.marksAwarded).toBe(1);

    const summary = summarizeAttempt(
      [
        { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: -1, maxMarks: 1 },
      ],
      50
    );
    expect(summary.rawScore).toBe(-1);
    expect(summary.percentage).toBe(0);
    expect(summary.passed).toBe(false);
  });

  it("builds formula-injection-safe CSV and valid ICS calendars", () => {
    const csv = buildCsv(["Name", "Formula"], [["Alice, Jr.", "=SUM(A1:A5)"]]);
    expect(csv).toContain('"Alice, Jr."');
    expect(csv).toContain("'=SUM(A1:A5)");

    const ics = buildIcsCalendar([
      {
        uid: "study-1",
        title: "Revise DBMS",
        start: new Date("2026-12-06T10:00:00.000Z"),
        durationMin: 45,
      },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:Revise DBMS");
    expect(ics).toContain("END:VCALENDAR");
  });
});

import { describe, it, expect } from "vitest";
import { QuestionType } from "@prisma/client";
import {
  gradeSingleQuestion,
  summarizeAttempt,
  calculateRewards,
  computeGradeLetter,
  normalizeTextAnswer,
} from "@/lib/scoring/engine";

describe("Server-Side Scoring Engine", () => {
  it("grades single choice with negative marking accurately without floating drift", () => {
    const correct = gradeSingleQuestion({
      questionType: QuestionType.SINGLE_CHOICE,
      correctAnswer: "B",
      selectedAnswer: "B",
      maxMarks: 1,
      negativeMarks: 0.25,
      applyNegativeMarking: true,
      allowPartialMarking: false,
    });
    expect(correct.isCorrect).toBe(true);
    expect(correct.marksAwarded).toBe(1);

    const wrong = gradeSingleQuestion({
      questionType: QuestionType.SINGLE_CHOICE,
      correctAnswer: "B",
      selectedAnswer: "A",
      maxMarks: 1,
      negativeMarks: 0.25,
      applyNegativeMarking: true,
      allowPartialMarking: false,
    });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.marksAwarded).toBe(-0.25);

    const unanswered = gradeSingleQuestion({
      questionType: QuestionType.SINGLE_CHOICE,
      correctAnswer: "B",
      selectedAnswer: null,
      maxMarks: 1,
      negativeMarks: 0.25,
      applyNegativeMarking: true,
      allowPartialMarking: false,
    });
    expect(unanswered.answered).toBe(false);
    expect(unanswered.marksAwarded).toBe(0);
  });

  it("supports multiple choice partial credit when no wrong option is chosen", () => {
    const partial = gradeSingleQuestion({
      questionType: QuestionType.MULTIPLE_CHOICE,
      correctAnswer: ["A", "B", "C"],
      selectedAnswer: ["A", "C"],
      maxMarks: 3,
      negativeMarks: 1,
      applyNegativeMarking: true,
      allowPartialMarking: true,
    });
    expect(partial.isCorrect).toBe(false);
    expect(partial.marksAwarded).toBe(2);

    const withWrong = gradeSingleQuestion({
      questionType: QuestionType.MULTIPLE_CHOICE,
      correctAnswer: ["A", "B"],
      selectedAnswer: ["A", "D"],
      maxMarks: 2,
      negativeMarks: 0.5,
      applyNegativeMarking: true,
      allowPartialMarking: true,
    });
    expect(withWrong.marksAwarded).toBe(-0.5);
  });

  it("grades fill-in-the-blank with normalization and accepted aliases", () => {
    expect(normalizeTextAnswer("  Recursive!  ")).toBe("recursive");
    const res = gradeSingleQuestion({
      questionType: QuestionType.FILL_BLANK,
      correctAnswer: "recursive",
      acceptedAliases: ["recursion"],
      selectedAnswer: "  Recursion. ",
      maxMarks: 1,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: false,
    });
    expect(res.isCorrect).toBe(true);
    expect(res.marksAwarded).toBe(1);
  });

  it("grades numerical answers within tolerance", () => {
    const pass = gradeSingleQuestion({
      questionType: QuestionType.NUMERICAL,
      correctAnswer: 3.1416,
      numericalTolerance: 0.01,
      selectedAnswer: "3.14",
      maxMarks: 2,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: false,
    });
    expect(pass.isCorrect).toBe(true);
    expect(pass.marksAwarded).toBe(2);

    const fail = gradeSingleQuestion({
      questionType: QuestionType.NUMERICAL,
      correctAnswer: 3.1416,
      numericalTolerance: 0.01,
      selectedAnswer: "3.2",
      maxMarks: 2,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: false,
    });
    expect(fail.isCorrect).toBe(false);
  });

  it("defers descriptive answers to manual grading", () => {
    const desc = gradeSingleQuestion({
      questionType: QuestionType.DESCRIPTIVE,
      correctAnswer: "Rubric text",
      selectedAnswer: "RISC uses fixed-length instructions...",
      maxMarks: 5,
      negativeMarks: 0,
      applyNegativeMarking: false,
      allowPartialMarking: false,
    });
    expect(desc.requiresManualGrade).toBe(true);
    expect(desc.isCorrect).toBeNull();
    expect(desc.marksAwarded).toBe(0);
  });

  it("summarizes attempts accurately and keeps practice mode out of competitive ranking points", () => {
    const summary = summarizeAttempt(
      [
        { answered: true, requiresManualGrade: false, isCorrect: true, marksAwarded: 1, maxMarks: 1 },
        { answered: true, requiresManualGrade: false, isCorrect: true, marksAwarded: 1, maxMarks: 1 },
        { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: -0.25, maxMarks: 1 },
        { answered: false, requiresManualGrade: false, isCorrect: false, marksAwarded: 0, maxMarks: 1 },
      ],
      40
    );
    expect(summary.rawScore).toBe(1.75);
    expect(summary.maxScore).toBe(4);
    expect(summary.percentage).toBe(43.75);
    expect(summary.passed).toBe(true);
    expect(computeGradeLetter(92)).toBe("A+");

    const practiceRewards = calculateRewards({
      mode: "PRACTICE",
      correctCount: 10,
      totalQuestions: 10,
      percentage: 100,
      passed: true,
      rankedEligible: true,
      timeSpentSec: 100,
      timeLimitSec: 0,
    });
    expect(practiceRewards.xp).toBeGreaterThan(0);
    expect(practiceRewards.rankingPoints).toBe(0);
  });
});

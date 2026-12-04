import { QuestionType } from "@prisma/client";

export interface QuestionGradingInput {
  questionType: QuestionType;
  correctAnswer: unknown;
  selectedAnswer: unknown;
  acceptedAliases?: string[] | null;
  numericalTolerance?: number | null;
  maxMarks: number;
  negativeMarks: number;
  applyNegativeMarking: boolean;
  allowPartialMarking: boolean;
}

export interface QuestionGradingResult {
  answered: boolean;
  requiresManualGrade: boolean;
  isCorrect: boolean | null;
  /** Exact marks rounded to 2 decimal places via integer centi-point math */
  marksAwarded: number;
}

export function toCentiPoints(value: number): number {
  return Math.round(value * 100);
}

export function fromCentiPoints(cp: number): number {
  return Math.round(cp) / 100;
}

export function normalizeTextAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,;:!?]+$/g, "");
}

function isAnswerEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string") return val.trim().length === 0;
  if (Array.isArray(val)) return val.length === 0;
  if (typeof val === "object") return Object.keys(val as Record<string, unknown>).length === 0;
  return false;
}

/**
 * Pure, deterministic server-side grading for a single question.
 * Uses integer centi-point math to avoid IEEE-754 floating-point drift.
 */
export function gradeSingleQuestion(input: QuestionGradingInput): QuestionGradingResult {
  const maxCp = toCentiPoints(Math.max(0, input.maxMarks));
  const negCp = input.applyNegativeMarking
    ? toCentiPoints(Math.max(0, input.negativeMarks))
    : 0;

  if (isAnswerEmpty(input.selectedAnswer)) {
    return {
      answered: false,
      requiresManualGrade: input.questionType === QuestionType.DESCRIPTIVE,
      isCorrect: false,
      marksAwarded: 0,
    };
  }

  if (input.questionType === QuestionType.DESCRIPTIVE) {
    return {
      answered: true,
      requiresManualGrade: true,
      isCorrect: null,
      marksAwarded: 0,
    };
  }

  switch (input.questionType) {
    case QuestionType.SINGLE_CHOICE:
    case QuestionType.TRUE_FALSE:
    case QuestionType.IMAGE_BASED:
    case QuestionType.CODE_BASED:
    case QuestionType.MATHEMATICAL: {
      // If correctAnswer is a string/boolean/number, compare normalized string
      if (Array.isArray(input.correctAnswer)) {
        return gradeMultipleChoice(
          input.correctAnswer.map(String),
          Array.isArray(input.selectedAnswer) ? input.selectedAnswer.map(String) : [String(input.selectedAnswer)],
          maxCp,
          negCp,
          input.allowPartialMarking
        );
      }
      const expected = normalizeTextAnswer(String(input.correctAnswer));
      const actual = normalizeTextAnswer(String(input.selectedAnswer));
      const aliases = (input.acceptedAliases ?? []).map(normalizeTextAnswer);
      const matched = actual === expected || aliases.includes(actual);
      return {
        answered: true,
        requiresManualGrade: false,
        isCorrect: matched,
        marksAwarded: fromCentiPoints(matched ? maxCp : -negCp),
      };
    }

    case QuestionType.MULTIPLE_CHOICE: {
      const expectedArr = Array.isArray(input.correctAnswer)
        ? input.correctAnswer.map(String)
        : [String(input.correctAnswer)];
      const actualArr = Array.isArray(input.selectedAnswer)
        ? input.selectedAnswer.map(String)
        : [String(input.selectedAnswer)];
      return gradeMultipleChoice(expectedArr, actualArr, maxCp, negCp, input.allowPartialMarking);
    }

    case QuestionType.FILL_BLANK:
    case QuestionType.SHORT_ANSWER: {
      const expectedList = Array.isArray(input.correctAnswer)
        ? input.correctAnswer.map((x) => normalizeTextAnswer(String(x)))
        : [normalizeTextAnswer(String(input.correctAnswer))];
      const aliases = (input.acceptedAliases ?? []).map(normalizeTextAnswer);
      const accepted = new Set([...expectedList, ...aliases]);
      const actual = normalizeTextAnswer(String(input.selectedAnswer));
      const matched = accepted.has(actual);
      return {
        answered: true,
        requiresManualGrade: false,
        isCorrect: matched,
        marksAwarded: fromCentiPoints(matched ? maxCp : -negCp),
      };
    }

    case QuestionType.NUMERICAL: {
      const expectedNum = Number(input.correctAnswer);
      const actualNum = Number(String(input.selectedAnswer).trim());
      const tolerance = Math.max(0, input.numericalTolerance ?? 0.0001);
      if (Number.isNaN(expectedNum) || Number.isNaN(actualNum)) {
        return {
          answered: true,
          requiresManualGrade: false,
          isCorrect: false,
          marksAwarded: fromCentiPoints(-negCp),
        };
      }
      const matched = Math.abs(actualNum - expectedNum) <= tolerance;
      return {
        answered: true,
        requiresManualGrade: false,
        isCorrect: matched,
        marksAwarded: fromCentiPoints(matched ? maxCp : -negCp),
      };
    }

    case QuestionType.ORDERING: {
      const expected = Array.isArray(input.correctAnswer)
        ? input.correctAnswer.map(String)
        : [];
      const actual = Array.isArray(input.selectedAnswer)
        ? input.selectedAnswer.map(String)
        : [];
      const exact =
        expected.length > 0 &&
        expected.length === actual.length &&
        expected.every((item, idx) => item === actual[idx]);
      return {
        answered: true,
        requiresManualGrade: false,
        isCorrect: exact,
        marksAwarded: fromCentiPoints(exact ? maxCp : -negCp),
      };
    }

    case QuestionType.MATCHING: {
      const expectedMap = (input.correctAnswer ?? {}) as Record<string, string>;
      const actualMap = (input.selectedAnswer ?? {}) as Record<string, string>;
      const keys = Object.keys(expectedMap);
      if (keys.length === 0) {
        return { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: 0 };
      }
      let correctPairs = 0;
      for (const k of keys) {
        if (actualMap[k] !== undefined && String(actualMap[k]) === String(expectedMap[k])) {
          correctPairs++;
        }
      }
      if (correctPairs === keys.length) {
        return { answered: true, requiresManualGrade: false, isCorrect: true, marksAwarded: fromCentiPoints(maxCp) };
      }
      if (input.allowPartialMarking && correctPairs > 0) {
        const partialCp = Math.round((maxCp * correctPairs) / keys.length);
        return { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: fromCentiPoints(partialCp) };
      }
      return { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: fromCentiPoints(-negCp) };
    }

    default:
      return { answered: true, requiresManualGrade: false, isCorrect: false, marksAwarded: 0 };
  }
}

function gradeMultipleChoice(
  expected: string[],
  actual: string[],
  maxCp: number,
  negCp: number,
  allowPartial: boolean
): QuestionGradingResult {
  const expectedSet = new Set(expected.map(normalizeTextAnswer));
  const actualSet = new Set(actual.map(normalizeTextAnswer));

  let correctSelected = 0;
  let wrongSelected = 0;
  for (const item of actualSet) {
    if (expectedSet.has(item)) correctSelected++;
    else wrongSelected++;
  }

  const exactMatch =
    wrongSelected === 0 &&
    correctSelected === expectedSet.size &&
    expectedSet.size > 0;

  if (exactMatch) {
    return {
      answered: true,
      requiresManualGrade: false,
      isCorrect: true,
      marksAwarded: fromCentiPoints(maxCp),
    };
  }

  if (allowPartial && wrongSelected === 0 && correctSelected > 0 && expectedSet.size > 0) {
    const partialCp = Math.round((maxCp * correctSelected) / expectedSet.size);
    return {
      answered: true,
      requiresManualGrade: false,
      isCorrect: false,
      marksAwarded: fromCentiPoints(partialCp),
    };
  }

  return {
    answered: true,
    requiresManualGrade: false,
    isCorrect: false,
    marksAwarded: fromCentiPoints(-negCp),
  };
}

export function computeGradeLetter(percentage: number): string {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "F";
}

export interface AttemptSummaryMetrics {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  rawScore: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  passed: boolean;
  grade: string;
  hasPendingManualGrading: boolean;
}

export function summarizeAttempt(
  items: Array<{
    answered: boolean;
    requiresManualGrade: boolean;
    isCorrect: boolean | null;
    marksAwarded: number;
    maxMarks: number;
    manuallyGraded?: boolean;
  }>,
  passingPercent: number
): AttemptSummaryMetrics {
  let answeredCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let rawCp = 0;
  let maxCp = 0;
  let hasPendingManualGrading = false;

  for (const item of items) {
    maxCp += toCentiPoints(item.maxMarks);
    rawCp += toCentiPoints(item.marksAwarded);

    if (!item.answered) {
      skippedCount++;
    } else {
      answeredCount++;
      if (item.requiresManualGrade && !item.manuallyGraded) {
        hasPendingManualGrading = true;
      } else if (item.isCorrect === true) {
        correctCount++;
      } else {
        incorrectCount++;
      }
    }
  }

  // Floor percentage at 0 even if negative marking produces a negative raw score
  const rawScore = fromCentiPoints(rawCp);
  const maxScore = fromCentiPoints(maxCp);
  const clampedRawCp = Math.max(0, rawCp);
  const percentage =
    maxCp > 0 ? Math.round((clampedRawCp / maxCp) * 10000) / 100 : 0;
  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 10000) / 100 : 0;
  const passed = percentage >= passingPercent;
  const grade = computeGradeLetter(percentage);

  return {
    totalQuestions: items.length,
    answeredCount,
    correctCount,
    incorrectCount,
    skippedCount,
    rawScore,
    maxScore,
    percentage,
    accuracy,
    passed,
    grade,
    hasPendingManualGrading,
  };
}

export function calculateRewards(params: {
  mode: string;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  rankedEligible: boolean;
  timeSpentSec: number;
  timeLimitSec: number;
}): { xp: number; rankingPoints: number } {
  const baseCompletionXp = 20;
  const correctXp = params.correctCount * 10;
  const passBonus = params.passed ? 25 : 0;
  const perfectBonus = params.totalQuestions >= 5 && params.percentage === 100 ? 40 : 0;
  const speedBonus =
    params.mode === "SPEED" && params.timeLimitSec > 0 && params.timeSpentSec < params.timeLimitSec * 0.6 && params.passed
      ? 20
      : 0;

  const xp = baseCompletionXp + correctXp + passBonus + perfectBonus + speedBonus;

  // Keep XP and competitive ranking points strictly separate; Practice/Flashcard modes never award ranking points
  if (!params.rankedEligible || params.mode === "PRACTICE" || params.mode === "FLASHCARD" || params.mode === "REVIEW_MISTAKES") {
    return { xp, rankingPoints: 0 };
  }

  const rankingPoints = Math.round((params.percentage / 100) * Math.min(params.totalQuestions, 30) * 5);
  return { xp, rankingPoints };
}

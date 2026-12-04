import { describe, it, expect } from "vitest";
import { Difficulty } from "@prisma/client";
import {
  secureShuffle,
  recommendNextDifficulty,
  computeMasteryLevel,
  computeNextSpacedRepetition,
} from "@/lib/quiz-engine/selection";
import { detectIntent } from "@/lib/assistant/engine";
import {
  sanitizeSpreadsheetCell,
  computeLevelFromXp,
  formatLabel,
  formatAnswerValue,
} from "@/lib/utils";
import { buildAllSeedQuestions } from "../../prisma/seed-data/questions";

describe("Quiz Engine, Adaptive Learning, Spaced Repetition & Seed Integrity", () => {
  it("shuffles arrays without losing or duplicating elements", () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const shuffled = secureShuffle(input);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(input);
  });

  it("steps difficulty up/down transparently based on accuracy and minimum sample", () => {
    const tooFew = recommendNextDifficulty(Difficulty.MEDIUM, 100, 2);
    expect(tooFew.nextDifficulty).toBe(Difficulty.MEDIUM);

    const stepUp = recommendNextDifficulty(Difficulty.MEDIUM, 90, 5);
    expect(stepUp.nextDifficulty).toBe(Difficulty.HARD);

    const stepDown = recommendNextDifficulty(Difficulty.MEDIUM, 30, 5);
    expect(stepDown.nextDifficulty).toBe(Difficulty.EASY);
  });

  it("classifies topic mastery using evidence thresholds", () => {
    expect(computeMasteryLevel(2, 100)).toBe("Insufficient Data");
    expect(computeMasteryLevel(16, 90)).toBe("Mastered");
    expect(computeMasteryLevel(8, 78)).toBe("Proficient");
    expect(computeMasteryLevel(8, 40)).toBe("Needs Practice");
  });

  it("advances SM-2 spaced repetition interval on Good/Easy and resets on Again", () => {
    const good1 = computeNextSpacedRepetition({
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 0,
      rating: 3,
    });
    expect(good1.repetitions).toBe(1);
    expect(good1.intervalDays).toBe(1);

    const good2 = computeNextSpacedRepetition({
      easeFactor: good1.easeFactor,
      intervalDays: good1.intervalDays,
      repetitions: good1.repetitions,
      rating: 3,
    });
    expect(good2.intervalDays).toBe(4);

    const again = computeNextSpacedRepetition({
      easeFactor: good2.easeFactor,
      intervalDays: good2.intervalDays,
      repetitions: good2.repetitions,
      rating: 1,
    });
    expect(again.repetitions).toBe(0);
    expect(again.intervalDays).toBe(1);
  });

  it("detects local Quiz Assistant intents accurately", () => {
    expect(detectIntent("What is my latest score?")).toBe("LATEST_SCORE");
    expect(detectIntent("Which topics should I improve?")).toBe("WEAK_TOPICS");
    expect(detectIntent("Show my upcoming examinations")).toBe("UPCOMING_EXAMS");
    expect(detectIntent("How is my leaderboard rank?")).toBe("LEADERBOARD");
  });

  it("neutralizes spreadsheet formula injection in CSV/XLSX exports", () => {
    expect(sanitizeSpreadsheetCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell("Normal Text")).toBe("Normal Text");
  });

  it("computes progressive learner levels from XP", () => {
    expect(computeLevelFromXp(0).level).toBe(1);
    expect(computeLevelFromXp(300).level).toBe(2);
    expect(computeLevelFromXp(1500).level).toBeGreaterThanOrEqual(3);
  });

  it("formats internal enums, settings keys, and answer values cleanly", () => {
    expect(formatLabel("REVIEW_MISTAKES")).toBe("Review Mistakes");
    expect(formatLabel("SINGLE_CHOICE")).toBe("Single Choice");
    expect(formatLabel("RESULTS_PUBLISHED")).toBe("Results Published");
    expect(formatLabel("registration_enabled")).toBe("Public User Registration");
    expect(formatLabel("ADMIN_LOGIN_SUCCESS")).toBe("Admin Login Success");

    const opts = [
      { id: "A", text: "Queue" },
      { id: "B", text: "Stack" },
    ];
    expect(formatAnswerValue("B", opts)).toBe("B. Stack");
    expect(formatAnswerValue(["A", "B"], opts)).toBe("A. Queue, B. Stack");
    expect(formatAnswerValue("true")).toBe("True");
    expect(formatAnswerValue(null)).toBe("Unanswered");
  });

  it("builds at least 1,000 unique, duplicate-free seed questions", () => {
    const questions = buildAllSeedQuestions();
    expect(questions.length).toBeGreaterThanOrEqual(1000);
    const codes = new Set(questions.map((q) => q.code));
    expect(codes.size).toBe(questions.length);
  });
});

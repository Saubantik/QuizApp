import crypto from "crypto";
import { Difficulty } from "@prisma/client";

/**
 * Unbiased Fisher-Yates shuffle using crypto.randomInt.
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

const DIFFICULTY_LADDER: Difficulty[] = [
  Difficulty.BEGINNER,
  Difficulty.EASY,
  Difficulty.MEDIUM,
  Difficulty.HARD,
  Difficulty.EXPERT,
];

/**
 * Transparent deterministic adaptive difficulty selector based on recent accuracy.
 */
export function recommendNextDifficulty(
  current: Difficulty,
  recentAccuracyPercent: number,
  sampleSize: number
): { nextDifficulty: Difficulty; reason: string } {
  if (sampleSize < 3) {
    return {
      nextDifficulty: current,
      reason: "Collecting at least 3 answered questions before adjusting difficulty.",
    };
  }
  const idx = DIFFICULTY_LADDER.indexOf(current);
  if (recentAccuracyPercent >= 80 && idx < DIFFICULTY_LADDER.length - 1) {
    const next = DIFFICULTY_LADDER[idx + 1]!;
    return {
      nextDifficulty: next,
      reason: `High recent accuracy (${Math.round(recentAccuracyPercent)}%) — stepping up to ${next}.`,
    };
  }
  if (recentAccuracyPercent <= 45 && idx > 0) {
    const next = DIFFICULTY_LADDER[idx - 1]!;
    return {
      nextDifficulty: next,
      reason: `Recent accuracy (${Math.round(recentAccuracyPercent)}%) indicates need for reinforcement — stepping down to ${next}.`,
    };
  }
  return {
    nextDifficulty: current,
    reason: `Accuracy (${Math.round(recentAccuracyPercent)}%) is in the optimal learning zone — maintaining ${current}.`,
  };
}

/**
 * Compute mastery label using minimum evidence thresholds.
 */
export function computeMasteryLevel(totalAnswered: number, accuracyPercent: number): string {
  if (totalAnswered < 5) return "Insufficient Data";
  if (accuracyPercent >= 85 && totalAnswered >= 15) return "Mastered";
  if (accuracyPercent >= 75) return "Proficient";
  if (accuracyPercent >= 55) return "Developing";
  return "Needs Practice";
}

/**
 * Transparent SM-2 inspired spaced-repetition scheduler.
 * rating: 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
 */
export function computeNextSpacedRepetition(params: {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  rating: 1 | 2 | 3 | 4;
}): {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: Date;
} {
  let { easeFactor, intervalDays, repetitions } = params;
  const quality = params.rating === 1 ? 1 : params.rating === 2 ? 3 : params.rating === 3 ? 4 : 5;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 4;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const nextReviewAt = new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000);
  return { easeFactor, intervalDays, repetitions, nextReviewAt };
}

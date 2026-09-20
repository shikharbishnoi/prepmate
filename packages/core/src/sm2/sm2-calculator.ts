import type { SM2GradeValue, SM2ReviewState } from './types.js';

/**
 * The SM-2 algorithm's ease-factor adjustment formula.
 *
 * From Wozniak's original paper:
 *   EF' = EF + (0.1 - (5 - grade) × (0.08 + (5 - grade) × 0.02))
 *
 * Breaking it down for intuition:
 *   - Grade 5 (Easy):  EF increases by +0.10  (topic feels easier over time)
 *   - Grade 4 (Good):  EF stays the same ±0.00 (neutral — no adjustment)
 *   - Grade 3 (Hard):  EF decreases by -0.14  (topic is harder, review sooner)
 *   - Grade 0 (Fail):  EF decreases by -0.80  (major penalty, clamped at 1.3)
 *
 * The result is clamped to a minimum of 1.3 to prevent intervals from
 * collapsing to near-zero for difficult topics.
 */
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const MASTERY_THRESHOLD = 5;

function adjustEaseFactor(currentEF: number, grade: SM2GradeValue): number {
  const delta = 0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02);
  return Math.max(MIN_EASE_FACTOR, currentEF + delta);
}

/**
 * Returns a fresh SM2ReviewState for a topic that has never been reviewed.
 *
 * Default values:
 *   - intervalDays: 0 (no interval — due immediately)
 *   - easeFactor: 2.5 (SM-2 standard starting difficulty)
 *   - successfulRecalls: 0
 *   - inRetryLoop: false
 */
export function createDefaultState(): SM2ReviewState {
  return {
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    successfulRecalls: 0,
    inRetryLoop: false,
  };
}

/**
 * Core SM-2 scheduling function.
 *
 * Takes the current review state and a grade, returns a NEW state object
 * with the updated interval, ease factor, recall count, and retry flag.
 * The input state is never mutated.
 *
 * Algorithm:
 *   1. If grade < 3 (Fail):
 *      - Reset interval to 1 day (start over)
 *      - Reset successfulRecalls to 0
 *      - Set inRetryLoop = true
 *      - Adjust ease factor (will be clamped at 1.3 minimum)
 *
 *   2. If grade >= 3 (Hard/Good/Easy):
 *      - If this is the 1st successful recall (or recovery from fail):
 *          interval = 1
 *      - If this is the 2nd successful recall:
 *          interval = 6
 *      - Otherwise:
 *          interval = round(previousInterval × easeFactor)
 *      - Increment successfulRecalls
 *      - Clear inRetryLoop
 *      - Adjust ease factor
 */
export function calculateNextReview(state: SM2ReviewState, grade: SM2GradeValue): SM2ReviewState {
  const newEaseFactor = adjustEaseFactor(state.easeFactor, grade);

  // Fail path: grade < 3
  if (grade < 3) {
    return {
      intervalDays: 1,
      easeFactor: newEaseFactor,
      successfulRecalls: 0,
      inRetryLoop: true,
    };
  }

  // Pass path: grade >= 3
  const newRecalls = state.successfulRecalls + 1;
  let newInterval: number;

  if (newRecalls === 1) {
    // First successful recall (or first pass after a fail/retry)
    newInterval = 1;
  } else if (newRecalls === 2) {
    // Second consecutive successful recall
    newInterval = 6;
  } else {
    // Third+ recall: expand by ease factor
    newInterval = Math.round(state.intervalDays * state.easeFactor);
  }

  return {
    intervalDays: newInterval,
    easeFactor: newEaseFactor,
    successfulRecalls: newRecalls,
    inRetryLoop: false,
  };
}

/**
 * Checks whether a topic has reached mastery.
 *
 * Per project-context.md: a topic is "Completed" once
 * successfulRecalls >= 5.
 */
export function isMastered(state: SM2ReviewState): boolean {
  return state.successfulRecalls >= MASTERY_THRESHOLD;
}

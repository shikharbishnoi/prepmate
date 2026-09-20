/**
 * SM-2 Grade Values
 *
 * These map to the learner's self-assessment of their recall quality
 * after reviewing a topic.
 *
 * From the original SM-2 paper by Piotr Wozniak:
 *   0 = Complete blackout (no recall at all)
 *   3 = Correct response recalled with serious difficulty
 *   4 = Correct response after a hesitation
 *   5 = Perfect response with no hesitation
 *
 * In PrepMate, grades 0–2 mean "fail" (interval resets) and 3–5 mean
 * "pass" (interval expands). The UI's Self-Assessment buttons map as:
 *   Fail → 0,  Hard → 3,  Good → 4,  Easy → 5
 *
 * We use a const object + derived union type instead of a TS enum because:
 *   - No runtime reverse-mapping baggage
 *   - Values are plain numbers, compatible with JSON/database storage
 *   - Same level of type safety via SM2GradeValue union
 */
export const SM2Grade = {
  Fail: 0,
  Hard: 3,
  Good: 4,
  Easy: 5,
} as const;

/** Union of valid SM-2 grade values: 0 | 3 | 4 | 5 */
export type SM2GradeValue = (typeof SM2Grade)[keyof typeof SM2Grade];

/**
 * The spaced-repetition scheduling state for a single (userId, topicId) pair.
 *
 * This is the data that the SM-2 algorithm reads and writes on each review.
 * It is stored in the database as part of the ReviewState record.
 *
 * Key invariants:
 *   - easeFactor >= 1.3 (hard floor from the SM-2 paper)
 *   - intervalDays >= 0 (0 means "new / never reviewed")
 *   - successfulRecalls >= 0
 *   - Mastery is reached when successfulRecalls >= 5
 */
export interface SM2ReviewState {
  /** Days until next review. 0 for topics that have never been reviewed. */
  intervalDays: number;

  /** Difficulty multiplier. Initialised at 2.5, minimum 1.3. */
  easeFactor: number;

  /** Count of consecutive successful recalls (grade >= 3). Mastery at >= 5. */
  successfulRecalls: number;

  /**
   * True when the learner just failed (grade < 3) and is re-reviewing
   * before the scheduler moves them to the next topic. Cleared on the
   * next successful recall.
   */
  inRetryLoop: boolean;
}

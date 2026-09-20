import { describe, it, expect } from 'vitest';
import { calculateNextReview, createDefaultState, isMastered } from './sm2-calculator.js';
import { SM2Grade } from './types.js';

describe('createDefaultState', () => {
  it('returns the correct initial state for a new topic', () => {
    const state = createDefaultState();

    expect(state).toEqual({
      intervalDays: 0,
      easeFactor: 2.5,
      successfulRecalls: 0,
      inRetryLoop: false,
    });
  });
});

describe('calculateNextReview', () => {
  // ──────────────────────────────────────────────
  // Passing grades (grade >= 3): interval expansion
  // ──────────────────────────────────────────────

  it('sets interval to 1 on the first successful recall', () => {
    const state = createDefaultState();
    const next = calculateNextReview(state, SM2Grade.Good);

    expect(next.intervalDays).toBe(1);
    expect(next.successfulRecalls).toBe(1);
    expect(next.inRetryLoop).toBe(false);
  });

  it('sets interval to 6 on the second successful recall', () => {
    const state = calculateNextReview(createDefaultState(), SM2Grade.Good);
    const next = calculateNextReview(state, SM2Grade.Good);

    expect(next.intervalDays).toBe(6);
    expect(next.successfulRecalls).toBe(2);
  });

  it('expands interval by easeFactor on the third+ successful recall', () => {
    // Build up to recalls=2, interval=6, EF=2.5 (default)
    let state = createDefaultState();
    state = calculateNextReview(state, SM2Grade.Good); // recalls=1, interval=1
    state = calculateNextReview(state, SM2Grade.Good); // recalls=2, interval=6

    const next = calculateNextReview(state, SM2Grade.Good);

    // interval = round(6 × EF). EF after two Good grades:
    // EF' = EF + (0.1 - (5-4) × (0.08 + (5-4) × 0.02)) = EF + 0.0
    // So EF stays 2.5 after a Good grade → interval = round(6 × 2.5) = 15
    // But we need the actual EF from the second review's output
    const expectedInterval = Math.round(6 * state.easeFactor);
    expect(next.intervalDays).toBe(expectedInterval);
    expect(next.successfulRecalls).toBe(3);
  });

  it('increases ease factor for an Easy (5) grade', () => {
    const state = createDefaultState(); // EF = 2.5
    const next = calculateNextReview(state, SM2Grade.Easy);

    // EF' = 2.5 + (0.1 - (5-5) × (0.08 + (5-5) × 0.02)) = 2.5 + 0.1 = 2.6
    expect(next.easeFactor).toBeCloseTo(2.6, 2);
  });

  it('decreases ease factor for a Hard (3) grade', () => {
    const state = createDefaultState(); // EF = 2.5
    const next = calculateNextReview(state, SM2Grade.Hard);

    // EF' = 2.5 + (0.1 - (5-3) × (0.08 + (5-3) × 0.02)) = 2.5 + (0.1 - 2×0.12) = 2.5 - 0.14 = 2.36
    expect(next.easeFactor).toBeCloseTo(2.36, 2);
  });

  // ──────────────────────────────────────────────
  // Failing grades (grade < 3): interval reset
  // ──────────────────────────────────────────────

  it('resets interval and recalls on a Fail grade, enters retry loop', () => {
    // Build up some progress first
    let state = createDefaultState();
    state = calculateNextReview(state, SM2Grade.Good); // recalls=1
    state = calculateNextReview(state, SM2Grade.Good); // recalls=2
    state = calculateNextReview(state, SM2Grade.Good); // recalls=3, interval=15

    const next = calculateNextReview(state, SM2Grade.Fail);

    expect(next.intervalDays).toBe(1);
    expect(next.successfulRecalls).toBe(0);
    expect(next.inRetryLoop).toBe(true);
  });

  it('never drops ease factor below 1.3 floor', () => {
    // Create a state with EF already at the minimum
    const state: ReturnType<typeof createDefaultState> = {
      intervalDays: 6,
      easeFactor: 1.3,
      successfulRecalls: 2,
      inRetryLoop: false,
    };

    const next = calculateNextReview(state, SM2Grade.Fail);

    expect(next.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it('clears inRetryLoop on a successful recall after a failure', () => {
    // Simulate: learner failed, is in retry loop, then passes
    const failedState: ReturnType<typeof createDefaultState> = {
      intervalDays: 1,
      easeFactor: 2.36,
      successfulRecalls: 0,
      inRetryLoop: true,
    };

    const next = calculateNextReview(failedState, SM2Grade.Good);

    expect(next.inRetryLoop).toBe(false);
    expect(next.intervalDays).toBe(1); // first successful recall → interval 1
    expect(next.successfulRecalls).toBe(1);
  });

  // ──────────────────────────────────────────────
  // Immutability: input state is never mutated
  // ──────────────────────────────────────────────

  it('does not mutate the input state object', () => {
    const state = createDefaultState();
    const original = { ...state };

    calculateNextReview(state, SM2Grade.Good);

    expect(state).toEqual(original);
  });
});

describe('isMastered', () => {
  it('returns true when successfulRecalls >= 5', () => {
    const state: ReturnType<typeof createDefaultState> = {
      intervalDays: 30,
      easeFactor: 2.5,
      successfulRecalls: 5,
      inRetryLoop: false,
    };

    expect(isMastered(state)).toBe(true);
  });

  it('returns false when successfulRecalls < 5', () => {
    const state: ReturnType<typeof createDefaultState> = {
      intervalDays: 15,
      easeFactor: 2.5,
      successfulRecalls: 4,
      inRetryLoop: false,
    };

    expect(isMastered(state)).toBe(false);
  });

  it('returns true when successfulRecalls exceeds 5', () => {
    const state: ReturnType<typeof createDefaultState> = {
      intervalDays: 60,
      easeFactor: 2.6,
      successfulRecalls: 8,
      inRetryLoop: false,
    };

    expect(isMastered(state)).toBe(true);
  });
});

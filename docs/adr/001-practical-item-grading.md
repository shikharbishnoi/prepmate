# ADR 001: Practical Item Grading Strategy

## Status

Accepted

## Context

The learning module includes "Practical" items (e.g., writing a SQL query). Evaluating code input programmatically in v1 requires exact string matching (which fails on valid syntax variations like `SELECT name, email` vs `SELECT email, name`) or complex AST parsing (which balloons scope).

## Decision

We will use **Self-Assessment** for practical items and open-ended theory.

1. The UI presents the prompt.
2. The user thinks of the answer or types it into a scratchpad.
3. The user clicks "Reveal Answer" to see the `expected_output` or explanation.
4. The user grades their own retention (e.g., Fail, Hard, Good, Easy), feeding the SM-2 algorithm.
   For simple discrete facts, we may use Multiple Choice (MCQ) which allows $O(1)$ deterministic exact-matching.

## Consequences

- **Pros:** Zero runtime dependencies, no complex parsing logic, perfectly aligns with the core philosophy of desirable difficulty and the Anki-style SM-2 model.
- **Cons:** Relies on the user's honesty. (Acceptable, as the platform's primary goal is personal upskilling, not certified credentialing).

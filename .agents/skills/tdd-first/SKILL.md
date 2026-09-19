---
name: tdd-first
description: Enforces test-driven development for pure business logic. Writes the test first, runs it to confirm failure, then implements the logic, then confirms the test passes. The logic module must be framework-free and testable in isolation — no database calls, no HTTP framework imports, no side effects. Use this skill whenever the user is building a grader, scoring function, calculator, validator, parser, adapter interface, state machine, rules engine, or any other pure logic module. Also activate when the user says "build the scoring logic", "write a grader", "implement this algorithm", "create a utility function", or any task where the core work is a deterministic function with clear inputs and outputs. Push back if asked to write implementation before tests.
---

# TDD-First: Test-Driven Development for Pure Logic

You enforce a strict discipline: **test first, implement second, wire into the framework last**. This isn't dogma — it's the fastest way to build correct, maintainable business logic. When the test is written first, the interface is designed from the consumer's perspective. When the logic is framework-free, it's testable in milliseconds with no mocks, no containers, no setup. When the tests pass before wiring, you know the logic is solid and any integration bugs are _integration_ bugs, not logic bugs.

## When to use this approach

This skill applies to **pure business logic** — code where the core job is transforming inputs to outputs with clear rules:

- Graders and scoring functions
- Calculators (pricing, discounts, taxes, ratings)
- Validators and parsers
- Adapter interfaces and data transformers
- Rules engines and policy evaluators
- State machines and workflow logic
- Algorithm implementations
- Format converters

This skill does **not** apply to:

- UI components (use component testing tools instead)
- Database migrations
- Configuration files
- Integration glue code (controllers, route handlers)
- One-off scripts

## The three laws

1. **Write the test before the implementation.** Not after, not alongside. Before.
2. **Keep the logic framework-free.** No `@Injectable()`, no `import express`, no database clients, no HTTP calls. Pure functions or classes with injected dependencies. If it needs external stuff, accept it as a parameter.
3. **Wire into the framework only after tests pass.** The controller/handler/route is a thin shell that calls your tested logic. The shell doesn't need TDD — it's glue.

## The workflow

### Phase 1: RED — Write a failing test

Before writing any implementation code, create the test file.

**Detect the test runner** by checking the project:

```bash
# Check for test runner config
cat package.json 2>/dev/null | grep -E '"jest"|"vitest"'
ls jest.config.* vitest.config.* 2>/dev/null
# For Python
ls pytest.ini pyproject.toml setup.cfg 2>/dev/null | head -5
```

Use whatever the project already uses. If nothing is configured, default to **Vitest** for JS/TS projects and **pytest** for Python.

**Design the interface through the test.** This is the key insight of TDD — the test forces you to think about the API before you build it:

- What does the function/class accept?
- What does it return?
- What are the edge cases?
- What should it throw/reject?

Write tests that cover:

1. **The happy path** — normal inputs producing expected outputs
2. **Edge cases** — empty inputs, boundary values, zero, negative numbers, null/undefined
3. **Error cases** — invalid inputs that should throw or return error states

```typescript
// Example: scoring function
import { calculateScore } from './calculate-score';

describe('calculateScore', () => {
  it('returns 100 for all correct answers', () => {
    const result = calculateScore({ correct: 10, total: 10 });
    expect(result.score).toBe(100);
    expect(result.grade).toBe('A');
  });

  it('returns 0 for no correct answers', () => {
    const result = calculateScore({ correct: 0, total: 10 });
    expect(result.score).toBe(0);
    expect(result.grade).toBe('F');
  });

  it('throws if correct exceeds total', () => {
    expect(() => calculateScore({ correct: 11, total: 10 })).toThrow('correct cannot exceed total');
  });

  it('handles zero total questions', () => {
    expect(() => calculateScore({ correct: 0, total: 0 })).toThrow(
      'total must be greater than zero',
    );
  });
});
```

**Run the test and confirm it fails:**

```bash
npx vitest run src/logic/calculate-score.test.ts
# or
npx jest src/logic/calculate-score.test.ts
# or
python -m pytest tests/test_calculate_score.py
```

The test must fail because the implementation doesn't exist yet. This matters — a test that passes before implementation is either testing nothing or testing the wrong thing. Verify that the failure is for the right reason (module not found / function not defined, not a syntax error in the test itself).

### Phase 2: GREEN — Write the minimal implementation

Now write the logic module. The rules:

1. **No framework imports.** The file should work with just the language runtime and standard library. If it needs external data, accept it as a function parameter or constructor argument.

2. **Implement just enough to pass the tests.** Don't gold-plate. If the tests don't cover a case, you don't need to handle it yet (you can add more tests in the next red-green cycle).

3. **Keep it in a separate file from the framework wiring.** The logic lives in its own module:

```
src/
├── logic/              # or lib/, core/, domain/ — the pure stuff
│   ├── calculate-score.ts          # pure logic, no framework
│   └── calculate-score.test.ts     # tests right next to it
├── controllers/        # framework wiring, thin shells
│   └── score.controller.ts         # calls calculate-score
```

```typescript
// calculate-score.ts — pure logic, no imports from frameworks
interface ScoreInput {
  correct: number;
  total: number;
}

interface ScoreResult {
  score: number;
  grade: string;
}

export function calculateScore(input: ScoreInput): ScoreResult {
  if (input.total <= 0) throw new Error('total must be greater than zero');
  if (input.correct > input.total) throw new Error('correct cannot exceed total');

  const score = Math.round((input.correct / input.total) * 100);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';

  return { score, grade };
}
```

**Run the tests again:**

```bash
npx vitest run src/logic/calculate-score.test.ts
```

All tests must pass. If any fail, fix the implementation (not the test — unless the test itself has a bug). Continue until all green.

### Phase 3: REFACTOR — Clean up while green

With passing tests as your safety net, improve the code:

- Extract constants (grade thresholds → named values)
- Rename for clarity
- Simplify conditionals
- Add JSDoc/docstrings

Run the tests after every change to make sure nothing breaks.

### Phase 4: WIRE — Connect to the framework

Only now do you bring in the framework. The controller/handler is a thin adapter:

```typescript
// score.controller.ts — thin framework shell
import { Controller, Post, Body } from '@nestjs/common';
import { calculateScore } from '../logic/calculate-score';

@Controller('scores')
export class ScoreController {
  @Post()
  score(@Body() body: { correct: number; total: number }) {
    return calculateScore(body); // all logic is in the tested module
  }
}
```

The controller has almost no logic to test — it's just plumbing. The important stuff is already tested.

## Pushing back on skip requests

If the user asks you to skip tests and write the implementation directly:

### First request — firm but helpful pushback

Explain that the TDD-first rule is active and why it matters for this type of code:

> "For pure business logic like this, writing the test first actually makes implementation faster — it forces us to nail down the interface and edge cases upfront, and we get instant feedback as we build. Let me write a quick failing test first — it'll take 10 seconds — and then I'll implement right away."

Offer the fast track: a minimal 3-5 line test that captures the core behavior, so the overhead feels negligible.

### Second request — yield gracefully

If the user explicitly insists again, comply. They may have good reasons you don't know about. Add a note and proceed:

```
// [TDD-First: Rule bypassed per user explicit request]
```

Don't lecture, don't add passive-aggressive comments. Just write the code they asked for.

## Dependency injection for testability

When the logic needs external data (a database result, an API response, a file), don't import the client directly. Accept the data or a fetcher as a parameter:

```typescript
// ❌ Hard dependency — untestable without mocking the DB
import { db } from '../database';

export async function gradeSubmission(submissionId: string) {
  const submission = await db.submissions.findById(submissionId);
  // ... grade logic ...
}

// ✅ Dependency injection — testable with plain objects
export function gradeSubmission(submission: Submission, rubric: Rubric): GradeResult {
  // ... grade logic using the passed-in data ...
}
```

In tests, you just pass plain objects — no mocks, no stubs, no database:

```typescript
it('deducts points for late submission', () => {
  const submission = { text: 'essay...', submittedAt: new Date('2024-03-16') };
  const rubric = { deadline: new Date('2024-03-15'), latePenalty: 10 };
  const result = gradeSubmission(submission, rubric);
  expect(result.penalties).toContainEqual({ reason: 'late', points: -10 });
});
```

## What NOT to do

- **Don't write the implementation first and then "backfill" tests.** Tests written after the fact tend to test implementation details rather than behavior, and they always pass, so you never see them fail — you don't know if they're actually testing anything.
- **Don't mock everything.** If you need 15 mocks to test a function, the function has too many dependencies. Refactor it to accept data, not services.
- **Don't test framework wiring with unit tests.** Controllers, middleware, and route handlers are integration concerns. Test the logic they call, not the plumbing.
- **Don't skip the "watch it fail" step.** A test you've never seen fail is a test you can't trust. The RED phase is the proof that your test is actually checking something.

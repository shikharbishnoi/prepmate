# Architecture & Implementation Overview

This document serves as a historical record and architectural guide for what has been built in the PrepMate platform during Tasks 1, 2, and 3.

---

## 1. Task 1: Monorepo & Infrastructure

**Goal:** Initialize a scalable, strict, and fast monorepo structure without writing domain logic yet.

### What was built

- **Workspace:** Set up a Turborepo monorepo (`npm workspaces`) to manage dependencies and task orchestration (build, lint, test).
- **Frontend (`apps/web`):** Scaffolded a Next.js 16 (App Router) application configured with Tailwind CSS v4. Runs on port 3000.
- **Backend (`apps/api`):** Scaffolded a NestJS 12 application configured with ESM and Vitest (for faster testing than Jest). Runs on port 3001 to prevent conflicts.
- **Tooling:** Enforced strict code quality with a shared `.prettierrc`, `oxlint` (a blazingly fast Rust-based linter), and a `husky` pre-commit hook that runs `lint-staged`.

### Why it was built this way

- **Monorepo:** Allows us to share TypeScript interfaces and pure domain logic (like the SM-2 calculator) across both the React frontend and NestJS backend without publishing to npm.
- **ESM & Vitest:** The Node.js ecosystem is moving strictly to ESM. We configured NestJS and Vitest to support ESM out-of-the-box to avoid future technical debt with module resolution.

---

## 2. Task 2: Core Domain Logic (The SM-2 Calculator)

**Goal:** Build the spacing repetition algorithm as a pure, framework-free module using strict Test-Driven Development (TDD).

### What was built

- **Core Package (`packages/core`):** A standalone TypeScript library inside the monorepo.
- **Type Definitions:** Created strict interfaces for `SM2ReviewState` and `SM2Grade`. Grades are mapped to numbers: Fail (0), Hard (3), Good (4), Easy (5).
- **Algorithm Implementation:** Implemented Wozniak's original SM-2 algorithm (`sm2-calculator.ts`).
  - Tracks `intervalDays`, `easeFactor`, `successfulRecalls`, and `inRetryLoop`.
  - Ensures the `easeFactor` never drops below `1.3`.
  - Marks a topic as "Mastered" when consecutive successful recalls reach `5`.
- **TDD Workflow:** We wrote 13 unit tests _before_ writing the implementation (the RED phase), implemented the logic (the GREEN phase), and verified 100% passing tests in 2ms.

### Why it was built this way

- **Pure Functions:** The SM-2 calculator relies on no external dependencies (no NestJS, no Prisma, no database). It takes a state object and returns a _new_ state object (immutability). This makes it trivially testable and usable anywhere (e.g., if we later want to run optimistic calculations on the frontend).
- **TDD-First:** Business logic like spaced repetition has strict mathematical edge cases. Writing tests first guarantees we handle failure resets and interval expansions correctly.

---

## 3. Task 3: Database Schema & Prisma Migrations

**Goal:** Map the domain model defined in `project-context.md` to a PostgreSQL database using Prisma.

### What was built

- **Schema Design (`apps/api/prisma/schema.prisma`):** Modeled the 10 core entities:
  1. `User`, `Skill`, `Topic`, `Item` (Core learning hierarchy)
  2. `TopicSelection` (Opt-in study plan)
  3. `ReviewState` (The database storage for the SM-2 algorithm)
  4. `QuizSubmission` (High-water mark for skill assessments)
  5. `InterviewQuestion`, `InterviewSession`, `InterviewResponse` (Mock interview tracking)
- **Database Migration:** Bootstrapped the local PostgreSQL database via Docker Compose and applied the first migration (`init_schema`).
- **Prisma 7 Configuration:** Aligned the project to Prisma 7 standards, moving the `DATABASE_URL` out of `schema.prisma` and into a dedicated `prisma.config.ts` file.

### Why it was built this way

- **Composite Unique Keys:** `ReviewState` and `TopicSelection` use `@@unique([userId, topicId])`. This is a strict database-level guarantee that a user can only have exactly _one_ scheduling state for a specific topic, preventing conflicting "next due" dates.
- **Decoupled Engines:** Notice that `InterviewSession` links to `Skill`, but has _no relationship_ to `ReviewState`. This honors the domain rule: mock interviews are separate assessments and do not impact a user's spaced-repetition flashcard intervals.
- **JSON Payloads:** The `Item.contentPayload` and `InterviewQuestion.expectedRubric` are stored as `Json`. This allows us to support multiple question types (MCQ vs. Open-ended Practical) without bloating the table with null columns. The shape of the JSON is enforced by TypeScript interfaces in `packages/core`.
- **Performance Indexes:** Explicit `@@index` constraints were added to every foreign key to ensure fast JOINs, as PostgreSQL does not auto-index foreign keys.

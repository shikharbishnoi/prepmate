# PrepMate Architecture Overview

This document outlines the architectural decisions, structure, and boundaries of the PrepMate learning platform.

## 1. Monorepo Structure

We use **Turborepo** to manage our codebase as a monorepo, promoting code sharing and strict domain boundaries.

### Workspaces

- `apps/web`: The Next.js frontend application (App Router). Handles user interface and client-side state.
- `apps/api`: The NestJS REST backend. Handles HTTP routing, authentication, and database access.
- `packages/core`: A framework-agnostic TypeScript library containing pure business logic (like the SM-2 algorithm).

### Why this structure?

By isolating core logic in `packages/core`, we ensure that critical domain rules can be tested purely without the overhead of HTTP frameworks or database connections. The `api` simply imports and coordinates these pure functions.

---

## 2. Technology Stack

### Backend (`apps/api` & `packages/core`)

- **Framework:** NestJS (Node.js) with native ECMAScript Modules (ESM).
- **Database:** PostgreSQL.
- **ORM:** Prisma 7 with the `@prisma/adapter-pg` driver adapter for connection pooling.
- **Authentication:** Custom JWT-based authentication using `@nestjs/jwt` and `bcrypt`.
- **Testing:** Vitest (for both unit and e2e testing).

### Frontend (`apps/web`)

For a detailed breakdown of the Next.js App Router, our State Management philosophy (TanStack Query vs Zustand), the Design System, and the complete UI UX flow, see the dedicated [Frontend Architecture Document](./frontend-architecture.md).

---

## 3. Database Schema

The database is designed around strict relational constraints.

### Core Entities

- **User:** The authenticated student.
- **Skill:** A top-level learning domain (e.g., "Spanish", "Git", "React").
- **Topic:** A specific concept within a skill (e.g., "Present Tense Verbs"). Topics are ordered by `difficultyTier` and `orderIndex`.
- **Item:** Specific content blocks (theory or practical exercises) attached to a Topic.

### Learning & State Tracking

The learning loop is strictly divided into two phases:

1. **Acquisition (Learn Page):** Users read the foundational Markdown `lessonText` and practice via interactive sandboxes (`ItemType.PRACTICAL`). At this stage, they are not yet enrolled.
2. **Retention (Study Dashboard):** Once the user explicitly completes the lesson, they are enrolled in the topic, triggering the creation of a `ReviewState`. This unlocks the topic for daily SM-2 spaced repetition (flashcards).

- **TopicSelection:** Tracks which topics a user has explicitly enrolled in.
- **ReviewState:** The heart of the spaced repetition engine. Stores the SM-2 metrics (`easeFactor`, `intervalDays`, `successfulRecalls`, `inRetryLoop`, `nextDueAt`) for a specific User-Topic pair.
- **Note on Grading:** We use "Self-Assessed Grading" for practical items. The student grades their own recall (0-5) which directly feeds the SM-2 engine's algorithm (as outlined in ADR 001).

### Evaluation

- **QuizSubmission:** Tracks scores for end-of-topic or end-of-skill quizzes.
- **InterviewSession / InterviewQuestion:** Separate from standard topics. Used for dynamic mock interviews. The platform supports two grading models:
  1. **Self-Assessment:** Users practice out loud and self-grade (0-5) against a frontend rubric.
  2. **Simulator Mode (AI-Evaluated):** Users submit transcript-only responses. A dedicated `/evaluate-and-complete` backend endpoint passes the entire session to a generative LLM (Google Gemini 3.8 Flash, with automatic fallbacks to 3.5/3.1) configured with `responseMimeType: "application/json"`. The LLM holistically evaluates the responses, providing structured scores and `feedbackNotes` which are saved back to the database.

  Note: While the schema maps a session to a single primary `skillId`, the API dynamically supports fetching questions across multiple skills during the session.

---

## 4. Authentication Flow

We avoid bloated middleware like Passport in favor of a lean, custom implementation.

1. **Login/Register:** Validates credentials and issues a signed JSON Web Token (JWT). The payload contains the user's ID (`sub`).
2. **JwtAuthGuard:** A custom NestJS Guard intercepts protected routes, extracts the Bearer token, verifies it, and attaches the payload to `request.user`.
3. **@CurrentUser Decorator:** Route controllers use this parameter decorator to cleanly inject the user's ID into the method scope, ensuring database queries are strictly scoped to the authenticated user.

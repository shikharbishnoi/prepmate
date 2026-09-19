# Engineering Standards & Tech Stack

## Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, TanStack Query.
- **Backend:** NestJS, Prisma, PostgreSQL.
- **Infrastructure:** Docker Compose for local database.

## Testing & Architecture (TDD First)

- Core business logic (SM-2 algorithm, grading calculators, progress percentages) MUST be written as pure, framework-free TypeScript modules.
- **Write unit tests for core logic BEFORE wiring them into NestJS services or Prisma repositories.**
- The database schema is the source of truth for relationships. Do not duplicate state (e.g., do not store a "Path Progress" integer if it can be derived relationally).

## Git & Quality Control

- **Conventional Commits:** All commit messages must follow `type(scope): description` (e.g., `feat(auth): implement JWT guard`, `test(sm2): add interval calculation tests`).
- **Security:** Strict `.env` hygiene. Never commit real secrets. Validate all environment variables at application startup.
- **Code Quality:** Use ESLint and Prettier. We will integrate Husky pre-commit hooks for linting and testing.

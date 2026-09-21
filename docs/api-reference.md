# PrepMate API Reference

This document provides a reference for the REST endpoints exposed by the NestJS backend (`apps/api`).

## Base URL

Local Development: `http://localhost:3001`

---

## Authentication (`/auth`)

All routes in the application (except `/auth`) require a Bearer token in the `Authorization` header.

### `POST /auth/register`

Registers a new user and returns a JWT.

- **Body:** `{ email: string, password: string, name: string }`
- **Response:** `{ access_token: string }`

### `POST /auth/login`

Authenticates a user and returns a JWT.

- **Body:** `{ email: string, password: string }`
- **Response:** `{ access_token: string }`
- **Errors:** `401 Unauthorized` for bad credentials.

---

## Content Delivery (`/skills` & `/topics`)

Endpoints for retrieving the curriculum. Requires Authentication.

### `GET /skills`

Retrieves all top-level learning domains.

- **Response:** `Array<{ id: number, name: string, slug: string }>`

### `GET /skills/:skillId/topics`

Retrieves the study plan for a specific skill, ordered by difficulty and sequence.

- **Response:** `Array<{ id: number, title: string, difficultyTier: number, orderIndex: number, ... }>`

### `GET /topics/:id`

Retrieves a specific topic along with all its attached content blocks (theory and practical items).

- **Response:** `{ id: number, title: string, items: Array<Item>, ... }`
- **Errors:** `404 Not Found` if topic does not exist.

---

## Study Engine (`/study`)

Endpoints for managing spaced repetition review state and enrollments. Requires Authentication.
These endpoints automatically scope all queries and mutations to the authenticated user via the JWT payload.

### `POST /study/enroll/:topicId`

Enrolls the current user in a topic, initializing a default SM-2 review state (due immediately).

- **Response:** `{ success: true, message: string }`
- **Errors:** `409 Conflict` if the user is already enrolled.

### `GET /study/due`

Retrieves all topics that the user is currently enrolled in and are due for review (`nextDueAt <= now`). Includes nested items for flashcard rendering.

- **Response:** `Array<ReviewState & { topic: Topic & { items: Array<Item> } }>`

### `POST /study/reviews`

Submits a grade for a topic, recalculating the next SM-2 interval.

- **Body:** `{ topicId: number, grade: number }` (Grade must be 0-5, where 0=Fail, 3=Hard, 4=Good, 5=Easy).
- **Response:** Returns the updated `ReviewState` record showing the new `easeFactor` and `nextDueAt`.
- **Errors:** `404 Not Found` if the user is not enrolled in the topic.

# PrepMate API Reference

This document provides a reference for the REST endpoints exposed by the NestJS backend (`apps/api`).

## Base URL

Local Development: `http://localhost:3001`

> [!NOTE]
> The API reference is automatically generated via OpenAPI (Swagger).
>
> To view and interact with the endpoints, start the API:
>
> ```bash
> npm run dev --workspace=apps/api
> ```
>
> Then navigate to **http://localhost:3001/api** in your browser.

## High-Level Overviews

### Interviews (`/interviews`)

Manages AI-driven mock interview sessions. The module supports two modes:

| Mode                | Flow                                                                      | Scoring          |
| ------------------- | ------------------------------------------------------------------------- | ---------------- |
| **Self-Assessment** | User speaks → self-grades 0-5 via rubric → `submit-response` → `complete` | Frontend rubric  |
| **Simulator**       | User speaks → `submit-response` (no score) → `evaluate-and-complete`      | Gemini 1.5 Flash |

**Endpoints:**

- `GET /interviews/:sessionId`: Fetches a session and its remaining pending questions (hydrates page on refresh).
- `POST /interviews/start`: Initiates a new session for a given skill and returns randomly selected questions.
- `POST /interviews/:sessionId/submit-response`: Submits a transcript for a specific question. `score` is now **optional** — omit it in Simulator Mode.
- `POST /interviews/:sessionId/complete`: Closes the session and computes the final average from self-assessed scores.
- `POST /interviews/:sessionId/evaluate-and-complete` ⭐ **NEW**: **Simulator Mode only.** Passes all transcripts to `gemini-1.5-flash` with `responseMimeType: "application/json"` to guarantee structured output. Evaluates all responses holistically, writes `score` and `feedbackNotes` back to each `InterviewResponse`, calculates `overallScore`, and marks the session `COMPLETED`. Requires `GEMINI_API_KEY` environment variable.

> [!NOTE]
> The AI evaluator uses native JSON mode (`responseMimeType: "application/json"`) to guarantee a clean, parseable response without Markdown fences. See `api-tests/simulator-evaluate.http` for a complete E2E test flow.

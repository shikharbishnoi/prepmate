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

Manages AI-driven mock interview sessions.

- `POST /interviews/start`: Initiates a new session for a given set of skills and returns randomly selected questions.
- `POST /interviews/:sessionId/submit-response`: Submits an LLM-graded transcript for a specific question within the session.
- `POST /interviews/:sessionId/complete`: Closes the session and calculates the final average score.

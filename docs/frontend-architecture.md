# Frontend Architecture (`apps/web`)

This document outlines the architectural decisions, structure, and boundaries of the PrepMate Next.js frontend application.

## 1. Tech Stack & App Router

We utilize **Next.js 15 (React 19)** utilizing the **App Router** paradigm.

- **Routing:** Pages are strictly nested inside the `src/app` directory. We use Server Components by default for layouts (e.g., `layout.tsx`) to handle static structure, and selectively use `"use client"` directives for interactive trees (e.g., dashboards, flashcards).
- **Aliases:** We use the `@web/*` alias to strictly map to `apps/web/src/*`, ensuring robust imports independent of relative file depth.

## 2. The Learning Loop UX

PrepMate's pedagogical flow is explicitly divided into two phases to maximize both immediate comprehension and long-term retention.

1. **Acquisition (`/learn/[topicId]`):**
   - _The Goal:_ Deep initial understanding.
   - _The UI:_ A focused, distraction-free Markdown reader using `@tailwindcss/typography` (`prose` classes). It includes interactive **Practical Sandboxes** where users can experiment with code and compare solutions.
2. **The Bridge (Self-Assessment & Enrollment):**
   - In the Practical Sandbox, users must check an "I understand" checkbox after viewing the expected output. This satisfies **ADR 001** (Self-Assessed Grading). Clicking "Complete Lesson" triggers a background enrollment mutation (`useEnroll`), adding the topic to the user's active spaced-repetition queue.
3. **Retention (`/study`):**
   - _The Goal:_ Combating the forgetting curve.
   - _The UI:_ The Study Dashboard aggregates due topics. Clicking "Start Review" opens the SM-2 flashcard engine (`/study/[topicId]`). Users grade their recall (0-5), which computes the next optimal review interval.

## 3. State Management Strategy

We maintain a strict architectural split between server state and client state.

### Server State (TanStack Query)

- **Role:** Managing asynchronous server data, caching, background refetching, and deduping.
- **Pattern:** We abstract all API calls into custom hooks (e.g., `useDueTopics`, `useSubmitReview`).
- **Invalidation:** Mutations (like enrolling or submitting a review) use `queryClient.invalidateQueries()` in their `onSuccess` callbacks. This marks cached data as stale, instantly triggering a background refetch and seamlessly updating the UI (like the "Due Today" queue) without a hard page reload.

### Client State (Zustand)

- **Role:** Global, synchronous client state.
- **Usage:** Currently used exclusively for the Authentication session (`useAuthStore`). It tracks the JWT token and the `isAuthenticated` boolean, instantly propagating login/logout state to the Navbar and protected route guards.

## 4. Data Fetching & Auth Flow

- **Axios Interceptor (`api-client.ts`):** All network requests go through a singleton Axios instance.
- **JWT Injection:** A request interceptor automatically pulls the JWT from localStorage and attaches it to the `Authorization` header.
- **Global 401 Handling:** A response interceptor watches for `401 Unauthorized` errors. If the token expires, it triggers the Zustand store's `logout()` action and safely redirects the user to the `/login` page, ensuring a secure and seamless auth flow.

## 5. Design System

- **Tailwind CSS v4:** We use utility-first CSS, avoiding monolithic CSS files.
- **shadcn/ui (Radix Primitives):** We do _not_ use bloated component libraries. Instead, we use `shadcn/ui` to generate unstyled, highly accessible Radix UI primitives directly into our codebase (`src/components/ui`). We style them using Tailwind for a bespoke, premium look (utilizing slate colors, dark mode CSS variables, and glassmorphism where appropriate).
- **Typography:** Markdown content is rendered via `react-markdown` and styled beautifully using the official `@tailwindcss/typography` plugin.

## 6. Form Handling & Validation

- **Forms:** We use `react-hook-form` for performant, uncontrolled form state management (preventing unnecessary re-renders on every keystroke).
- **Validation:** Forms are tightly coupled with **Zod** schema validation via `@hookform/resolvers`. This guarantees strict, type-safe runtime validation for things like Login and Registration payloads before they ever hit the Axios client.

## 7. Web Speech API Integration (Mock Interviews)

The Mock Interview feature relies heavily on the browser's native `SpeechSynthesis` and `SpeechRecognition` APIs. It supports two distinct UI flows:

### 1. Manual Self-Assessment (`/interviews/[sessionId]`)

- **State Management:** The recognition instance is stored in a `useRef` to maintain stability across React renders. The transcript is tracked in `useState`.
- **Fallback Support:** If the Speech API is unsupported, the UI gracefully degrades to a standard `<textarea>`.
- **Self Assessment (ADR 002):** Once recording stops, the UI reveals the `expectedRubric`. The user grades their own transcript (0-5) before submitting.

### 2. Premium AI Simulator (`/simulator/[sessionId]`)

This mode strictly orchestrates the interview flow to mimic a real human conversation using a State Machine and an animated AI Orb.

**The State Machine:**
`type SessionState = 'INTERVIEWER_SPEAKING' | 'USER_TURN' | 'PROCESSING'`

1. **`INTERVIEWER_SPEAKING`:** The AI asks the question using `speechSynthesis`. The mic is disabled, and the AI Orb rapidly pulses.
2. **`USER_TURN`:** Automatically triggered via the TTS `onend` event to prevent the mic from transcribing the AI's own voice. The mic activates, the Orb switches to a slow breathing animation, and an "I'm Done Answering" CTA appears.
3. **`PROCESSING`:** The user clicks the CTA, stopping the mic and submitting the transcript to the AI evaluator endpoint.

**The "Mic Hack" (Preventing Cut-offs):**
The native `SpeechRecognition` API is aggressive and stops listening (`onend`) if it detects a brief pause in speech. Because users naturally pause to think during interviews, we employ a `userFinishedRef = useRef(false)`.
Inside the `recognition.onend` handler, we check this ref. If it is `false` (meaning the user hasn't explicitly clicked the CTA), we immediately call `recognition.start()` to seamlessly resume listening. The mic is only permanently stopped when the user clicks the CTA and the ref is set to `true`.

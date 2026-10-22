# Dashboard Metrics & Feature Architecture

> **Version**: 1.0  
> **Last Updated**: 2026-10-22  
> **Authors**: Engineering Team  
> **Status**: Active — Production

---

## 1. System Overview & Auth Flow

### Authentication Architecture

The application uses a **client-side JWT authentication** pattern:

1. **Login/Register** → POST to NestJS API (`/auth/login`, `/auth/register`)
2. **API returns** `{ access_token: string }` — a signed JWT with payload `{ sub: userId, email }`
3. **Client stores** the token in `localStorage` via Zustand (`useAuthStore`)
4. **Subsequent requests** attach the token via Axios interceptor (`Authorization: Bearer <token>`)
5. **401 responses** trigger automatic logout + redirect to `/login`

### Dashboard Auth Guard

The dashboard page (`apps/web/src/app/page.tsx`) is a **client component** that:

1. Reads `isAuthenticated` and `token` from `useAuthStore`
2. If not authenticated → `router.push('/login')`
3. Decodes `userId` from the JWT payload (`sub` claim)
4. Calls the `getDashboardMetrics(userId)` server action
5. Renders a loading spinner while data is in flight

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Login Page  │────▶│  Auth Store   │────▶│  Dashboard   │
│  (JWT auth)  │     │  (Zustand)   │     │  (protected) │
└──────────────┘     └──────────────┘     └──────────────┘
                           │                     │
                           │ token                │ getDashboardMetrics(userId)
                           ▼                     ▼
                     ┌──────────────┐     ┌──────────────┐
                     │  API Client  │     │  Server      │
                     │  (Axios)     │     │  Action      │
                     └──────────────┘     │  (Prisma)    │
                                          └──────────────┘
```

### Key Files

| File                                | Role                                      |
| ----------------------------------- | ----------------------------------------- |
| `apps/api/src/auth/auth.service.ts` | JWT generation (`{ sub, email }` payload) |
| `apps/web/src/store/auth-store.ts`  | Client-side Zustand auth state            |
| `apps/web/src/lib/api-client.ts`    | Axios instance with token interceptor     |
| `apps/web/src/app/page.tsx`         | Protected dashboard with auth guard       |

---

## 2. Feature Modules & Data Lineage

### 2.1 Hero / Streak Section

**Component**: `DashboardHero`  
**Data source**: `User.currentStreak`, `ReviewState` count

| Field             | Source                                 | Query                        |
| ----------------- | -------------------------------------- | ---------------------------- |
| `user.firstName`  | `User.name.split(' ')[0]`              | `prisma.user.findUnique()`   |
| `user.streakDays` | `User.currentStreak`                   | Same query                   |
| `dueReviewCount`  | `ReviewState` where `nextDueAt <= now` | `prisma.reviewState.count()` |

**Empty State**: When `dueReviewCount === 0`, the hero displays "You're all caught up!" and the action button changes from "Start due reviews" to "Explore topics".

### 2.2 Metric Grid / SM-2 Retention

**Component**: `MetricGrid`  
**Data sources**: `ReviewState`, `InterviewSession`, `Skill`

| Card                  | Metric                                  | Prisma Query                                                                             |
| --------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| Daily Retention Queue | Topics due today + retry loop count     | `reviewState.count({ nextDueAt <= now })` and `reviewState.count({ inRetryLoop: true })` |
| Mastery Progress      | Topics with ≥5 successful recalls       | `reviewState.count({ successfulRecalls >= 5 })` + delta for `updatedAt >= oneWeekAgo`    |
| Interview Readiness   | Average score across completed sessions | `interviewSession.aggregate({ _avg: overallScore })`                                     |
| Curriculum Coverage   | `(acquiredTopics / totalTopics) * 100`  | `skill.findMany({ include: { topics: { topicSelections } } })`                           |

**Empty State**: The sparkline chart shows "No sessions yet" text when no interview scores exist, instead of rendering fake data.

### 2.3 Interview Analytics

**Component**: `WorkspacePanel` → `InterviewList`  
**Data source**: Last 5 completed `InterviewSession` records

```sql
-- Effective query
SELECT is.*, s.name as skill_name, ir.feedbackNotes, iq.promptText
FROM "InterviewSession" is
JOIN "Skill" s ON is.skillId = s.id
LEFT JOIN "InterviewResponse" ir ON ir.sessionId = is.id AND ir.feedbackNotes IS NOT NULL
LEFT JOIN "InterviewQuestion" iq ON ir.interviewQuestionId = iq.id
WHERE is.userId = $1 AND is.status = 'COMPLETED'
ORDER BY is.completedAt DESC
LIMIT 5
```

**Empty State**: Displays icon + "No interview history yet" + "Launch Simulator" button.

### 2.4 Workspace Panel / Study Queue

**Component**: `WorkspacePanel` → `StudyQueueTable`  
**Data source**: `ReviewState` records where `nextDueAt <= now` OR `inRetryLoop = true`

Each topic displays:

- **Status badge**: `due` (normal), `retry` (destructive), `overdue` (>24h past due)
- **Ease Factor**: SM-2 algorithm's difficulty multiplier
- **Interval**: Current review interval in days

**Empty State**: "All caught up!" message with "Explore topics" CTA.

### 2.5 Curriculum / Enrolled Skills

**Component**: `EnrolledSkills`  
**Data source**: All `Skill` records with their `Topic` counts and user's `TopicSelection` status

Progress calculation:

```typescript
const acquired = skill.topics.filter((t) => t.topicSelections.length > 0).length;
const total = skill.topics.length;
const pct = total > 0 ? Math.round((acquired / total) * 100) : 0;
```

**Empty State**: "No skill tracks active yet." + "Browse tracks" button.

### 2.6 Continue Reading / Next Lesson

**Component**: `ContinueLesson`  
**Data source**: `User.lastAccessedTopic` → fallback to first `TopicSelection` → fallback to first `Topic`

**Resolution priority**:

1. `User.lastAccessedTopicId` (explicit bookmark)
2. User's first `TopicSelection` (enrolled topic)
3. First `Topic` in the database (global fallback)

**Empty State**: "No active lesson" card with "Explore topics" CTA.

---

## 3. Data Flow Diagram

```mermaid
graph TD
    A["Client: page.tsx"] -->|"getDashboardMetrics(userId)"| B["Server Action: dashboard.ts"]
    B --> C["Prisma Client"]
    C --> D["PostgreSQL"]

    B --> E["User Query"]
    B --> F["ReviewState Counts"]
    B --> G["InterviewSession Aggregates"]
    B --> H["Skill + Topics Progress"]

    E --> I["DashboardHero"]
    F --> J["MetricGrid"]
    F --> K["WorkspacePanel"]
    G --> J
    G --> K
    H --> L["EnrolledSkills"]
    E --> M["ContinueLesson"]
```

---

## 4. Database Schema (Dashboard-Relevant Models)

### User Model (Dashboard Fields)

| Field                 | Type              | Purpose                                        |
| --------------------- | ----------------- | ---------------------------------------------- |
| `currentStreak`       | `Int @default(0)` | Daily login streak counter                     |
| `longestStreak`       | `Int @default(0)` | All-time highest streak                        |
| `lastActiveAt`        | `DateTime?`       | Last activity timestamp for streak calculation |
| `lastAccessedTopicId` | `Int?`            | FK to Topic — "Continue Reading" bookmark      |

### ReviewState Model (SM-2 Algorithm)

| Field               | Type                      | Purpose                                |
| ------------------- | ------------------------- | -------------------------------------- |
| `easeFactor`        | `Float @default(2.5)`     | SM-2 ease multiplier                   |
| `intervalDays`      | `Int @default(0)`         | Days until next review                 |
| `successfulRecalls` | `Int @default(0)`         | Consecutive correct recalls            |
| `inRetryLoop`       | `Boolean @default(false)` | Failed recall — needs immediate retry  |
| `nextDueAt`         | `DateTime`                | When this topic is next due for review |

### Skill Model (UI Metadata)

| Field   | Type      | Purpose                                     |
| ------- | --------- | ------------------------------------------- |
| `icon`  | `String?` | Lucide icon name (e.g., "code", "database") |
| `level` | `String?` | Difficulty label (e.g., "Intermediate")     |

---

## 5. Pending Implementation Requirements

### 5.1 Streak Engine

**Status**: Schema fields exist, business logic not yet implemented.

**Required behavior**:

1. On each study session or review completion, check `User.lastActiveAt`
2. If `lastActiveAt` was yesterday → increment `currentStreak`
3. If `lastActiveAt` was today → no-op
4. If `lastActiveAt` was >1 day ago → reset `currentStreak` to 1
5. Always update `longestStreak = max(longestStreak, currentStreak)`
6. Set `lastActiveAt = now()`

**Suggested location**: `apps/api/src/study/study.service.ts` or a dedicated `streak.service.ts`

### 5.2 Spaced Repetition Loop (SM-2)

**Status**: ReviewState model and basic due-date queries exist. Full SM-2 recall grading not yet wired.

**Required behavior**:

1. User reviews a topic and submits a quality grade (0-5)
2. If grade < 3 → set `inRetryLoop = true`, `intervalDays = 0`, schedule for immediate re-review
3. If grade ≥ 3 → update `easeFactor`, calculate new `intervalDays`, set `nextDueAt`
4. Increment `successfulRecalls` on each successful recall (grade ≥ 3)

**SM-2 formula**:

```
EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
EF  = max(1.3, EF')

interval(1) = 1
interval(2) = 6
interval(n) = interval(n-1) * EF
```

### 5.3 Continue Reading Tracker

**Status**: Schema field `User.lastAccessedTopicId` exists. Not yet updated on topic view.

**Required behavior**:

1. When a user opens `/learn/[topicId]`, update `User.lastAccessedTopicId = topicId`
2. The dashboard's `ContinueLesson` component will then show the most recently viewed topic

**Suggested implementation**: Add a `'use server'` action in `apps/web/src/actions/study.ts`:

```typescript
export async function updateLastAccessedTopic(userId: number, topicId: number) {
  await prisma.user.update({
    where: { id: userId },
    data: { lastAccessedTopicId: topicId, lastActiveAt: new Date() },
  });
}
```

### 5.4 Real-Time Streak Badge in Header

**Status**: The `SiteHeader` component currently shows hardcoded user initials ("SB").

**Required behavior**: Fetch and display the authenticated user's initials dynamically. Consider passing the user data down from the dashboard page or creating a lightweight header data fetcher.

---

## 6. Component Empty State Matrix

| Component         | Empty Condition        | Rendered State                                      |
| ----------------- | ---------------------- | --------------------------------------------------- |
| `DashboardHero`   | `dueReviewCount === 0` | "You're all caught up!" + "Explore topics" button   |
| `MetricGrid`      | All metrics at 0       | Displays `0` values with appropriate labels         |
| `ScoreSparkline`  | No interview scores    | "No sessions yet" text                              |
| `StudyQueueTable` | No due/retry topics    | "All caught up!" + "Explore topics" CTA             |
| `InterviewList`   | No completed sessions  | "No interview history yet" + "Launch Simulator" CTA |
| `EnrolledSkills`  | No skill tracks        | "No skill tracks active yet." + "Browse tracks" CTA |
| `ContinueLesson`  | `nextLesson === null`  | "No active lesson" + "Explore topics" CTA           |

---

## 7. Security Considerations

1. **Auth guard**: Dashboard redirects to `/login` if `useAuthStore.isAuthenticated` is false
2. **JWT decoding**: `userId` is extracted from the JWT `sub` claim on the client, then passed to the server action
3. **Server action isolation**: `getDashboardMetrics` runs server-side with Prisma — no direct DB access from the browser
4. **Data scoping**: All queries filter by `userId` — users cannot see each other's data
5. **Token interception**: Axios interceptor attaches `Bearer` token; 401 responses trigger forced logout

> [!WARNING]
> The current implementation trusts the client-decoded `userId`. For production, the server action should independently verify the JWT and extract `userId` server-side, rather than accepting it as a parameter.

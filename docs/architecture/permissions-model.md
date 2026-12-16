# ADR: Feature-Slug RBAC Permissions Model, Token Transport, and Revocation Architecture

**Date:** 2026-12-04  
**Status:** Proposed  
**Scope:** `@prepmate/core`, `apps/api`, and `apps/web`

---

## 1. Context

PrepMate initially authenticated users with a stateless JWT stored in client-side `localStorage` containing `{ sub, email }` and no authorization claims. As the platform introduces tiered feature access (`learn`, `study`, `interview`), a sandboxed `demo` experience, and administrative catalog/user controls, we need a cohesive authorization architecture that:

1. Enforces **deny-by-default** access control across NestJS API endpoints and Next.js Server Components/App Router routes.
2. Supports **immediate or near-immediate revocation** when a user's roles or a role's permissions change.
3. Eliminates client-side token exposure to XSS and enables SSR-compatible authentication in Next.js.
4. Remains simple enough to run in a single-instance deployment today while defining a clear path to multi-instance horizontal scaling.

---

## 2. Options Considered

### Option A: Coarse Role Strings Only (`isAdmin` / `role` checks scattered in handlers)

Check `user.role === 'admin' || user.role === 'demo'` directly inside controllers and components.

- **Pros:** Minimal initial boilerplate; no join tables or permission matrix needed.
- **Cons:** Couples product features directly to role names; adding a new role or adjusting entitlements for `demo` vs. `user` requires auditing and editing every guard and UI check across packages.

### Option B: Full Permission List Embedded in Stateless JWT (Long-Lived or `localStorage`-Backed)

Embed `permissions: string[]` directly into the JWT payload and trust the token until expiration.

- **Pros:** Zero database lookups on API requests.
- **Cons:**
  - **Cookie bloat:** Feature sets grow over time and inflate every HTTP request header (`4 KB` cookie ceiling).
  - **Stale entitlements:** Revoked roles or pruned permissions remain active until JWT expiry.
  - **Information disclosure:** Exposes internal permission keys and catalog structure to client inspection/tampering attempts.
  - **XSS / SSR mismatch (with `localStorage`):** Readable by injected scripts and invisible to Next.js Server Components and middleware during SSR.

### Option C: Feature-Slug RBAC in `@prepmate/core` + Normalized DB Tables + Short-Lived `httpOnly` Cookie + `permissionsVersion` Revocation (Selected)

Define canonical `ROLES`, `PERMISSIONS`, `SENSITIVE_PERMISSIONS`, and `ROLE_PERMISSION_MATRIX` in `@prepmate/core`; persist normalized `Role`, `Permission`, `RolePermission`, and `UserRole` tables in PostgreSQL; transport short-lived JWTs via `httpOnly` cookies; and validate `permissionsVersion` on the server.

- **Pros:** Single source of truth for feature entitlements, compact token footprint, deterministic revocation via version mismatch, SSR-compatible `httpOnly` cookie transport, and strict separation between baseline user actions and gated features.
- **Cons:** Requires version-check state (short-TTL cache + DB fallback) on the API and explicit multi-instance cache coordination (Redis) once scaled beyond one API instance.

---

## 3. Decision

We adopt **Option C**: a **feature-slug RBAC model** backed by normalized PostgreSQL tables, declarative permission seeding, `httpOnly` cookie transport, and `permissionsVersion`-based revocation.

---

## 4. Detailed Architecture & Reasoning

### 4.1 Feature-Slug RBAC Model (`PERMISSIONS` & `ROLES`)

All role and permission identifiers live in `packages/core/src/permissions/` (`@prepmate/core`) with zero framework dependencies:

| Role Slug | Intended Audience                      | Granted Permissions                                                                |
| :-------- | :------------------------------------- | :--------------------------------------------------------------------------------- |
| `user`    | Default authenticated learner          | `interview.start`                                                                  |
| `demo`    | Sandboxed evaluation / preview account | `interview.start`, `learn.access`, `study.access`                                  |
| `admin`   | Platform operator / content maintainer | `learn.access`, `study.access`, `interview.start`, `admin.panel`, `catalog.manage` |

Defined permission slugs (`PERMISSIONS`):

- `learn.access` — Guided learning tracks and lesson views.
- `study.access` — Spaced-repetition (SM-2) study queues and recall reviews.
- `interview.start` — Starting and completing mock technical interview sessions.
- `admin.panel` — Administrative panel and user/role management (**sensitive**).
- `catalog.manage` — Creating/editing skills, topics, and interview questions (**sensitive**).

**Why baseline actions do not get permission keys:**  
Authenticated self-service actions tied strictly to resource ownership—such as viewing one's own dashboard metrics, reading one's own past interview history/transcripts, or managing one's own session—are governed by **authentication + ownership checks (`resource.userId === currentUser.id`)**, not RBAC feature slugs. Creating permission keys for baseline ownership actions (e.g., `history.read_own`) clutters the permission matrix, introduces false security granularity, and creates risk of accidentally blocking legitimate users from their own data if a matrix changes.

### 4.2 Why the Full Feature/Permission List Is Not Stored in the JWT Cookie

The JWT payload intentionally omits the resolved `permissions[]` array and carries only compact identity and revocation metadata (`sub`, `email`, `roleIds` hint, `permissionsVersion`). We exclude the full permission list for three reasons:

1. **Cookie bloat:** Browsers enforce a ~4 KB limit per cookie; embedding every feature slug (plus future scoped permissions) bloats every request across static assets, Server Actions, and API calls.
2. **Stale entitlements until expiry:** If an admin revokes a user's role or removes a permission from a role, a token containing embedded permissions would continue authorizing the removed capability until the JWT naturally expires.
3. **Exposing internal feature structure:** Returning the full permission taxonomy in a decoded token or client-accessible payload leaks internal capability names and unreleased administrative surfaces.

Instead, the server resolves authoritative permissions from `ROLE_PERMISSION_MATRIX` / database role assignments based on validated server state.

### 4.3 `httpOnly` / `Secure` / `SameSite` Cookie Transport vs. `localStorage`

Authentication tokens will be delivered via `Set-Cookie` rather than stored in `localStorage`:

- **Flags:** `HttpOnly`, `Secure` (enabled in production/HTTPS), `SameSite=Lax` (or `Strict` where cross-site flows are unnecessary), `Path=/`.
- **XSS defense:** Unlike `localStorage`, an `httpOnly` cookie cannot be read via `document.cookie` by injected third-party scripts or XSS payloads, preventing silent token exfiltration.
- **SSR compatibility:** Next.js Server Components, Server Actions, and Edge/Node middleware automatically receive cookies on initial page requests, eliminating unauthenticated flashes and client-only auth waterfalls.
- **CSRF consideration:** Using `SameSite=Lax` blocks cross-origin state-changing POST/PUT/DELETE cookie transmission from third-party forms while preserving standard top-level navigation.

### 4.4 Revocation Architecture & Cache Behavior

To balance fast authorization checks with reliable revocation:

1. **Short-lived access tokens (15m):** Access JWTs expire after 15 minutes, bounding maximum exposure even outside explicit revocation.
2. **Versioned revocation (`User.permissionsVersion`):**
   - Every `User` carries an integer `permissionsVersion` (default `1`), stamped into issued tokens.
   - On authenticated requests, the NestJS guard compares `token.permissionsVersion` against the authoritative `User.permissionsVersion`. Any mismatch returns **`401 Unauthorized`**, forcing re-authentication / token refresh.
3. **Short-TTL `userId -> permissionsVersion` cache:**
   - Standard requests consult a short-TTL in-memory cache mapping `userId -> { permissionsVersion, roleSlugs }` to avoid hitting PostgreSQL on every request.
   - Local role mutations (e.g., admin role changes or `admin:grant` / endpoint mutations) invalidate the affected `userId` entry immediately within the API process.
4. **`token.roleIds` treated as non-authoritative hint:**
   - Any `roleIds` claim present in the JWT is treated strictly as a **non-authoritative hint** (e.g., for coarse routing or diagnostics). Authoritative role membership and resolved permissions always come from the server-side store/cache keyed by `userId` and verified against `permissionsVersion`.
5. **Cache bypass for sensitive permissions (`SENSITIVE_PERMISSIONS`):**
   - Routes requiring `admin.panel` or `catalog.manage` (checked via `isSensitivePermission(slug)`) **bypass the in-memory `permissionsVersion` cache** and always query PostgreSQL directly for the user's current `permissionsVersion` and active roles. This guarantees zero-second revocation lag for privileged operations.
6. **Single-instance memory limitation:**
   - An in-process `Map`/TTL cache is isolated to a single NestJS process. Noticeably, Next.js and NestJS run in separate processes and do **not** share memory; furthermore, running multiple NestJS replicas means an invalidation in instance A will not clear instance B's cache.
   - **Scale-out path:** Before deploying multiple NestJS instances behind a load balancer, the in-memory `permissionsVersion` cache must be backed by a shared **Redis** store (with `DEL`/`PUBLISH` invalidation on role or matrix mutations).

```
Request ─▶ [NestJS Global Auth/RBAC Guard]
              │
              ├─ Missing roleIds or permissionsVersion? ─▶ 401 Fail-Closed
              │
              ├─ Requires SENSITIVE_PERMISSIONS (admin.panel / catalog.manage)?
              │     └─ YES ─▶ Bypass cache ─▶ Query PostgreSQL directly
              │     └─ NO  ─▶ Read short-TTL cache (userId ─▶ permissionsVersion + roles)
              │
              └─ token.permissionsVersion !== db.permissionsVersion?
                    └─ YES ─▶ 401 Unauthorized (revoked / stale token)
                    └─ NO  ─▶ Resolve via resolvePermissionsForRoles() & check can()
```

### 4.5 Fail-Closed Handling for Legacy Tokens

Existing tokens issued before Step 2 lack `roleIds` and `permissionsVersion` claims (only carrying `{ sub, email }`).

- **Policy:** **Fail closed (`401 Unauthorized`).**
- Guards must never default a missing `permissionsVersion` to `1` or assume the `user` role when `roleIds` is absent. Any token missing required authorization claims is rejected immediately so clients re-authenticate and obtain a compliant, versioned cookie.

### 4.6 Next.js Middleware Runtime Boundaries

Next.js middleware runs in a constrained runtime (no direct Prisma/PostgreSQL TCP pool in Edge runtime, and separate from NestJS process memory):

- **What middleware does:** Presence check for the auth cookie and **coarse UX routing only** (e.g., redirecting unauthenticated visitors from protected pages to `/login`, or redirecting `/login` visitors to `/`).
- **What middleware does NOT do:** Middleware is **not** a security boundary for RBAC permissions and must not be trusted for sensitive access decisions.
- **Where real enforcement lives:**
  1. **NestJS global deny-by-default guard** (Step 2) validating JWT signature, `permissionsVersion`, and `@RequirePermission(...)` metadata on every API endpoint unless explicitly marked `@Public()`.
  2. **Next.js Server Components / Server Actions** verifying authenticated user state and permissions via authoritative backend calls or server-side checks before rendering privileged UI or mutating data.

### 4.7 Declarative Seed, Manual Admin Promotion, and Demo Role Guardrails

1. **Declarative seed (`apps/api/prisma/seed-permissions.ts`):**
   - Strictly separated from destructive dev data seeds (`prisma/seed.ts`) and reads **no environment variables** to auto-promote admins.
   - Idempotently upserts `Permission` and `Role` definitions from `@prepmate/core`, runs `computePermissionDiff()` against `ROLE_PERMISSION_MATRIX`, prunes removed permissions (`deleteMany`), and inserts added permissions (`createMany`).
   - **Conditional version bumping:** Increments `User.permissionsVersion` **only** for users holding a `roleId` whose `hasChanges === true`. Re-running with an unchanged matrix performs zero version bumps.
   - Backfills any existing `User` with `roles: { none: {} }` to the default `user` role.

2. **Manual verified-email `admin:grant` CLI (`apps/api/src/scripts/admin-grant.ts`):**
   - Admin promotion is an explicit out-of-band CLI action (`admin:grant <email> [--by <adminUserId>]`).
   - **Fail-closed prerequisites:** Rejects unknown emails and rejects any account where `emailVerifiedAt IS NULL` (no insecure bypass flag).
   - Executes inside a single Prisma transaction: upserts the `admin` `UserRole` (recording `assignedBy` or `null` explicitly logged as manual CLI bootstrap) and increments `user.permissionsVersion`.

3. **`demo` role guardrails:**
   - The `demo` role grants exploratory read/practice access (`interview.start`, `learn.access`, `study.access`) without administrative capabilities (`admin.panel`, `catalog.manage`).
   - Application handlers enforcing `demo` guardrails must block:
     - **Profile and credential mutations** (no email, name, or password changes on demo accounts so shared credentials cannot be hijacked).
     - **Paid/metered credit spend or external quota abuse** (e.g., capped or mocked/rate-limited LLM/TTS evaluations).
     - **Persistent state pollution:** Demo user state uses a scheduled **reset or ephemeral session strategy** so periodic resets restore clean baseline data without affecting real learner accounts.

---

## 5. Consequences

### Positive

- Pure permission logic in `@prepmate/core` is 100% unit-testable without NestJS, Next.js, or PostgreSQL.
- Declarative diffing guarantees the database stays in sync with `ROLE_PERMISSION_MATRIX` across deploys without spurious token invalidations.
- Separating ownership checks from feature slugs keeps the permission surface small and predictable.
- `httpOnly` cookies + `permissionsVersion` + cache bypass for `SENSITIVE_PERMISSIONS` provide strong XSS defense and immediate admin revocation.

### Negative / Trade-offs Accepted

- Legacy tokens issued prior to Step 2 will be invalidated (`401`) on rollout, requiring users to log in once.
- Running NestJS across multiple instances in the future requires replacing the local in-memory `permissionsVersion` cache with Redis.
- Step 2 implementation must strictly pair NestJS global deny-by-default guards with explicit `@Public()` opt-outs to avoid accidentally leaving routes unprotected.

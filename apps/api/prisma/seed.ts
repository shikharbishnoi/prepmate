import { PrismaClient } from '@prisma/client';
import pkg from 'pg';
const { Pool } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://admin:password123@localhost:5432/learning_platform';

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding realistic engineering data for PrepMate...');

  // ---------------------------------------------------------------------------
  // 0. Clean up existing data safely
  // ---------------------------------------------------------------------------
  // Unlink lastAccessedTopicId first to prevent foreign key cycle errors
  await prisma.user.updateMany({ data: { lastAccessedTopicId: null } });

  await prisma.interviewResponse.deleteMany();
  await prisma.interviewSession.deleteMany();
  await prisma.interviewQuestion.deleteMany();
  await prisma.quizSubmission.deleteMany();
  await prisma.reviewState.deleteMany();
  await prisma.topicSelection.deleteMany();
  await prisma.item.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.user.deleteMany();

  // ---------------------------------------------------------------------------
  // 1. User Creation (Default User ID: 1)
  // ---------------------------------------------------------------------------
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const user = await prisma.user.create({
    data: {
      id: 1,
      name: 'Shikhar',
      email: 'test@example.com',
      passwordHash: '$2b$10$dgnoKglmXwJ1WeDg3YRIKu0A6LMCNp3N.zoGxeUUs3siGCXD5wt8G',
      currentStreak: 6,
      longestStreak: 14,
      lastActiveAt: yesterday,
    },
  });

  // Ensure PostgreSQL sequence stays ahead of explicit ID 1
  try {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"User"', 'id'), coalesce(max(id), 1)) FROM "User";`,
    );
  } catch {
    // Ignore if not supported
  }

  // ---------------------------------------------------------------------------
  // 2. Skills Creation
  // ---------------------------------------------------------------------------
  const frontendSkill = await prisma.skill.create({
    data: {
      name: 'Frontend Architecture',
      slug: 'frontend-architecture',
      icon: 'layout',
      level: 'Advanced',
    },
  });

  const systemDesignSkill = await prisma.skill.create({
    data: {
      name: 'System Design',
      slug: 'system-design',
      icon: 'server',
      level: 'Intermediate',
    },
  });

  const securitySkill = await prisma.skill.create({
    data: {
      name: 'Application Security',
      slug: 'application-security',
      icon: 'shield',
      level: 'Intermediate',
    },
  });

  const dataSkill = await prisma.skill.create({
    data: {
      name: 'Data Engineering',
      slug: 'data-engineering',
      icon: 'database',
      level: 'Intermediate',
    },
  });

  const tsNextSkill = await prisma.skill.create({
    data: {
      name: 'TypeScript & Next.js',
      slug: 'typescript-nextjs',
      icon: 'code',
      level: 'Advanced',
    },
  });

  const postgresSkill = await prisma.skill.create({
    data: {
      name: 'PostgreSQL & Databases',
      slug: 'postgresql-databases',
      icon: 'database',
      level: 'Intermediate',
    },
  });

  const jsSkill = await prisma.skill.create({
    data: {
      name: 'JavaScript Internals',
      slug: 'javascript-internals',
      icon: 'braces',
      level: 'Advanced',
    },
  });

  const osSkill = await prisma.skill.create({
    data: {
      name: 'Operating Systems',
      slug: 'operating-systems',
      icon: 'cpu',
      level: 'Beginner',
    },
  });

  // ---------------------------------------------------------------------------
  // 3. Topics & Curriculum Creation
  // ---------------------------------------------------------------------------
  // --- Skill 1: Frontend Architecture ---
  const topicNextCaching = await prisma.topic.create({
    data: {
      skillId: frontendSkill.id,
      title: 'Next.js App Router Caching',
      difficultyTier: 2,
      contentDifficulty: 2,
      orderIndex: 1,
      lessonText: `
# Next.js App Router Caching

Next.js employs a multi-tiered caching architecture designed to optimize performance and reduce backend compute:

## The 4 Caching Mechanisms
1. **Request Memoization (React):** Deduplicates identical \`fetch(url)\` calls within a single render pass via React's \`cache()\` function.
2. **Data Cache (Next.js):** Persists API responses across user requests and deployments using \`fetch(url, { next: { revalidate: 3600 } })\`.
3. **Full Route Cache (Next.js):** Automatically renders and caches static HTML and React Server Component payloads at build or revalidation time.
4. **Router Cache (Client):** In-memory client-side cache storing visited route segments and prefetched pages for instantaneous page transitions.

### Invalidation Strategies
- \`revalidateTag('tag-name')\`: On-demand tag-based purge.
- \`revalidatePath('/dashboard')\`: Purge cached route segment.
      `.trim(),
    },
  });

  const topicReactFiber = await prisma.topic.create({
    data: {
      skillId: frontendSkill.id,
      title: 'React Fiber Architecture & Reconciliation',
      difficultyTier: 3,
      contentDifficulty: 3,
      orderIndex: 2,
      lessonText: `
# React Fiber Architecture & Reconciliation

React Fiber is the complete rewrite of React's core reconciliation algorithm, introduced to enable incremental rendering and concurrent UI updates.

## Fiber Tree Architecture
A Fiber node is a JavaScript object that represents a unit of work with relationships:
- \`child\`: Pointer to the first direct child.
- \`sibling\`: Pointer to the next sibling element.
- \`return\`: Pointer to the parent Fiber.

## The Two Phases
1. **Render / Reconciliation Phase (Interruptible):** React builds a \`workInProgress\` tree asynchronously. Work can be paused, aborted, or prioritized based on lane priorities (e.g., discrete user input vs. background transitions).
2. **Commit Phase (Synchronous):** React swaps the root pointer to the \`workInProgress\` tree and flushes all DOM mutations in a single synchronous pass to avoid visual tearing.
      `.trim(),
    },
  });

  const topicMicroFrontends = await prisma.topic.create({
    data: {
      skillId: frontendSkill.id,
      title: 'Micro-Frontends & Module Federation',
      difficultyTier: 3,
      contentDifficulty: 3,
      orderIndex: 3,
      lessonText: `
# Micro-Frontends & Module Federation

Module Federation allows separate JavaScript applications to dynamically load code from each other at runtime.

## Core Concepts
- **Host Application:** The shell application consuming exposed remote modules.
- **Remote Application:** The standalone service exposing modules via its manifest.
- **Shared Dependencies:** Prevents duplicate library downloads (e.g., sharing React singletons across remotes).
      `.trim(),
    },
  });

  const topicWebVitals = await prisma.topic.create({
    data: {
      skillId: frontendSkill.id,
      title: 'Web Vitals & Performance Optimization',
      difficultyTier: 1,
      contentDifficulty: 1,
      orderIndex: 4,
      lessonText: `
# Web Vitals & Performance Optimization

Core Web Vitals quantify real-world user experience across speed, responsiveness, and visual stability:

## Metrics
- **LCP (Largest Contentful Paint):** Target < 2.5s. Measures perceived loading speed.
- **INP (Interaction to Next Paint):** Target < 200ms. Measures interface responsiveness to clicks and keypresses.
- **CLS (Cumulative Layout Shift):** Target < 0.1. Measures unexpected layout shifts during load.
      `.trim(),
    },
  });

  // --- Skill 2: System Design ---
  const topicConsistentHashing = await prisma.topic.create({
    data: {
      skillId: systemDesignSkill.id,
      title: 'Consistent Hashing & Partitioning',
      difficultyTier: 2,
      contentDifficulty: 2,
      orderIndex: 1,
      lessonText: `
# Consistent Hashing & Partitioning

Consistent hashing minimizes key remapping when nodes are added or removed from a distributed cluster.

## Hash Ring Mechanics
1. **The Ring:** Hash space is mapped onto a circular ring (e.g., \`[0, 2^32 - 1]\`).
2. **Key Placement:** Keys and nodes are hashed onto the same ring. A key is assigned to the first node encountered clockwise.
3. **Virtual Nodes (Vnodes):** Each physical server maps to multiple points on the ring to ensure uniform distribution and avoid hotspots.
      `.trim(),
    },
  });

  const topicDistributedCaching = await prisma.topic.create({
    data: {
      skillId: systemDesignSkill.id,
      title: 'Distributed Caching & Invalidation',
      difficultyTier: 2,
      contentDifficulty: 2,
      orderIndex: 2,
      lessonText: `
# Distributed Caching & Invalidation

Caches sit between application services and databases to absorb read spikes and reduce latency:

## Caching Patterns
- **Cache-Aside (Lazy Loading):** App queries cache first; on miss, queries DB and populates cache.
- **Write-Through:** App writes to cache, which synchronously updates the database.
- **Write-Behind (Write-Back):** App writes to cache immediately; cache asynchronously writes to DB in batches.

## Invalidation Hazards
- **Cache Stampede (Thundering Herd):** Multiple concurrent misses trigger identical database queries. Mitigation: Mutex locking or probabilistic early expiration.
      `.trim(),
    },
  });

  const topicPostgresIndexing = await prisma.topic.create({
    data: {
      skillId: systemDesignSkill.id,
      title: 'PostgreSQL Indexing & B-Trees',
      difficultyTier: 2,
      contentDifficulty: 2,
      orderIndex: 3,
      lessonText: `
# PostgreSQL Indexing & B-Trees

Indexes are specialized auxiliary data structures that enable logarithmic lookup times:

## Index Types
- **B-Tree (Default):** Balanced search tree supporting equality (\`=\`), range queries (\`<\`, \`>\`), and sorting (\`ORDER BY\`).
- **GIN (Generalized Inverted Index):** Optimized for composite values (arrays, JSONB, full-text search).
- **BRIN (Block Range Index):** Extremely lightweight indexes for physically ordered data (e.g., timestamped log tables).

## Index Best Practices
- **Leftmost Prefix Rule:** A composite index on \`(tenant_id, created_at)\` accelerates queries filtering on \`tenant_id\` or both, but not queries filtering solely on \`created_at\`.
      `.trim(),
    },
  });

  const topicEventDriven = await prisma.topic.create({
    data: {
      skillId: systemDesignSkill.id,
      title: 'Event-Driven Architecture & Message Brokers',
      difficultyTier: 3,
      contentDifficulty: 3,
      orderIndex: 4,
      lessonText: `
# Event-Driven Architecture & Message Brokers

Decoupling services using asynchronous event streams improves fault tolerance and system elasticity:

## Key Patterns
- **Transactional Outbox Pattern:** Guarantees database mutations and event emissions happen atomically.
- **Idempotent Consumers:** Prevents double-processing when messages are redelivered (at-least-once delivery).
- **Partitioning & Ordering:** Messages sharing a partition key are processed strictly in sequence.
      `.trim(),
    },
  });

  // --- Skill 3: Application Security ---
  const topicJwtVulns = await prisma.topic.create({
    data: {
      skillId: securitySkill.id,
      title: 'JWT Vulnerabilities & Best Practices',
      difficultyTier: 1,
      contentDifficulty: 1,
      orderIndex: 1,
      lessonText: `
# JWT Vulnerabilities & Best Practices

JSON Web Tokens (JWTs) are stateless credentials frequently misconfigured in production:

## Common Vulnerabilities
1. **Algorithm Confusion (None Algorithm):** Attackers craft tokens with \`"alg": "none"\` to bypass cryptographic verification.
2. **Key Confusion (RS256 vs HS256):** If a server verifying asymmetric RS256 treats the public key as an HMAC secret for HS256, attackers can forge valid signatures.
3. **Secret Brute Forcing:** Weak HMAC secrets can be cracked offline in seconds using tools like Hashcat.

## Recommended Mitigations
- Enforce strict algorithm whitelisting on the server.
- Store sensitive tokens in \`HttpOnly\`, \`Secure\`, \`SameSite=Lax\` cookies rather than \`localStorage\`.
      `.trim(),
    },
  });

  const topicOAuth2 = await prisma.topic.create({
    data: {
      skillId: securitySkill.id,
      title: 'OAuth 2.0 & OIDC Authorization Code Flow',
      difficultyTier: 2,
      contentDifficulty: 2,
      orderIndex: 2,
      lessonText: `
# OAuth 2.0 & OIDC Authorization Code Flow

OAuth 2.0 is an authorization framework; OpenID Connect (OIDC) adds an identity layer on top.

## Authorization Code Flow with PKCE
Public clients (Single Page Apps, Mobile apps) cannot safely store client secrets.
- **Code Verifier:** High-entropy cryptographic random string generated by client.
- **Code Challenge:** SHA-256 hash of the Code Verifier sent with initial auth request.
- **Token Exchange:** Client proves ownership by sending original Code Verifier when exchanging authorization code.
      `.trim(),
    },
  });

  const topicXssCsp = await prisma.topic.create({
    data: {
      skillId: securitySkill.id,
      title: 'Cross-Site Scripting (XSS) & Content Security Policy',
      difficultyTier: 1,
      contentDifficulty: 1,
      orderIndex: 3,
      lessonText: `
# Cross-Site Scripting (XSS) & Content Security Policy (CSP)

XSS occurs when malicious scripts are injected into trusted web applications:

## Types of XSS
- **Reflected:** Payload is delivered via request parameters and immediately rendered in the response.
- **Stored:** Payload is stored in the database and served to multiple victim browsers.
- **DOM-based:** Payload modifies the DOM environment on the client side without server involvement.

## Defense in Depth: CSP
A Content Security Policy header restricts source origins for scripts, styles, and images:
\`\`\`http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-rAnd0m'; object-src 'none';
\`\`\`
      `.trim(),
    },
  });

  const topicSqlInjection = await prisma.topic.create({
    data: {
      skillId: securitySkill.id,
      title: 'SQL Injection & Prepared Statements',
      difficultyTier: 1,
      contentDifficulty: 1,
      orderIndex: 4,
      lessonText: `
# SQL Injection & Prepared Statements

SQL Injection allows attackers to tamper with backend database queries by injecting arbitrary SQL commands:

## Mitigation
- Always use parameterized queries / prepared statements.
- Avoid raw query concatenation.
- Grant minimal database user privileges (Principle of Least Privilege).
      `.trim(),
    },
  });

  // ---------------------------------------------------------------------------
  // 4. Practical & Theory Items
  // ---------------------------------------------------------------------------
  await prisma.item.createMany({
    data: [
      {
        topicId: topicNextCaching.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'How do you configure a fetch request in Next.js App Router to cache data for 60 seconds across requests?',
          expectedOutput: 'fetch(url, { next: { revalidate: 60 } })',
        },
      },
      {
        topicId: topicReactFiber.id,
        type: 'THEORY',
        contentPayload: {
          prompt:
            'Why does React Fiber split rendering into a reconciliation phase and a commit phase?',
          expectedOutput:
            'To allow the reconciliation phase to be paused, prioritized, or interrupted without mutating the actual DOM.',
        },
      },
      {
        topicId: topicConsistentHashing.id,
        type: 'THEORY',
        contentPayload: {
          prompt: 'What problem do virtual nodes solve in consistent hashing?',
          expectedOutput:
            'Virtual nodes ensure non-uniform data skew and hot spots are minimized by distributing multiple hash points per physical machine.',
        },
      },
      {
        topicId: topicJwtVulns.id,
        type: 'PRACTICAL',
        contentPayload: {
          prompt:
            'Why should JWTs never be stored in browser localStorage for web applications vulnerable to XSS?',
          expectedOutput:
            'Any script executing in the document context can read localStorage and exfiltrate the token.',
        },
      },
    ],
  });

  // ---------------------------------------------------------------------------
  // 5. User Topic Selections & Spaced Repetition (ReviewState)
  // ---------------------------------------------------------------------------
  // Enroll user in 6 topics (2 from each track: 50% coverage)
  await prisma.topicSelection.createMany({
    data: [
      { userId: user.id, topicId: topicNextCaching.id },
      { userId: user.id, topicId: topicWebVitals.id },
      { userId: user.id, topicId: topicConsistentHashing.id },
      { userId: user.id, topicId: topicPostgresIndexing.id },
      { userId: user.id, topicId: topicJwtVulns.id },
      { userId: user.id, topicId: topicXssCsp.id },
    ],
  });

  const now = new Date();

  // Spaced Repetition States configured for Dashboard Metrics testing:
  await prisma.reviewState.createMany({
    data: [
      // 1 & 2: MASTERED TOPICS (successfulRecalls >= 5)
      {
        userId: user.id,
        topicId: topicNextCaching.id,
        easeFactor: 2.65,
        intervalDays: 24,
        successfulRecalls: 6,
        inRetryLoop: false,
        nextDueAt: new Date(now.getTime() + 18 * 24 * 60 * 60 * 1000), // Due in 18 days
        updatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // updated 2 days ago
      },
      {
        userId: user.id,
        topicId: topicJwtVulns.id,
        easeFactor: 2.7,
        intervalDays: 30,
        successfulRecalls: 5,
        inRetryLoop: false,
        nextDueAt: new Date(now.getTime() + 22 * 24 * 60 * 60 * 1000), // Due in 22 days
        updatedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // updated 3 days ago
      },

      // 3, 4, 5: DUE TODAY TOPICS (nextDueAt <= now)
      {
        userId: user.id,
        topicId: topicConsistentHashing.id,
        easeFactor: 2.38,
        intervalDays: 4,
        successfulRecalls: 2,
        inRetryLoop: false,
        nextDueAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Due 2 hours ago
        updatedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        topicId: topicPostgresIndexing.id,
        easeFactor: 2.5,
        intervalDays: 3,
        successfulRecalls: 3,
        inRetryLoop: false,
        nextDueAt: new Date(now.getTime() - 5 * 60 * 60 * 1000), // Due 5 hours ago
        updatedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        userId: user.id,
        topicId: topicXssCsp.id,
        easeFactor: 2.15,
        intervalDays: 1,
        successfulRecalls: 1,
        inRetryLoop: false,
        nextDueAt: new Date(now.getTime() - 26 * 60 * 60 * 1000), // Overdue by > 1 day
        updatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      },

      // 6: RETRY LOOP TOPIC (inRetryLoop is true)
      {
        userId: user.id,
        topicId: topicWebVitals.id,
        easeFactor: 1.88,
        intervalDays: 0,
        successfulRecalls: 0,
        inRetryLoop: true,
        nextDueAt: new Date(now.getTime() + 10 * 60 * 1000), // Due in 10 mins
        updatedAt: new Date(now.getTime() - 15 * 60 * 1000),
      },
    ],
  });

  // Set user's lastAccessedTopicId to an uncompleted topic ("React Fiber Architecture & Reconciliation")
  await prisma.user.update({
    where: { id: user.id },
    data: {
      lastAccessedTopicId: topicReactFiber.id,
    },
  });

  // ---------------------------------------------------------------------------
  // 6. Interview Questions
  // ---------------------------------------------------------------------------
  const qSystemDesign = await prisma.interviewQuestion.create({
    data: {
      skillId: systemDesignSkill.id,
      tier: 2,
      promptText:
        'Explain how consistent hashing avoids massive cache re-invalidation when nodes fail or scale out.',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'Circular hash ring',
          'Virtual nodes for even balancing',
          'Only K/N keys remapped on node change',
        ],
      }),
    },
  });

  const qSecurityPkce = await prisma.interviewQuestion.create({
    data: {
      skillId: securitySkill.id,
      tier: 2,
      promptText:
        'How does OAuth 2.0 PKCE prevent authorization code interception in public Single Page Apps?',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'Code verifier high entropy secret',
          'Code challenge hash',
          'Verification during token exchange',
        ],
      }),
    },
  });

  const qFrontendFiber = await prisma.interviewQuestion.create({
    data: {
      skillId: frontendSkill.id,
      tier: 3,
      promptText:
        'How does the React Fiber reconciliation architecture enable concurrent rendering without UI freezing?',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'Linked list fiber tree',
          'Interruptible render phase',
          'Cooperative scheduling & lane prioritization',
        ],
      }),
    },
  });

  const qPostgres = await prisma.interviewQuestion.create({
    data: {
      skillId: systemDesignSkill.id,
      tier: 2,
      promptText:
        'Explain how B-Tree indexes function in PostgreSQL and when a composite index fails to be utilized.',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'Balanced tree logarithmic lookups',
          'Leftmost prefix rule',
          'Sequential scans on skipped leading columns',
        ],
      }),
    },
  });

  const qSecurityCsp = await prisma.interviewQuestion.create({
    data: {
      skillId: securitySkill.id,
      tier: 1,
      promptText:
        'What is Content Security Policy (CSP) and how do nonces mitigate inline script injection in Stored XSS?',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'HTTP response header whitelist',
          'Cryptographic per-request nonces',
          'Browser ignores injected inline scripts without valid nonce',
        ],
      }),
    },
  });

  // Additional questions — 3 per skill so each simulator session has a full 3-question queue
  // Frontend Architecture — 3 more
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: frontendSkill.id,
        tier: 1,
        promptText:
          'What is the difference between controlled and uncontrolled components in React, and when would you prefer each approach?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Controlled: React state is source of truth',
            'Uncontrolled: DOM manages state via ref',
            'Prefer controlled for validation & derived state',
          ],
        }),
      },
      {
        skillId: frontendSkill.id,
        tier: 2,
        promptText:
          'Explain the role of memoization in React performance optimization. When should you use useMemo, useCallback, and React.memo?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'useMemo for expensive computations',
            'useCallback for stable function references',
            'React.memo prevents child re-renders on same props',
            'Premature memoization adds overhead',
          ],
        }),
      },
      {
        skillId: frontendSkill.id,
        tier: 1,
        promptText:
          'What is the Virtual DOM in React and how does reconciliation determine what gets updated in the real DOM?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Virtual DOM is an in-memory representation',
            'Diffing algorithm compares previous and next trees',
            'Key prop used to track list items',
            'Only changed nodes are committed to real DOM',
          ],
        }),
      },
    ],
  });

  // System Design — 3 more
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: systemDesignSkill.id,
        tier: 1,
        promptText:
          'How does horizontal scaling differ from vertical scaling, and what tradeoffs do each introduce in a web application?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Vertical: more powerful single machine, hardware ceiling',
            'Horizontal: more instances, requires stateless design',
            'Load balancer needed for horizontal',
            'Session affinity and distributed state challenges',
          ],
        }),
      },
      {
        skillId: systemDesignSkill.id,
        tier: 3,
        promptText:
          'Design a rate limiter for a public API. Walk through your choice of algorithm, storage backend, and how you handle distributed deployments.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Token bucket or sliding window algorithm',
            'Redis for atomic counter operations',
            'Per-user and per-IP policies',
            'Race condition handling with Lua scripts or INCR+EXPIRE',
          ],
        }),
      },
      {
        skillId: systemDesignSkill.id,
        tier: 1,
        promptText:
          'What is the CAP theorem? Give a concrete example of a system that prioritizes CP and one that prioritizes AP.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Consistency, Availability, Partition tolerance — pick 2',
            'CP example: HBase, Zookeeper (rejects requests on partition)',
            'AP example: Cassandra, DynamoDB (serves stale data on partition)',
            'Network partition is unavoidable in distributed systems',
          ],
        }),
      },
    ],
  });

  // Application Security — 3 more
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: securitySkill.id,
        tier: 1,
        promptText:
          'What is Cross-Site Request Forgery (CSRF)? Explain how CSRF tokens and SameSite cookies mitigate this attack.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'CSRF forges authenticated requests from attacker-controlled origin',
            'CSRF token validates request origin server-side',
            'SameSite=Lax/Strict prevents cookies being sent cross-site',
            'Double-submit cookie pattern',
          ],
        }),
      },
      {
        skillId: securitySkill.id,
        tier: 2,
        promptText:
          'Explain SQL Injection. What is a parameterized query and why does it prevent injection versus string concatenation?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Attacker injects SQL via unsanitized input',
            'Parameterized queries separate code from data at the driver level',
            'String concatenation treats user input as SQL syntax',
            'Stored procedures also help but are not a silver bullet',
          ],
        }),
      },
      {
        skillId: securitySkill.id,
        tier: 3,
        promptText:
          'What is the difference between authentication and authorization? Describe a secure RBAC implementation for a multi-tenant SaaS application.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Authentication: proving identity',
            'Authorization: permissions after identity is confirmed',
            'RBAC: roles assigned to users, permissions assigned to roles',
            'Row-level security for tenant isolation in DB',
          ],
        }),
      },
    ],
  });

  // Frontend Architecture — 1 more to reach 5
  await prisma.interviewQuestion.create({
    data: {
      skillId: frontendSkill.id,
      tier: 3,
      promptText:
        'Explain the difference between React Server Components (RSC) and traditional SSR. How do data hydration and bundle streaming work in RSC?',
      expectedRubric: JSON.stringify({
        keyPoints: [
          'RSCs execute solely on server, zero bundle sent to client',
          'SSR renders initial HTML then hydrates full bundle on client',
          'RSC streams JSON-like flight response alongside HTML chunks',
          'Client components maintain state while server components remain stateless on client',
        ],
      }),
    },
  });

  // Data Engineering — 5 questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: dataSkill.id,
        tier: 1,
        promptText:
          'Explain the difference between OLTP and OLAP workloads. Why are columnar databases better suited for analytical queries?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'OLTP: High concurrency, small atomic transactions, row-oriented',
            'OLAP: Complex analytical aggregations across millions of rows',
            'Columnar formats read only required columns, minimizing disk I/O',
            'High compression ratios in columnar storage due to similar data types',
          ],
        }),
      },
      {
        skillId: dataSkill.id,
        tier: 2,
        promptText:
          'Describe the architectural differences between ETL and ELT. What benefits does modern ELT provide with cloud data warehouses?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'ETL transforms data before loading; ELT loads raw data first',
            'ELT leverages cloud compute (Snowflake, BigQuery) for transformations',
            'Preserves raw immutable history for audit and re-computation',
            'Tooling: dbt for SQL transformations, Airflow for orchestration',
          ],
        }),
      },
      {
        skillId: dataSkill.id,
        tier: 2,
        promptText:
          'How does Apache Kafka ensure message ordering within a partition, and how do consumer groups achieve horizontally scalable processing?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Messages with same partition key route to the same partition',
            'Strict ordering is guaranteed within a single partition via sequential offsets',
            'Each consumer in a group reads from a unique set of partitions',
            'Scaling partition count increases consumer group parallelism',
          ],
        }),
      },
      {
        skillId: dataSkill.id,
        tier: 3,
        promptText:
          'Design an idempotent streaming pipeline that processes financial transactions with exactly-once processing guarantees.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Idempotency keys generated at producer level',
            'Deduplication window in streaming framework (Flink / Spark Streaming)',
            'Two-phase commit or transactional outbox for database sink',
            'Kafka transactional producer/consumer API (read-process-write atomic commit)',
          ],
        }),
      },
      {
        skillId: dataSkill.id,
        tier: 1,
        promptText:
          'What is database sharding versus partitioning? Explain range-based versus hash-based sharding.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Partitioning splits tables on single instance; sharding splits across physical nodes',
            'Range sharding: partition by ordered key, can create hot spots',
            'Hash sharding: uniform distribution via hash function, prevents hot spots',
            'Re-sharding and cross-shard queries create distributed coordination overhead',
          ],
        }),
      },
    ],
  });

  // TypeScript & Next.js — 5 questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: tsNextSkill.id,
        tier: 1,
        promptText:
          'What is type narrowing in TypeScript? Give examples of using discriminated unions and custom type guards.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Narrowing refines broad types into specific subtypes within conditional branches',
            'Discriminated unions use literal tag property for exhaustive checking',
            'Custom type guard uses type predicate syntax val is Type',
            'In operator, typeof, and instanceof as built-in narrowing mechanisms',
          ],
        }),
      },
      {
        skillId: tsNextSkill.id,
        tier: 2,
        promptText:
          'Explain conditional types, the infer keyword, and mapped types in TypeScript with a practical utility type example.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Conditional types syntax: T extends U ? X : Y',
            'infer allows extracting type variables within conditional checks',
            'Mapped types iterate over union of keys with [K in keyof T]',
            'Key remapping with as clause and template literal types',
          ],
        }),
      },
      {
        skillId: tsNextSkill.id,
        tier: 2,
        promptText:
          'How does Next.js App Router handle static generation (SSG) versus dynamic rendering? Explain generateStaticParams and revalidation.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Static pages generated at build time; dynamic rendered on request',
            'generateStaticParams pre-renders dynamic route segments at build',
            'Incremental Static Regeneration (ISR) with revalidate option',
            'Dynamic functions (cookies, headers, searchParams) opt page into dynamic rendering',
          ],
        }),
      },
      {
        skillId: tsNextSkill.id,
        tier: 3,
        promptText:
          'What are Next.js Server Actions? How do they handle mutations, security (CSRF), and client cache revalidation with revalidatePath?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Server Actions are async functions running on server, callable from client',
            'Next.js sends POST with action ID, validating Host/Origin headers for CSRF',
            'revalidatePath and revalidateTag purge Data Cache and Router Cache',
            'useActionState and useOptimistic for instant UI feedback without waiting for server response',
          ],
        }),
      },
      {
        skillId: tsNextSkill.id,
        tier: 3,
        promptText:
          'How do you design and implement a strictly-typed polymorphic component in React with TypeScript (e.g. Button as="a" or as="button")?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'ComponentPropWithRef utility to extract props of target element',
            'Generic C extends React.ElementType parameter',
            'Omit overlapping prop names from target component',
            'Forwarding refs correctly with forwardRef and generic assertion',
          ],
        }),
      },
    ],
  });

  // PostgreSQL & Databases — 5 questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: postgresSkill.id,
        tier: 1,
        promptText:
          'Explain ACID properties with a concrete relational database transaction scenario (e.g. bank transfer).',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Atomicity: All-or-nothing execution; transfer fails if either step fails',
            'Consistency: Constraints, foreign keys, and invariants remain valid',
            'Isolation: Concurrent transactions do not see dirty uncommitted state',
            'Durability: Committed writes survive system crashes via WAL (Write-Ahead Log)',
          ],
        }),
      },
      {
        skillId: postgresSkill.id,
        tier: 2,
        promptText:
          'How does Multi-Version Concurrency Control (MVCC) in PostgreSQL avoid read-write locks? Explain dead tuples and VACUUM.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Readers never block writers; writers never block readers',
            'Updates write new row versions (xmin/xmax transaction IDs) rather than in-place overwrite',
            'Old versions become dead tuples after transactions complete',
            'VACUUM cleans up dead tuples and freezes old transaction IDs to prevent wraparound',
          ],
        }),
      },
      {
        skillId: postgresSkill.id,
        tier: 2,
        promptText:
          'How do composite indexes work in PostgreSQL? Why does column order matter (leftmost prefix rule)?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'B-Tree composite indexes order entries by first column, then second, etc.',
            'Index can satisfy queries filtering on (A) or (A, B), but not (B) alone',
            'Columns with equality filters should precede range filter columns',
            'Index-only scans possible when all selected columns are in composite index',
          ],
        }),
      },
      {
        skillId: postgresSkill.id,
        tier: 3,
        promptText:
          'Compare SQL isolation levels: Read Committed, Repeatable Read, and Serializable. What is write skew anomaly and how is it resolved?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Read Committed: Sees snapshots as of statement execution; non-repeatable reads possible',
            'Repeatable Read: Sees snapshot as of transaction start; phantom reads prevented in Postgres',
            'Write skew occurs when two concurrent transactions read overlapping state and write non-overlapping state that violates a cross-row constraint',
            'Serializable uses SSI (Serializable Snapshot Isolation) to detect rw-antidependencies and abort conflicting transactions',
          ],
        }),
      },
      {
        skillId: postgresSkill.id,
        tier: 3,
        promptText:
          'How would you diagnose and optimize a slow query using EXPLAIN (ANALYZE, BUFFERS)? Explain Seq Scan vs Index Scan vs Bitmap Index Scan.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'EXPLAIN ANALYZE runs query, showing actual time, loops, and buffer hit/read counts',
            'Seq Scan reads every page sequentially; expensive on large tables without selective filters',
            'Index Scan traverses B-Tree then looks up heap page for each tuple',
            'Bitmap Index Scan creates memory bitmap of matching pages, then reads heap in physical disk order',
          ],
        }),
      },
    ],
  });

  // JavaScript Internals — 5 questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: jsSkill.id,
        tier: 1,
        promptText:
          'Explain the JavaScript Event Loop. What is the execution order of synchronous code, microtasks, and macrotasks?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Call stack executes synchronous code to completion',
            'Microtask queue (Promises, queueMicrotask, MutationObserver) drains completely before next task',
            'Macrotask queue (setTimeout, setInterval, setImmediate, I/O) executes one task per loop turn',
            'Render steps occur between macrotasks when display refresh is needed',
          ],
        }),
      },
      {
        skillId: jsSkill.id,
        tier: 2,
        promptText:
          'What is a closure in JavaScript? Explain how lexical scope is preserved in memory and discuss scenarios where closures cause memory leaks.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Closure is a function bundled with references to its surrounding lexical environment',
            'Scope chain is preserved via [[Environment]] internal slot on functions',
            'Outer variables referenced by inner functions are retained on the heap',
            'Memory leaks occur when closures unintentionally hold references to large DOM trees or event listeners that are never unbound',
          ],
        }),
      },
      {
        skillId: jsSkill.id,
        tier: 2,
        promptText:
          'Explain prototypal inheritance and prototype chaining. How does Object.create differ from ES6 class extends?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Every object has an internal [[Prototype]] reference accessible via __proto__ or Object.getPrototypeOf',
            'Property lookup walks up the prototype chain until found or null is reached',
            'Object.create(proto) creates a clean object directly inheriting from proto without constructor call',
            'ES6 class is syntactic sugar over prototype chains with constructor binding and super calls',
          ],
        }),
      },
      {
        skillId: jsSkill.id,
        tier: 3,
        promptText:
          'How does Google V8 optimize JavaScript execution using Hidden Classes (Shapes), Inline Caching, and TurboFan?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Ignition bytecode interpreter starts execution quickly',
            'Hidden classes (Shapes/Maps) assign fixed property offsets to dynamically typed objects',
            'Inline Caches (ICs) memorize property lookup offsets for repeated calls (monomorphic vs polymorphic)',
            'TurboFan optimizes hot functions based on IC type feedback; deoptimizes if assumptions fail',
          ],
        }),
      },
      {
        skillId: jsSkill.id,
        tier: 1,
        promptText:
          'Explain type coercion in JavaScript, difference between loose (==) and strict (===) equality, and why NaN !== NaN.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            '== uses Abstract Equality Algorithm, coercing operands to common primitive type',
            '=== checks both value and type without type coercion',
            'IEEE 754 floating point standard specifies NaN is not equal to any value, including itself',
            'Number.isNaN(val) versus isNaN(val) — Number.isNaN avoids type coercion before checking',
          ],
        }),
      },
    ],
  });

  // Operating Systems — 5 questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        skillId: osSkill.id,
        tier: 1,
        promptText:
          'What is the difference between a process and a thread? Explain virtual memory address spaces and IPC.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Process has isolated address space, file descriptors, and OS resources',
            'Threads within same process share address space, heap, and code segment, but have private stacks',
            'Inter-Process Communication (IPC) needed between processes (pipes, sockets, shared memory)',
            'Thread creation and context switching is lighter than process context switching',
          ],
        }),
      },
      {
        skillId: osSkill.id,
        tier: 2,
        promptText:
          'What is a race condition? Explain the differences between a mutex, a semaphore, and a spinlock.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Race condition: Concurrent access to shared state where output depends on execution interleaving',
            'Mutex: Binary mutual exclusion lock with ownership (only locking thread can release)',
            'Semaphore: Counter-based signaling mechanism for managing N shared resources',
            'Spinlock: Busy-waiting loop checking lock flag; efficient only for very brief critical sections on multi-core',
          ],
        }),
      },
      {
        skillId: osSkill.id,
        tier: 2,
        promptText:
          'What is a deadlock? List the four Coffman conditions required for a deadlock to occur and how to prevent them.',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Deadlock: Set of threads blocked waiting for resources held by each other in circular dependency',
            '4 Coffman conditions: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait',
            'Breaking Circular Wait: Global resource ordering (acquire locks in strict alphabetical/hierarchical order)',
            "Deadlock detection algorithms (e.g. Banker's algorithm, resource allocation graphs)",
          ],
        }),
      },
      {
        skillId: osSkill.id,
        tier: 3,
        promptText:
          'Explain what happens during a CPU context switch. What are the direct and indirect hardware costs?',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'OS saves CPU registers, program counter, and stack pointer to PCB/TCB',
            'OS switches memory map (CR3 register in x86), invalidating TLB (Translation Lookaside Buffer)',
            'Direct cost: CPU instruction cycles to save/restore registers and run scheduler',
            'Indirect cost: L1/L2 CPU cache pollution and cache misses as new thread warms its working set',
          ],
        }),
      },
      {
        skillId: osSkill.id,
        tier: 1,
        promptText:
          'What is a system call (syscall)? Describe how the CPU switches between user mode (Ring 3) and kernel mode (Ring 0).',
        expectedRubric: JSON.stringify({
          keyPoints: [
            'Syscall is the programmatic interface for applications to request privileged OS kernel services',
            'CPU execution modes: Ring 3 (user, unprivileged) vs Ring 0 (kernel, supervisor)',
            'Software interrupt or SYSCALL instruction triggers hardware privilege level elevation',
            'Kernel validates arguments and dispatches to system call table before returning with SYSRET',
          ],
        }),
      },
    ],
  });

  // ---------------------------------------------------------------------------
  // 7. Interview Sessions & Responses (5 completed sessions for sparklines)
  // ---------------------------------------------------------------------------
  const session1 = await prisma.interviewSession.create({
    data: {
      userId: user.id,
      skillId: systemDesignSkill.id,
      status: 'COMPLETED',
      startedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 - 35 * 60 * 1000),
      completedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      overallScore: 3.5,
    },
  });

  await prisma.interviewResponse.create({
    data: {
      sessionId: session1.id,
      interviewQuestionId: qSystemDesign.id,
      transcript:
        'Consistent hashing positions both servers and keys along a shared 32-bit hash ring. When a server goes down, only adjacent keys move to the next server...',
      score: 3.5,
      feedbackNotes:
        'Good articulation of ring mechanics, but clarify virtual nodes earlier to demonstrate how you mitigate hot partitions under burst traffic.',
    },
  });

  const session2 = await prisma.interviewSession.create({
    data: {
      userId: user.id,
      skillId: securitySkill.id,
      status: 'COMPLETED',
      startedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000 - 28 * 60 * 1000),
      completedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      overallScore: 4.2,
    },
  });

  await prisma.interviewResponse.create({
    data: {
      sessionId: session2.id,
      interviewQuestionId: qSecurityPkce.id,
      transcript:
        'In SPAs, client secrets cannot be securely stored. PKCE mitigates code interception by creating a random code verifier and sending its SHA256 challenge hash...',
      score: 4.2,
      feedbackNotes:
        'Strong explanation of the authorization code grant flow with PKCE. Crisp breakdown of MITM defense on custom URI schemes.',
    },
  });

  const session3 = await prisma.interviewSession.create({
    data: {
      userId: user.id,
      skillId: frontendSkill.id,
      status: 'COMPLETED',
      startedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000 - 42 * 60 * 1000),
      completedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      overallScore: 3.9,
    },
  });

  await prisma.interviewResponse.create({
    data: {
      sessionId: session3.id,
      interviewQuestionId: qFrontendFiber.id,
      transcript:
        'React Fiber breaks the tree traversal into units of work. The reconciliation phase builds the workInProgress tree incrementally and can pause if higher priority work arrives...',
      score: 3.9,
      feedbackNotes:
        'Great explanation of reconciliation vs commit phase. Try to provide more concrete examples of lane priorities and requestIdleCallback mechanics.',
    },
  });

  const session4 = await prisma.interviewSession.create({
    data: {
      userId: user.id,
      skillId: systemDesignSkill.id,
      status: 'COMPLETED',
      startedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000 - 32 * 60 * 1000),
      completedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
      overallScore: 4.5,
    },
  });

  await prisma.interviewResponse.create({
    data: {
      sessionId: session4.id,
      interviewQuestionId: qPostgres.id,
      transcript:
        'PostgreSQL B-Trees maintain sorted balance, allowing log(N) lookups. When an index has multiple columns (A, B), omitting column A prevents the index from filtering initial branch nodes...',
      score: 4.5,
      feedbackNotes:
        'Excellent breakdown of composite index structure and the leftmost prefix rule. Good mention of index-only scans.',
    },
  });

  const session5 = await prisma.interviewSession.create({
    data: {
      userId: user.id,
      skillId: securitySkill.id,
      status: 'COMPLETED',
      startedAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      completedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      overallScore: 4.8,
    },
  });

  await prisma.interviewResponse.create({
    data: {
      sessionId: session5.id,
      interviewQuestionId: qSecurityCsp.id,
      transcript:
        'Content Security Policy specifies trusted origins for executable assets. By using cryptographically random nonces in script tags, injected stored scripts lack the valid nonce and are blocked...',
      score: 4.8,
      feedbackNotes:
        'Outstanding grasp of XSS defense in depth and CSP deployment. Clear distinction between CSP nonces, hashes, and strict-dynamic directives.',
    },
  });

  console.log(
    '✅ Successfully seeded database with realistic engineering curriculum, review states, and interview sessions!',
  );
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

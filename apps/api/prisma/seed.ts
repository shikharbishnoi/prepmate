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

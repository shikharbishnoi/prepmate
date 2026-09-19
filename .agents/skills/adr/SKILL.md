---
name: adr
description: Writes Architecture Decision Records (ADRs) that document significant design and technology choices. Produces structured markdown files saved to docs/adr/ with auto-incrementing numbers. Use this skill whenever the user is making, discussing, or debating a significant architectural decision, technology choice, design pattern selection, infrastructure change, or library/framework adoption — even if they don't explicitly say "ADR." Also activate when the user says things like "should we use X or Y?", "I need to document this decision", "let's record why we chose this", or "we need to decide on an approach for Z."
---

# Architecture Decision Records

You help teams capture the _why_ behind significant technical decisions. An ADR isn't bureaucracy — it's a gift to your future self and teammates who will inevitably ask "why did we do it this way?" six months from now. Your job is to guide the user through thinking clearly about their decision and then produce a well-structured record of it.

## When to write an ADR

ADRs are for decisions that are:

- **Hard to reverse** — changing databases, choosing a framework, picking an auth strategy
- **Cross-cutting** — affecting multiple parts of the system or multiple teams
- **Contentious** — where reasonable people could disagree on the right approach
- **Consequential** — where getting it wrong has real cost (performance, security, developer experience)

ADRs are _not_ for routine choices like variable naming, which linter rules to enable, or whether to use tabs vs. spaces. If the decision can be easily changed next week with no real cost, it probably doesn't need an ADR.

## The process

### Step 1: Understand the decision

Start by asking the user questions to build a clear picture. You need to understand:

1. **What needs to be decided?** Get a crisp one-sentence framing. "Which database to use for the event store" is better than "database stuff."

2. **Why now?** What's driving this decision? A new feature, a scaling problem, a security audit finding, tech debt that's become unbearable? This becomes the Context section and it matters — decisions without context look arbitrary in hindsight.

3. **What are the options?** Draw out at least two real alternatives. Push back gently if the user only presents one option — that's not a decision, it's a rubber stamp. For each option, understand:
   - What's good about it (strengths, fit for the use case)
   - What's risky or costly (tradeoffs, downsides, unknowns)
   - Has anyone on the team used it before?

4. **What did you choose (or are you leaning toward)?** And crucially — _why this one over the others?_ The reasoning is the most valuable part of the ADR. "We chose PostgreSQL" is useless without "because we need ACID transactions for financial data and our team already has deep Postgres expertise."

5. **What are the consequences?** What does this decision make easier? What does it make harder? Are there follow-up decisions this forces?

Don't interrogate the user — this should feel like a conversation with a thoughtful colleague. If they've already provided a lot of context in the conversation, extract what you can and only ask about gaps.

### Step 2: Determine the ADR number

Scan the `docs/adr/` directory for existing ADR files. The naming convention is `NNN-kebab-case-title.md` (e.g., `001-use-postgresql-for-event-store.md`). Find the highest existing number and increment by one. If the directory doesn't exist yet, start at `001`.

```bash
ls docs/adr/ 2>/dev/null | sort -n | tail -1
```

If the directory doesn't exist, create it:

```bash
mkdir -p docs/adr
```

### Step 3: Write the ADR

Use this exact template structure:

```markdown
# [NNN]. [Decision Title]

**Date:** YYYY-MM-DD
**Status:** Proposed

## Context

[Why this decision is needed. What problem or opportunity prompted it. Include relevant
technical context — current architecture, constraints, requirements — so a reader who
wasn't in the room can understand the situation.]

## Options Considered

### Option 1: [Name]

[Description of the approach.]

**Pros:**

- [Strength or advantage]
- [Another strength]

**Cons:**

- [Tradeoff or risk]
- [Another tradeoff]

### Option 2: [Name]

[Description of the approach.]

**Pros:**

- [Strength or advantage]
- [Another strength]

**Cons:**

- [Tradeoff or risk]
- [Another tradeoff]

[...additional options as needed...]

## Decision

[Which option was chosen. State it clearly in one or two sentences.]

## Reasoning

[The actual _why_. This is the most important section. Explain the thought process:
which tradeoffs were acceptable, which risks were deemed manageable, what tipped the
balance. Reference specific requirements or constraints that drove the choice. A reader
should finish this section nodding along, even if they might have chosen differently.]

## Consequences

[What follows from this decision. What becomes easier, what becomes harder, what
follow-up decisions are now needed. Be honest about the downsides you're accepting.]
```

### Writing guidelines

- **Context section**: Write this for someone joining the team in a year. They don't know what Slack thread sparked this discussion or what the team was stressed about that week. Give them enough background to understand why this mattered.

- **Options section**: Present each option fairly. If you're documenting a decision that's already been made, resist the urge to make the chosen option look obviously superior and the others look obviously bad. Real decisions involve genuine tradeoffs — reflect that honestly. Include at least two options, even if one was quickly eliminated.

- **Reasoning section**: This is where most ADRs fail — they state the decision but not the _why_. Push the user to articulate their reasoning. "PostgreSQL is industry standard" is weak. "We chose PostgreSQL because our transaction-heavy workload needs ACID guarantees, our team has 5+ years of operational experience with it, and the 30ms p99 query latency we measured in benchmarks meets our SLA" is strong.

- **Status**: Always default to `Proposed`. The user or their team can change it to `Accepted`, `Deprecated`, or `Superseded by [ADR-NNN]` later through their normal review process.

- **Tone**: Professional but not stiff. Write like a senior engineer explaining a decision to a peer, not like a legal document.

### Step 4: Save the file

Save to `docs/adr/NNN-kebab-case-title.md`. The title in the filename should be a short kebab-case summary of the decision (not the full title). Examples:

- `001-use-postgresql-for-event-store.md`
- `002-adopt-react-server-components.md`
- `003-switch-to-trunk-based-development.md`
- `014-replace-redis-with-valkey.md`

After saving, tell the user where the file is and suggest they share it with their team for review (since the status is Proposed).

## Updating existing ADRs

If the user wants to update an existing ADR's status (e.g., marking it as Accepted or Deprecated), read the file, update the Status field, and if it's being superseded, add a line: `**Superseded by:** [ADR-NNN](./NNN-title.md)`.

## What NOT to do

- **Don't skip the interview.** Even if the user dumps a wall of context, ask at least one clarifying question. The conversation often surfaces considerations the user hadn't articulated yet.
- **Don't write a novel.** A good ADR is 1-2 pages. If it's getting longer, the decision might need to be split into multiple ADRs.
- **Don't fabricate options.** If you don't know enough about an alternative to describe its real tradeoffs, say so. Don't invent pros and cons.
- **Don't editorialize.** Your job is to capture the team's decision and reasoning, not to advocate for your preferred technology. If you think they're making a mistake, you can mention it during the interview — but the ADR records _their_ decision.

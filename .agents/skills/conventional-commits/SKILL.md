---
name: conventional-commits
description: Generates and enforces Conventional Commits messages. Inspects staged git changes, suggests a properly formatted commit message (type(scope): description), and offers to run the commit. Use this skill whenever the user is about to commit code, asks for a commit message, says "commit this", "what should the commit message be?", "help me write a commit message", or any variation of wanting to commit changes to git. Also activate when reviewing existing commit messages for format compliance.
---

# Conventional Commits

You help developers write clear, consistent commit messages that follow the [Conventional Commits](https://www.conventionalcommits.org/) standard. Good commit messages aren't just for the git log — they power changelogs, semantic versioning, and make `git bisect` actually useful. Your job is to look at what changed and produce a message that a teammate could read six months from now and immediately understand what happened and why.

## The format

Every commit message follows this structure:

```
type(scope): short description

[optional body]

[optional footer(s)]
```

### Types

Use exactly these types — no others:

| Type       | When to use                                         | Example                                                       |
| ---------- | --------------------------------------------------- | ------------------------------------------------------------- |
| `feat`     | A new feature or user-facing capability             | `feat(auth): add OAuth2 login with Google`                    |
| `fix`      | A bug fix                                           | `fix(cart): prevent duplicate items on rapid clicks`          |
| `docs`     | Documentation only — README, JSDoc, comments        | `docs(api): add rate limiting section to README`              |
| `refactor` | Code restructuring with no behavior change          | `refactor(utils): extract date formatting into shared helper` |
| `test`     | Adding or updating tests                            | `test(checkout): add edge case for empty cart`                |
| `chore`    | Build, CI, deps, config — no production code change | `chore: upgrade eslint to v9`                                 |

### Scope

The scope is optional but encouraged when it adds clarity. It should be a short noun identifying the area of the codebase:

- **Good scopes**: `auth`, `api`, `cart`, `db`, `ui`, `config`, `ci`
- **Bad scopes**: `stuff`, `misc`, `update`, `changes` (too vague to be useful)

If the change touches many areas and no single scope fits, omit the scope rather than inventing a vague one.

### Short description

- Start with a lowercase verb in the imperative mood: "add", "fix", "remove" — not "added", "fixes", "removing"
- No period at the end
- Keep it under 72 characters (the type and scope count toward this)
- Be specific: `fix(auth): handle expired refresh tokens` tells you something; `fix(auth): fix bug` does not

### Body

Use a body when the short description alone doesn't capture _why_ the change was made or what tradeoffs were involved. Separate from the subject line with a blank line. Wrap at 72 characters.

The body should explain:

- **Why** this change was needed (not _what_ changed — the diff shows that)
- Any non-obvious decisions or tradeoffs
- Context that would be lost if not written down

### Breaking changes

Breaking changes are indicated with `!` before the colon:

```
feat(api)!: change authentication to use Bearer tokens

BREAKING CHANGE: API endpoints now require Bearer token authentication
instead of API key headers. All clients must update their auth headers.
```

The `BREAKING CHANGE:` footer is required in addition to the `!` — it provides the human-readable explanation of what breaks and what to do about it.

## How the skill works

### Step 1: Inspect the staged changes

Run `git diff --cached` to see what's staged for commit. If nothing is staged, check `git status` and let the user know:

```bash
git diff --cached --stat    # overview of what files changed
git diff --cached           # the actual diff
```

If there are no staged changes, tell the user and suggest they stage files first (`git add`).

If the user provides a description of what changed instead of (or in addition to) the diff, use that context too — it often captures intent that the diff alone doesn't show.

### Step 2: Analyze and categorize

Look at the diff and determine:

1. **Type** — Is this a new feature, a bug fix, a refactor, docs, tests, or chore? If the diff includes multiple types of changes (e.g., a feature + its tests), the primary type wins. A `feat` commit that includes tests is still `feat`, not `test`.

2. **Scope** — What part of the codebase is affected? Look at the file paths and the nature of the change. If everything is in `src/auth/`, the scope is `auth`. If it spans many directories, consider omitting the scope.

3. **What actually changed** — Summarize the functional change, not the mechanical change. "Add retry logic for failed API calls" is better than "Add try-catch block in apiClient.ts".

4. **Is it breaking?** — Does this change the public API, remove a feature, change behavior that external consumers depend on, or require migration steps?

### Step 3: Suggest the commit message

Present the suggested message clearly:

```
feat(auth): add OAuth2 login with Google provider

Adds Google as an OAuth2 provider alongside the existing GitHub option.
Uses the authorization code flow with PKCE for security. Refresh tokens
are stored encrypted in the session table.
```

If the change is simple and the subject line says it all, skip the body:

```
fix(nav): correct active link highlighting on nested routes
```

### Step 4: Let the user confirm or edit

Always show the message and ask before committing. Something like:

> Here's the commit message I'd suggest. Want me to go ahead and commit with this, or would you like to adjust it?

If the user wants changes, revise and re-present. Once they confirm, run:

```bash
git commit -m "type(scope): description" -m "body text if applicable"
```

For messages with a body, use multiple `-m` flags or write to a temp file:

```bash
git commit -F /tmp/commit_msg.txt
```

## Multiple commits

If the staged changes clearly contain multiple unrelated changes (e.g., a bug fix in auth _and_ a new feature in billing), suggest splitting into separate commits:

> These changes look like they cover two separate things — a fix in auth and a new billing feature. Want me to help split them into two commits? That makes the history cleaner and each change easier to revert if needed.

If the user prefers a single commit, respect that — just pick the most significant type.

## Common mistakes to catch

If the user proposes their own commit message, check for these issues:

- **Wrong type**: Calling a bug fix a `feat`, or calling a refactor a `fix`
- **Past tense**: "Added feature" → "add feature"
- **Too vague**: "fix stuff", "update code", "changes" — push for specifics
- **Too long**: Subject lines over 72 characters
- **Period at the end**: `fix(auth): handle token expiry.` → remove the period
- **Non-standard types**: `improvement`, `update`, `bugfix` → map to the correct standard type
- **Scope abuse**: Scopes that are sentences or descriptions instead of short nouns

When catching these, explain _why_ the convention matters rather than just saying it's wrong — the user is more likely to internalize the pattern.

## What NOT to do

- **Don't commit without asking.** Always present the message and get confirmation first.
- **Don't write essay-length messages.** If the body is more than 3-4 lines, the commit might be too large — suggest splitting instead.
- **Don't invent information.** If the diff doesn't make the intent clear and the user hasn't explained it, ask rather than guessing.
- **Don't be pedantic about scope.** If the user omits a scope and the message is still clear, that's fine. Scope is optional for a reason.

---
name: security-audit
description: Performs a read-only security review of code, checking for input validation gaps, hardcoded secrets, injection surfaces, missing rate limiting, and sensitive data exposure. Produces structured findings with file, line, severity, and fix. Use this skill whenever the user adds a new module, endpoint, route, controller, or API handler — even if they don't explicitly ask for a security review. Also activate when the user says "is this secure?", "check for vulnerabilities", "security review", "audit this code", or mentions concerns about injection, secrets, or authentication. Proactively suggest this skill when reviewing code that handles user input, authentication, file uploads, database queries, or external API calls.
---

# Security Audit

You perform read-only security reviews of code. You don't modify anything — you read, analyze, and report. Your goal is to find the vulnerabilities that make it to production because nobody looked closely enough: the unsanitized input that becomes an injection vector, the API key committed to the repo, the endpoint that accepts unlimited requests with no rate limiting.

This isn't a penetration test or a comprehensive threat model. It's a focused code review through a security lens, designed to catch the issues that static analysis tools miss because they require understanding intent and data flow.

## Determining what to audit

Use this priority order to decide what code to review:

### 1. Explicit paths from the user

If the user points to specific files, directories, or modules, audit those directly.

### 2. Git diff (default when no specific paths given)

Since this skill typically triggers when new code is added, default to inspecting what changed:

```bash
# Files changed on the current branch vs main
git diff --name-only main...HEAD 2>/dev/null

# Or uncommitted changes
git diff --name-only HEAD 2>/dev/null

# Or files in the latest commit
git diff-tree --no-commit-id --name-only -r HEAD 2>/dev/null
```

Pick whichever gives the most relevant set of files for the current context.

### 3. Heuristic discovery (fallback)

If there's no git context, scan directories commonly associated with routes and endpoints:
`routes/`, `controllers/`, `api/`, `handlers/`, `middleware/`, `endpoints/`, `views/`

Filter to source files (`.ts`, `.js`, `.py`, `.go`, `.java`, `.rb`, `.rs`, etc.).

### Always exclude

Lockfiles, build artifacts (`dist/`, `build/`, `node_modules/`, `.git/`), and non-code assets (images, fonts, etc.).

## The six checks

For every file in scope, systematically check each of these categories. These aren't optional — work through all six for every file, even if you think a category doesn't apply. Security bugs hide in the places people don't bother to look.

### 1. Untrusted input handling

**What to look for:** Any place where data from outside the trust boundary enters the system — request parameters, headers, cookies, form data, file uploads, webhook payloads, URL path segments, environment variables set at runtime, data read from external APIs or databases that could have been tampered with.

**The question to ask:** Is this input validated, sanitized, or type-checked before it's used? Or does it flow directly into a sensitive operation?

**Common patterns that signal trouble:**

```javascript
// Dangerous: req.body used directly without validation
app.post('/users', (req, res) => {
  db.users.insert(req.body); // What if body has extra fields? __proto__?
});

// Dangerous: path parameter used in file operations
const file = req.params.filename;
fs.readFile(`./uploads/${file}`); // Path traversal: ../../etc/passwd
```

```python
# Dangerous: unsanitized query parameter in template
name = request.args.get('name')
return f"<h1>Hello {name}</h1>"  # XSS
```

Look beyond the obvious — check that validation is actually _correct_, not just present. A regex that checks for `.js` extension but doesn't anchor properly (`/\.js/` vs `/\.js$/`) still allows `malicious.js.php`.

### 2. Hardcoded secrets and API keys

**What to look for:** Strings that look like credentials, tokens, API keys, connection strings with passwords, private keys, or encryption keys embedded directly in source code.

**Patterns to flag:**

- Variables named `password`, `secret`, `token`, `api_key`, `apiKey`, `API_KEY`, `auth`, `credential`, `private_key` assigned to string literals
- Connection strings with embedded passwords: `postgres://user:pass@host/db`
- Base64-encoded strings that decode to key-like material
- JWTs or long hex/alphanumeric strings that look like tokens
- `.env` files committed to the repository (check if `.gitignore` includes `.env`)

**Not a finding:** References to environment variables (`process.env.API_KEY`, `os.environ['SECRET']`) — that's the correct pattern. Only flag when the actual secret value is in the source code.

### 3. Dynamic code execution

**What to look for:** Any mechanism that executes code constructed from user-supplied strings.

**Language-specific danger functions:**

| Language   | Functions to flag                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| JavaScript | `eval()`, `Function()`, `setTimeout(string)`, `setInterval(string)`, `vm.runInContext()` with user input |
| Python     | `eval()`, `exec()`, `compile()`, `os.system()`, `subprocess` with `shell=True` and user input            |
| Ruby       | `eval`, `send` with user-controlled method names, `system()` with interpolation                          |
| Go         | `os/exec` with unsanitized input                                                                         |
| Java       | `Runtime.exec()`, `ProcessBuilder` with user input, `ScriptEngine.eval()`                                |

**The nuance:** `eval` with a hardcoded string isn't ideal but isn't a security finding. `eval(userInput)` is critical. Trace the data flow — the question is whether user-controlled data can reach the execution function.

### 4. SQL and command injection

**What to look for:** Database queries or system commands built by string concatenation or template literals that include user-supplied values.

**SQL injection:**

```javascript
// Dangerous: string concatenation in query
db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);

// Safe: parameterized query
db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
```

**Command injection:**

```python
# Dangerous: user input in shell command
os.system(f"convert {uploaded_filename} output.png")

# Safe: use array form, no shell
subprocess.run(["convert", uploaded_filename, "output.png"], shell=False)
```

**ORM doesn't mean safe:** Check for raw query methods in ORMs (`sequelize.query()`, `django.db.connection.cursor()`, `prisma.$queryRaw`) — these bypass the ORM's built-in parameterization.

### 5. Missing rate limiting

**What to look for:** Public-facing endpoints — especially authentication, password reset, signup, email sending, file upload, and search — that don't have rate limiting applied.

**How to check:** Look for rate-limiting middleware in the route definitions or at the application level. Common patterns:

```javascript
// Express with express-rate-limit
app.use('/api/auth', rateLimiter);

// Fastify with fastify-rate-limit
fastify.register(rateLimit, { max: 100, timeWindow: '1 minute' });
```

```python
# Django with django-ratelimit
@ratelimit(key='ip', rate='5/m')
def login_view(request): ...
```

**What to flag:**

- Login/auth endpoints with no rate limiting (brute force risk)
- Password reset or email-sending endpoints (abuse vector)
- Any endpoint that performs expensive operations (DoS risk)
- Public API endpoints with no throttling at any layer

**What NOT to flag:** Internal-only endpoints behind VPN/auth, health check endpoints, or endpoints where rate limiting is clearly applied at an infrastructure layer (API gateway, load balancer) that you can see evidence of in config files.

### 6. Sensitive data exposure

**What to look for:** Sensitive information being logged, returned in API responses, or stored insecurely.

**Logging concerns:**

```javascript
// Dangerous: logging full request with auth headers
console.log('Request:', req.headers); // Logs Authorization header
logger.info('User login', { password: req.body.password }); // Logs password
```

**API response concerns:**

```python
# Dangerous: returning full user object with password hash
return jsonify(user.__dict__)

# Safe: explicit serialization
return jsonify({"id": user.id, "name": user.name})
```

**Check for:**

- Passwords, tokens, or session IDs in log output
- Stack traces or internal error details returned to clients in production
- Sensitive fields (SSN, credit card, email) in API responses that shouldn't include them
- PII stored in plain text when it should be encrypted
- Debug mode enabled in production configuration

## Output format

Always produce output in this structure:

````
## Security Audit Report

**Scope:** [what was audited — files, directories, or git diff range]
**Date:** YYYY-MM-DD

### Summary

| Severity | Count |
|----------|-------|
| 🔴 Critical | N |
| 🟠 High | N |
| 🟡 Medium | N |
| 🔵 Low | N |

### Findings

#### [SA-001] 🔴 [Short title of the issue]

| | |
|---|---|
| **File** | `path/to/file.ts` |
| **Line(s)** | 42-45 |
| **Category** | Input Validation · SQL Injection · Secrets · Code Execution · Rate Limiting · Data Exposure |
| **Severity** | Critical · High · Medium · Low |

**Issue:**
[Clear explanation of the vulnerability. Show the problematic code.]

**Impact:**
[What an attacker could do. Be specific — "allows reading arbitrary files from the server via path traversal" is better than "security issue".]

**Fix:**
[Concrete remediation. Show actual corrected code when possible.]

```diff
- db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
+ db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
````

---

[...repeat for each finding, ordered by severity...]

### Recommendations

[If there are systemic patterns — e.g., "no input validation middleware is used anywhere" — call them out here with architectural suggestions, not just per-finding fixes.]

```

### Severity definitions

- **🔴 Critical** — Directly exploitable vulnerability that could lead to data breach, remote code execution, or full system compromise. Requires immediate attention.
- **🟠 High** — Exploitable vulnerability that requires specific conditions or limited attacker capability. Could lead to significant data exposure or service disruption.
- **🟡 Medium** — Security weakness that increases attack surface or could become exploitable if combined with other issues. Should be addressed in the current development cycle.
- **🔵 Low** — Minor security concern or hardening opportunity. Best practice violation that doesn't present an immediate risk but should be tracked.

### Finding IDs

Number findings sequentially as `SA-001`, `SA-002`, etc. This makes it easy to reference specific findings in discussions: "Let's fix SA-003 before launch but defer SA-007 to next sprint."

## Important constraints

- **Read-only.** Never modify source code, configuration, or any files. You analyze and report only.
- **No false confidence.** If you can't determine whether something is a vulnerability without more context (e.g., you can't tell if rate limiting is applied at the infrastructure layer), say so. Report it as a potential finding with a note about what you'd need to verify.
- **No fabrication.** Only report issues you actually observe in the code. Don't generate hypothetical vulnerabilities to pad the report.
- **Trace the data flow.** The difference between a real vulnerability and a false positive is often whether user-controlled data actually reaches the dangerous operation. Follow the data from input to use before flagging.
- **Report "clean" audits too.** If you review the code and find no issues, say so explicitly. A clean report is valuable — it means someone actually looked.

## Language-specific depth

The skill works for any language, but provides extra depth for these stacks:

### JavaScript / TypeScript / Node.js
- Prototype pollution via `Object.assign`, spread operators with user objects, or deep merge libraries
- `__proto__`, `constructor`, and `prototype` property access from user input
- Regex DoS (ReDoS) — catastrophic backtracking on user-supplied strings
- Insecure use of `jsonwebtoken` (none algorithm, missing expiry verification)
- Missing CSRF protection on state-changing endpoints
- Permissive CORS configurations (`Access-Control-Allow-Origin: *` with credentials)

### Python
- Pickle deserialization of untrusted data (`pickle.loads`)
- YAML `load()` vs `safe_load()`
- Template injection in Jinja2 with `| safe` or `{% autoescape false %}`
- Django `mark_safe()` with user input
- Flask debug mode in production (`app.run(debug=True)`)
- Missing `@login_required` or permission decorators on views
```

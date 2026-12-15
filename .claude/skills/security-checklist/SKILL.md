---
name: security-checklist
description: Security checklist and code patterns to follow while writing code that adds authentication, handles user input, manages secrets, creates Server Actions or API endpoints, or touches payments. Use while building such a feature; to review a finished diff, use the built-in /security-review command instead.
metadata:
  origin: ECC
---

# Security Checklist Skill

Vendored from the ECC skill `security-review` and renamed so it does not collide with Claude Code's built-in `/security-review` command.

This skill ensures all code follows security best practices and identifies potential vulnerabilities.

> **In this repository (PokeCap):** the "Security rules (non-negotiable)" section of the project's `CLAUDE.md` is the source of truth and wins wherever this checklist disagrees with it. The project specifics that matter most:
>
> - The browser never talks to Supabase. Data access happens in Server Components, Server Actions and Route Handlers, through `getPublicSupabase()`, `getUserSupabase(session)` or `getAdminSupabase()` (which bypasses RLS and is only used after validating input and authorising the caller).
> - Auth goes through `src/lib/auth/session.ts` (`getUserSession()` / `getAdminSession()` inside Server Actions and Route Handlers). Clerk owns the session cookies; never hand-roll token storage.
> - Clerk user IDs are text. RLS policies compare `((select auth.jwt()) ->> 'sub')` to a text column. Never use `auth.uid()`.
> - Rate limiting is `rateLimit(bucket, identifier)` from `src/lib/security/rate-limit.ts` (Upstash Redis, in-memory fallback). Public forms also carry a honeypot field.
> - Secrets are read in `src/lib/env.server.ts` (`server-only`). Nothing secret gets a `NEXT_PUBLIC_` name.
> - Prices and stock come from the database (`create_pending_order`); an order is only marked paid by the signature-verified Stripe webhook.
>
> Upstream sections on blockchain wallets and `express-rate-limit`, and the AWS-focused `cloud-infrastructure-security.md` reference, were removed from this copy because they do not apply here.

## When to Activate

- Implementing authentication or authorization
- Handling user input or file uploads
- Creating new API endpoints
- Working with secrets or credentials
- Implementing payment features
- Storing or transmitting sensitive data
- Integrating third-party APIs

## Security Checklist

### 1. Secrets Management

#### FAIL: NEVER Do This
```typescript
const apiKey = "sk-proj-xxxxx"  // Hardcoded secret
const dbPassword = "password123" // In source code
```

#### PASS: ALWAYS Do This
```typescript
const apiKey = process.env.OPENAI_API_KEY
const dbUrl = process.env.DATABASE_URL

// Verify secrets exist
if (!apiKey) {
  throw new Error('OPENAI_API_KEY not configured')
}
```

#### Verification Steps
- [ ] No hardcoded API keys, tokens, or passwords
- [ ] All secrets in environment variables
- [ ] `.env.local` in .gitignore
- [ ] No secrets in git history
- [ ] Production secrets in the hosting platform's environment settings (Vercel)
- [ ] Server secrets read only through `src/lib/env.server.ts`; no secret has a `NEXT_PUBLIC_` name

### 2. Input Validation

#### Always Validate User Input
```typescript
import { z } from 'zod'

// Define validation schema
const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  age: z.number().int().min(0).max(150)
})

// Validate before processing
export async function createUser(input: unknown) {
  try {
    const validated = CreateUserSchema.parse(input)
    return await db.users.create(validated)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.issues }
    }
    throw error
  }
}
```

#### File Upload Validation
```typescript
function validateFileUpload(file: File) {
  // Size check (5MB max)
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    throw new Error('File too large (max 5MB)')
  }

  // Type check
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type')
  }

  // Extension check
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif']
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0]
  if (!extension || !allowedExtensions.includes(extension)) {
    throw new Error('Invalid file extension')
  }

  return true
}
```

#### Verification Steps
- [ ] All user inputs validated with schemas
- [ ] File uploads restricted (size, type, extension)
- [ ] No direct use of user input in queries
- [ ] Whitelist validation (not blacklist)
- [ ] Error messages don't leak sensitive info

### 3. SQL Injection Prevention

#### FAIL: NEVER Concatenate SQL
```typescript
// DANGEROUS - SQL Injection vulnerability
const query = `SELECT * FROM users WHERE email = '${userEmail}'`
await db.query(query)
```

#### PASS: ALWAYS Use Parameterized Queries
```typescript
// Safe - parameterized query
const { data } = await supabase
  .from('users')
  .select('id, email') // name the columns; never select('*') in this project
  .eq('email', userEmail)

// Or with raw SQL -- the value goes in the params array, never in the
// string. Use your driver's placeholder syntax (Postgres numbers its
// placeholders, MySQL uses "?").
await db.query(
  'SELECT * FROM users WHERE email = ?',
  [userEmail]
)
```

<!-- Do not write a literal dollar-sign-N placeholder anywhere in this file.
     Invoking this skill with arguments substitutes it away, and the example
     above then renders as concatenated SQL -- the exact anti-pattern this
     section warns against. Use "?" and name the Postgres form in prose. -->

#### Verification Steps
- [ ] All database queries use parameterized queries
- [ ] No string concatenation in SQL
- [ ] ORM/query builder used correctly
- [ ] Supabase queries properly sanitized

### 4. Authentication & Authorization

#### JWT Token Handling
```typescript
// FAIL: WRONG: localStorage (vulnerable to XSS)
localStorage.setItem('token', token)

// PASS: CORRECT: httpOnly cookies
res.setHeader('Set-Cookie',
  `token=${token}; HttpOnly; Secure; SameSite=Strict; Max-Age=3600`)
```

#### Authorization Checks

Every Server Action and Route Handler is a public HTTP endpoint. Take the caller's
identity from the session, never from an argument the caller supplies.

```typescript
"use server"
import { getAdminSession } from '@/lib/auth/session'

export async function archiveProduct(input: unknown) {
  // ALWAYS verify authorization first, inside the action itself
  const session = await getAdminSession()
  if (!session) return { ok: false, error: 'Not allowed.' }

  const parsed = ArchiveProductSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }

  // Only now touch the database
}
```

#### Row Level Security (Supabase)
```sql
-- Enable RLS on all tables
alter table public.profiles enable row level security;

-- Clerk user IDs are text, so compare the JWT "sub" claim to a text column.
-- Never use auth.uid() here: it casts to uuid and does not match Clerk IDs.
-- The (select ...) wrapper lets Postgres evaluate the claim once per query.

-- Customers can only read their own data
create policy "Customers read their own profile"
  on public.profiles for select
  to authenticated
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id);

-- Customers can only update their own data
create policy "Customers update their own profile"
  on public.profiles for update
  to authenticated
  using (((select auth.jwt()) ->> 'sub') = clerk_user_id)
  with check (((select auth.jwt()) ->> 'sub') = clerk_user_id);
```

Also name the role (`to anon` / `to authenticated`), grant table privileges
explicitly, and index the column each policy filters on.

#### Verification Steps
- [ ] Tokens stored in httpOnly cookies (not localStorage); in this project Clerk manages them
- [ ] Authorization re-checked inside every Server Action and Route Handler
- [ ] Row Level Security enabled on every table, with policies using `((select auth.jwt()) ->> 'sub')`
- [ ] Role-based access control implemented
- [ ] Session management secure

### 5. XSS Prevention

#### Sanitize HTML

In this project the rule is stricter: do not use `dangerouslySetInnerHTML` with user or database content at all. Render it as text. The only exception is JSON-LD built from our own data, which must escape `<`. The example below is the general pattern for projects that must render user HTML.

```typescript
import DOMPurify from 'isomorphic-dompurify'

// ALWAYS sanitize user-provided HTML
function renderUserContent(html: string) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p'],
    ALLOWED_ATTR: []
  })
  return <div dangerouslySetInnerHTML={{ __html: clean }} />
}
```

#### Content Security Policy

Start strict and loosen only with a documented removal plan. Do not default to
`'unsafe-inline'` or `'unsafe-eval'`; they neutralize much of CSP's protection
and should be treated as temporary compatibility debt.

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      base-uri 'self';
      object-src 'none';
      frame-ancestors 'none';
      script-src 'self';
      style-src 'self';
      img-src 'self' data: https:;
      font-src 'self';
      connect-src 'self' https://api.example.com;
    `.replace(/\s{2,}/g, ' ').trim()
  }
]
```

#### Verification Steps
- [ ] User-provided HTML sanitized
- [ ] CSP headers configured
- [ ] No unvalidated dynamic content rendering
- [ ] React's built-in XSS protection used

### 6. CSRF Protection

#### CSRF Tokens

Next.js Server Actions only accept POST and compare the `Origin` header with the host, which covers most forms in this project. State-changing Route Handlers need their own check (`isSameOrigin(request)` in `src/lib/security/request.ts`), and webhooks are authenticated by signature verification instead. The token pattern below is the general approach; `@/lib/csrf` is illustrative and does not exist in this repository.

```typescript
import { csrf } from '@/lib/csrf'

export async function POST(request: Request) {
  const token = request.headers.get('X-CSRF-Token')

  if (!csrf.verify(token)) {
    return NextResponse.json(
      { error: 'Invalid CSRF token' },
      { status: 403 }
    )
  }

  // Process request
}
```

#### SameSite Cookies
```typescript
res.setHeader('Set-Cookie',
  `session=${sessionId}; HttpOnly; Secure; SameSite=Strict`)
```

#### Verification Steps
- [ ] CSRF tokens on state-changing operations
- [ ] SameSite=Strict on all cookies
- [ ] Double-submit cookie pattern implemented

### 7. Rate Limiting

#### Rate limiting with Upstash

Use the project's helper. It keeps counters in Upstash Redis so limits are shared
across every server instance, and falls back to an in-memory limiter when Upstash
is not configured.

```typescript
import { rateLimit } from '@/lib/security/rate-limit'
import { getClientIp } from '@/lib/security/request'

export async function submitContactForm(_prev: unknown, formData: FormData) {
  // Identify signed-in callers by user ID, everyone else by IP address
  const limit = await rateLimit('form', await getClientIp())
  if (!limit.success) {
    return { ok: false, error: `Too many attempts. Try again in ${limit.retryAfter} seconds.` }
  }

  // Validate with zod, then do the work
}
```

#### Expensive Operations

Pick the tightest bucket that still lets a real customer through. Buckets and
their limits are defined in one place, `BUCKETS` in `src/lib/security/rate-limit.ts`
(for example `checkout` is stricter than `cart`). Add a new bucket there; do not
create ad hoc limiters elsewhere.

#### Verification Steps
- [ ] Rate limiting on everything a visitor can submit (Server Actions and Route Handlers)
- [ ] Public forms carry the honeypot field
- [ ] Stricter limits on expensive operations
- [ ] IP-based rate limiting
- [ ] User-based rate limiting (authenticated)

### 8. Sensitive Data Exposure

#### Logging
```typescript
// FAIL: WRONG: Logging sensitive data
console.log('User login:', { email, password })
console.log('Payment:', { cardNumber, cvv })

// PASS: CORRECT: Redact sensitive data
console.log('User login:', { email, userId })
console.log('Payment:', { last4: card.last4, userId })
```

#### Error Messages
```typescript
// FAIL: WRONG: Exposing internal details
catch (error) {
  return NextResponse.json(
    { error: error.message, stack: error.stack },
    { status: 500 }
  )
}

// PASS: CORRECT: Generic error messages
catch (error) {
  console.error('Internal error:', error)
  return NextResponse.json(
    { error: 'An error occurred. Please try again.' },
    { status: 500 }
  )
}
```

#### Verification Steps
- [ ] No passwords, tokens, or secrets in logs
- [ ] Error messages generic for users
- [ ] Detailed errors only in server logs
- [ ] No stack traces exposed to users

### 9. Dependency Security

#### Regular Updates
```bash
# Check for vulnerabilities
npm audit

# Fix automatically fixable issues
npm audit fix

# Update dependencies
npm update

# Check for outdated packages
npm outdated
```

#### Lock Files
```bash
# ALWAYS commit lock files
git add package-lock.json

# Use in CI/CD for reproducible builds
npm ci  # Instead of npm install
```

#### Verification Steps
- [ ] Dependencies up to date
- [ ] No known vulnerabilities (npm audit clean)
- [ ] Lock files committed
- [ ] Dependabot enabled on GitHub
- [ ] Regular security updates

## Security Testing

### Automated Security Tests
```typescript
// Test authentication
test('requires authentication', async () => {
  const response = await fetch('/api/protected')
  expect(response.status).toBe(401)
})

// Test authorization
test('requires admin role', async () => {
  const response = await fetch('/api/admin', {
    headers: { Authorization: `Bearer ${userToken}` }
  })
  expect(response.status).toBe(403)
})

// Test input validation
test('rejects invalid input', async () => {
  const response = await fetch('/api/users', {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email' })
  })
  expect(response.status).toBe(400)
})

// Test rate limiting
test('enforces rate limits', async () => {
  const requests = Array(101).fill(null).map(() =>
    fetch('/api/endpoint')
  )

  const responses = await Promise.all(requests)
  const tooManyRequests = responses.filter(r => r.status === 429)

  expect(tooManyRequests.length).toBeGreaterThan(0)
})
```

## Pre-Deployment Security Checklist

Before ANY production deployment:

- [ ] **Secrets**: No hardcoded secrets, all in env vars
- [ ] **Input Validation**: All user inputs validated
- [ ] **SQL Injection**: All queries parameterized
- [ ] **XSS**: User content sanitized
- [ ] **CSRF**: Protection enabled
- [ ] **Authentication**: Proper token handling
- [ ] **Authorization**: Role checks in place
- [ ] **Rate Limiting**: Enabled on all endpoints
- [ ] **HTTPS**: Enforced in production
- [ ] **Security Headers**: CSP, X-Frame-Options configured
- [ ] **Error Handling**: No sensitive data in errors
- [ ] **Logging**: No sensitive data logged
- [ ] **Dependencies**: Up to date, no vulnerabilities
- [ ] **Row Level Security**: Enabled in Supabase
- [ ] **CORS**: Properly configured
- [ ] **File Uploads**: Validated (size, type)
- [ ] **Payments**: Prices read from the database; orders marked paid only by the verified Stripe webhook

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security](https://nextjs.org/docs/security)
- [Supabase Security](https://supabase.com/docs/guides/auth)
- [Web Security Academy](https://portswigger.net/web-security)

---

**Remember**: Security is not optional. One vulnerability can compromise the entire platform. When in doubt, err on the side of caution.

# PokeCap

The PokeCap online shop: Pokémon singles, sealed product, graded slabs and supplies, plus a "sell us your cards" intake, customer accounts and an admin area.

Built with Next.js 16, Tailwind CSS 4, Supabase (database), Clerk (sign-in), Stripe (payments), Upstash (rate limiting), PostHog (analytics), Sentry (error reports) and Vercel (hosting).

## Where things stand

| Piece | Status |
|---|---|
| Website code | In this repository. Runs with no keys at all in "demo mode" (sample catalogue, checkout closed). |
| Database (Supabase) | Created: project `pokecap`, region Canada Central. Schema applied, row level security on every table, sample catalogue loaded. |
| Error monitoring (Sentry) | Project `pokecap-web` created and its DSN added to Vercel. |
| Hosting (Vercel) | Project `pokecap` is the real site. Public settings are added. Secret keys below still need adding. |
| Sign-in (Clerk) | Needs you: create the app and add keys (step 2). |
| Payments (Stripe) | Needs you: create the account and add keys (step 4). Checkout stays closed until you switch the store to live (step 7). |
| Rate limiting (Upstash) | Needs you (step 5). Until then a weaker built-in limiter is used. |
| Analytics (PostHog) | Optional (step 6). |

## Finish the setup

Every key goes into Vercel: **Project `pokecap` → Settings → Environment Variables**, for both Production and Preview. Never paste a secret key into chat, email or this repository. After adding keys, redeploy (Deployments → the latest one → Redeploy).

### 1. Supabase secret key

Supabase dashboard → project `pokecap` → Settings → API keys → create or copy a **secret key** (`sb_secret_...`).

| Vercel variable | Value |
|---|---|
| `SUPABASE_SECRET_KEY` | the secret key |

This key can read and write everything, so it only ever lives in Vercel. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are already set.

### 2. Clerk (customer accounts)

1. Create an application at dashboard.clerk.com. Email plus Google sign-in is a good start.
2. API keys page: copy both keys.
3. Webhooks → Add endpoint → `https://YOUR-SITE/api/webhooks/clerk`, events `user.created`, `user.updated`, `user.deleted`. Copy the signing secret.

| Vercel variable | Value |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | publishable key (`pk_...`) |
| `CLERK_SECRET_KEY` | secret key (`sk_...`) |
| `CLERK_WEBHOOK_SIGNING_SECRET` | webhook signing secret (`whsec_...`) |
| `ADMIN_USER_IDS` | your own Clerk user ID (`user_...`), found under Users after you sign up on the site. This is what lets you into `/admin`. Separate several with commas. |

### 3. Connect Clerk to Supabase (this is what makes row level security work for customers)

1. Clerk dashboard → Integrations (or "Supabase" under Setup) → **Activate Supabase integration**. Copy the Clerk domain it shows.
2. Supabase dashboard → Authentication → Sign In / Providers → **Third-party auth** → Add provider → Clerk → paste the domain.

After this, a signed-in customer's requests carry their Clerk identity, and the database itself refuses to show them anyone else's orders, wishlist or profile.

### 4. Stripe (payments)

1. Create the account at dashboard.stripe.com and complete the business details. Start in test mode.
2. Developers → API keys: copy the **secret key**.
3. Developers → Webhooks → Add destination → `https://YOUR-SITE/api/webhooks/stripe`, events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`. Copy the signing secret.

| Vercel variable | Value |
|---|---|
| `STRIPE_SECRET_KEY` | secret key (`sk_test_...` first, `sk_live_...` when ready) |
| `STRIPE_WEBHOOK_SECRET` | webhook signing secret (`whsec_...`) |

Card details are entered on Stripe's own page and never touch this site. Prices are always read from the database on the server; the browser only says which items and how many.

### 5. Upstash Redis (rate limiting)

Easiest route: Vercel → Storage (Marketplace) → Upstash → create a Redis database and connect it to project `pokecap`. Vercel adds the variables for you (`KV_REST_API_URL` and `KV_REST_API_TOKEN`, which the site understands). Or create one at console.upstash.com and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

### 6. PostHog (optional analytics)

Create a project at posthog.com and add `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`. Visitors are only tracked after they accept the analytics banner.

### 7. Open the shop

1. Replace the sample listings with real ones in `/admin/products` (the samples have made-up prices and stock).
2. Check `src/config/site.ts`: contact email, shipping rates, social links, returns window. Anything marked `TODO(owner)` is a placeholder.
3. Read the draft pages: shipping and returns, privacy, terms. They are drafts and should be reviewed before real customers rely on them.
4. Place a test order with a Stripe test card and confirm it appears in `/admin/orders`.
5. Swap in the live Stripe keys, then set `NEXT_PUBLIC_STORE_MODE` to `live` in Vercel and redeploy.

### Housekeeping

- **Duplicate Vercel projects.** `pokecaps`, `pokecapi` and `pokecapss` are linked to this same repository, so every push builds four times. Delete those three under each project's Settings → Advanced → Delete Project and keep `pokecap`.
- **Vercel plan.** Vercel's free Hobby plan is meant for personal, non-commercial use. A shop that takes payments should be on Pro; check Vercel's current terms before going live.
- **Domain.** Buy the domain (Cloudflare Registrar or GoDaddy), then add it in Vercel → project → Settings → Domains and follow the DNS instructions. Afterwards set `NEXT_PUBLIC_SITE_URL` to `https://your-domain` and update the webhook addresses in Clerk and Stripe.
- **Attack protection.** Vercel blocks large floods automatically. If the site is ever under attack, switch on Attack Challenge Mode in Vercel → project → Firewall. Form and checkout abuse is limited in code (step 5 makes that limit shared across all servers).

## How security works here

- **Row level security is on for every table.** The public can read active products and nothing else. Signed-in customers can read only their own orders, wishlist, profile and sell requests. Messages, newsletter sign-ups and payment records are readable by the server only.
- **The browser never talks to the database.** Pages, forms and checkout run on the server, which uses the least powerful database access that does the job.
- **Payments.** An order is only marked paid by Stripe's signed webhook. Stock is held while a shopper is on the payment page and released if they leave.
- **Every form** is validated on the server, rate limited, and carries a hidden trap field for bots.
- **The admin area** returns "not found" to anyone who is not on the admin list, and every admin action re-checks that list.
- **Security headers** (content security policy, HSTS, no framing) are set for every page in `next.config.ts`.
- Tests for the database rules are in `supabase/tests/`.

## Working on the code

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. With no `.env.local` the site runs in demo mode. Copy `.env.example` to `.env.local` to connect real services locally.

| Command | What it does |
|---|---|
| `npm run dev` | Local site with live reload |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser journeys and accessibility checks (Playwright + axe) |
| `npm run format` | Prettier |

To look at the admin screens locally without any accounts, run `ADMIN_DEMO_PREVIEW=1 npm run dev` and open `/admin`. That switch only works in local development with no sign-in or database keys set; it cannot be turned on in a deployed site.

### Where things live

```
src/app/                 pages and API routes
src/components/          interface pieces, grouped by area
src/lib/                 server and shared logic (auth, catalogue, cart, checkout, forms, security)
src/config/site.ts       business details: name, contact, shipping, navigation
src/data/                sample catalogue used in demo mode
supabase/migrations/     database schema, row level security policies, functions
supabase/tests/          database security tests
tests/                   unit tests and browser tests
docs/skills.md           the Claude Code skills and agents installed in this repo
CLAUDE.md                rules for AI assistants working on this code
```

### Design

The look comes from the logo: puffy letters, sky-to-butter background, thick pine outlines, bottle-cap buttons and holographic card foil. Colours, fonts and reusable classes are defined once in `src/app/globals.css`. Card pictures on listings without a photo are generated shapes, not official artwork.

PokeCap is not affiliated with, sponsored or endorsed by Nintendo, The Pokémon Company, Game Freak or Creatures. Pokémon and its trademarks belong to their owners.

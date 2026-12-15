@AGENTS.md

# PokeCap

Online shop for a Pokémon card business: singles, sealed product, graded slabs, supplies, and a "sell us your cards" intake. The owner is not a developer, so write code and copy that a careful newcomer can follow, and keep every business detail in `src/config/site.ts`.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript, React Compiler | Cache Components are ON. Read the bundled docs in `node_modules/next/dist/docs/` before using an API from memory. |
| Styling | Tailwind CSS v4 | Tokens and component classes live in `src/app/globals.css`. No `tailwind.config`. |
| Database | Supabase Postgres | Row level security on every table. Schema in `supabase/migrations/`. |
| Auth | Clerk (`@clerk/nextjs` 7, "Core 3") | Used as Supabase third-party auth. |
| Payments | Stripe Checkout (one-time payments) | Prices always come from the database, never from the browser. |
| Rate limiting | Upstash Redis | In-memory fallback when not configured. |
| Analytics | PostHog | Only after consent. |
| Errors | Sentry | No-op without a DSN. |
| Hosting | Vercel | |

## Commands

```bash
npm run dev          # local site
npm run build        # production build
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm run test         # unit and component tests (Vitest)
npm run test:e2e     # browser and accessibility tests (Playwright + axe)
```

## Demo mode (important)

The site must build and run with an EMPTY environment. Each integration has a flag in `src/lib/env.ts` (`features.*`, safe on the client) and `src/lib/env.server.ts` (`serverFeatures.*`). Check the flag before touching a service and degrade gracefully:

- No Supabase: the catalogue comes from `src/data/sample-products.ts`; forms say they are not connected yet.
- No Clerk: everyone is signed out; sign-in pages show a "not set up yet" notice. Never render a Clerk component or call a Clerk hook outside a branch gated on `features.clerk`.
- No Stripe, or `NEXT_PUBLIC_STORE_MODE` is not `live`: checkout stays closed with a clear notice.

## Security rules (non-negotiable)

1. **The browser never talks to Supabase.** All data access happens in Server Components, Server Actions and Route Handlers.
2. **Three database clients, three trust levels:**
   - `getPublicSupabase()` (`src/lib/supabase/public.ts`): anonymous; RLS exposes active products only.
   - `getUserSupabase(session)` (`src/lib/supabase/user.ts`): acts as the signed-in customer through their Clerk token. Use it for everything in the account area so RLS is what protects customer data.
   - `getAdminSupabase()` (`src/lib/supabase/admin.ts`): secret key, BYPASSES RLS. Only after validating input and authorising the caller. Pick columns explicitly; never return raw rows to the client.
3. **Auth goes through `src/lib/auth/session.ts`**: `getSession()`, `requireUser()`, `requireAdmin()` for pages; `getUserSession()` / `getAdminSession()` inside Server Actions and Route Handlers. Every Server Action is a public HTTP endpoint: re-check authorisation inside it, every time. `src/proxy.ts` does not protect routes.
4. **Validate all input with zod on the server**, with length limits. Client-side validation is a courtesy only.
5. **Rate limit everything a visitor can submit** with `rateLimit(bucket, identifier)` from `src/lib/security/rate-limit.ts`. Public forms also carry a honeypot field.
6. **Money**: the client sends product IDs and quantities only. The server reads prices and stock from the database (`create_pending_order`), and an order is only marked paid by the signature-verified Stripe webhook.
7. **Secrets** live in `src/lib/env.server.ts` (`server-only`). Nothing secret gets a `NEXT_PUBLIC_` name. Never log secrets or full request bodies.
8. **New tables**: enable RLS, write policies with `((select auth.jwt()) ->> 'sub')` (Clerk IDs are text; never `auth.uid()`), name the role with `to anon` / `to authenticated`, grant privileges explicitly, and index policy columns.
9. No `dangerouslySetInnerHTML` with user or database content (JSON-LD built from our own data is the one exception, and it must escape `<`).

## Next.js 16 rules that bite

- Cache Components: anything reading the request (`cookies()`, `headers()`, `searchParams`, `params` of a non-prerendered route, `getSession()`) must be inside `<Suspense>`. Cached data functions use `"use cache"` + `cacheLife()` + `cacheTag()`. No `export const dynamic/revalidate/runtime`.
- `new Date()`, `Date.now()` and `Math.random()` in a Server Component fail prerendering unless inside `"use cache"` or after `await connection()`.
- `params` and `searchParams` are Promises. Type them inline: `{ params: Promise<{ slug: string }> }`.
- After a write, refresh cached data with `updateTag(tag)` in a Server Action or `revalidateTag(tag, "max")` in a Route Handler. The catalogue tag is `CATALOG_TAG` in `src/lib/catalog/queries.ts`.
- Middleware is `src/proxy.ts`.
- Clerk 7: `<Show when="signed-in">` replaces `<SignedIn>`; `auth()` is async; webhooks use `verifyWebhook` from `@clerk/nextjs/webhooks`.

## Design system

The look comes from the logo: a puffy, friendly "sticker and bottle cap" world. Sky-to-butter background, thick pine outlines, hard offset shadows, pill buttons with a gloss streak, and holographic card foil as the one showpiece.

- Use the existing pieces first: `Button` / `ButtonLink` / `capClass` (`src/components/ui/button.tsx`), `Chip`, `Price`, `InputField` / `TextareaField` / `SelectField`, `PuffText`, `Logo`, `CardArt`, `HoloCard`, `ProductCard`, and the classes `.shell`, `.sticker`, `.cap`, `.chip`, `.display-xl|lg|md|sm`, `.lede`, `.prose-measure`, `.crimp-top`, `.sleeve`, `.link`.
- Colours are tokens (`bg-teal`, `text-ink`, `border-pine`, ...). No raw hex in components, no Tailwind default palette colours, no dark mode (`dark:` classes are not used).
- Fonts: `font-display` (DynaPuff) for headings and buttons, `font-sans` (Atkinson Hyperlegible Next) for everything else.
- Icons: `@phosphor-icons/react` (import from `@phosphor-icons/react/dist/ssr` in Server Components).
- Card imagery is generated by `CardArt`. Do not add official Pokémon artwork, logos or character images.
- Writing: plain, warm, specific. Sentence case. No all-caps eyebrow labels, no "→" inside buttons, no filler taglines, no invented statistics, testimonials or customer counts. If a fact about the business is unknown, put a `TODO(owner)` in `src/config/site.ts` rather than inventing it.
- Motion: one considered moment per view, driven by `motion/react` or CSS. Everything must be fine with `prefers-reduced-motion`.

## Accessibility (WCAG 2.2 AA is the floor)

- Semantic HTML first: one `<h1>` per page, headings in order, landmarks (`header`, `nav` with `aria-label`, `main`, `footer`), lists for lists, `<button>` for actions and `<a>`/`Link` for navigation.
- Everything works with the keyboard alone, with a visible focus ring (the global `:focus-visible` style; do not remove outlines).
- Forms: every input has a visible `<label>`, errors are text tied to the field with `aria-describedby`, and form results are announced (`role="status"` / `role="alert"`).
- Text contrast at least 4.5:1 (3:1 for large text and UI shapes). Never signal state with colour alone.
- Touch targets at least 44 by 44 CSS pixels. Layouts work from 320px wide to large desktop, and at 200% zoom.
- Images: meaningful `alt`, or `alt=""` / `aria-hidden` when decorative.
- Dialogs and drawers use Radix primitives (`radix-ui`), call `useScrollLock(open)`, and put `data-lenis-prevent` on their scrolling panel.

## Layout of the code

```
src/app/                 routes (pages, route handlers, metadata files)
src/components/ui/       generic building blocks
src/components/<area>/   feature components (home, shop, cart, account, admin, forms, layout, brand, cards)
src/lib/                 server and shared logic (auth, catalog, cart, checkout, forms, security, supabase, stripe)
src/config/site.ts       business details and navigation
src/data/                sample catalogue for demo mode
supabase/migrations/     database schema, RLS policies, functions
tests/                   Vitest unit tests and Playwright end-to-end tests
```

## Working agreements

- Keep changes small and readable; comment the "why", not the "what".
- Do not add a dependency without a clear need; prefer what is installed.
- Code copied from a third-party UI library keeps its licence header and is listed in `THIRD_PARTY_NOTICES.md`.
- Run `npm run typecheck`, `npm run lint` and the tests before calling work finished.

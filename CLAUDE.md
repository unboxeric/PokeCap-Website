@AGENTS.md

# PokeCap

Information website for an Ottawa-based Pokémon card business (domain `pokecap.ca`) that buys cards, vends at shows and meets people in the Ottawa area. It also sells cards in person, at its show table and at arranged meetups, but never through this website. Visitors read about the business, see the **vending schedule** (where PokeCap has a table next), and fill in one of two forms: **sell us your cards** or **contact**. The owner reads submissions and edits the schedule in a small admin area, and replies by email.

There is deliberately **no shop**: no card listings, no prices, no cart, no checkout, no payments, no "ask to buy" form, no customer accounts. Selling cards through the site is archived until the owner asks for it (see `docs/archive.md`); do not add any of it back before then. Only the owner (and staff they invite) ever sign in.

The owner is not a developer, so write code and copy that a careful newcomer can follow, and keep every business detail in `src/config/site.ts`.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript, React Compiler | Cache Components are ON. Read the bundled docs in `node_modules/next/dist/docs/` before using an API from memory. |
| Styling | Tailwind CSS v4 | Tokens and component classes live in `src/app/globals.css`. No `tailwind.config`. |
| Database | Supabase Postgres | Tables in use: `contact_messages`, `sell_submissions`, `vending_events` (`buy_requests` exists but is archived and unused). Row level security on, no policies: server only. Schema in `supabase/migrations/`. |
| Sign-in | Clerk (`@clerk/nextjs` 7, "Core 3") | Admin area only. Mounted only around `/sign-in` and `/admin`. |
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

- No Supabase secret key: every page works; a submitted form says it is not connected yet and offers the email address.
- No Clerk: `/sign-in` shows a "not switched on yet" notice and `/admin` is a 404. Never render a Clerk component or call a Clerk hook outside `ClerkBoundary` (`src/components/auth/clerk-boundary.tsx`) and a branch gated on `features.clerk`.
- `ADMIN_DEMO_PREVIEW=1` under `next dev` (with no Clerk and no database key) opens the admin area with sample data, for local design work only.

## Security rules (non-negotiable)

1. **The browser never talks to the database.** All data access happens in Server Components, Server Actions and Route Handlers.
2. **One database client:** `getAdminSupabase()` (`src/lib/supabase/admin.ts`) uses the secret key and BYPASSES row level security. Use it only after validating input (form intake) or authorising the caller (admin). Pick columns explicitly; never return raw rows to the client.
3. **Every table is server-only.** RLS is enabled with no policies and no grants to `anon` or `authenticated`. A new table must be the same: enable RLS, `revoke all ... from anon, authenticated`, grant to `service_role` only, add CHECK length limits, and extend `supabase/tests/rls_test.sql`.
4. **Admin auth goes through `src/lib/auth/session.ts`**: `requireAdmin()` for pages, `getAdminSession()` inside Server Actions and Route Handlers. Every Server Action is a public HTTP endpoint: re-check authorisation inside it, every time. `src/proxy.ts` does not protect routes.
5. **Validate all input with zod on the server**, with length limits that mirror the database CHECK constraints (`src/lib/forms/schemas.ts`). Client-side validation is a courtesy only.
6. **Rate limit everything a visitor can submit** with `rateLimit(bucket, identifier)` from `src/lib/security/rate-limit.ts`. Public forms also carry a honeypot field.
7. **Visitor submissions are untrusted text.** Render them as plain text only. A link a visitor supplied is shown only if it is `https:`, with `rel="noopener noreferrer nofollow"`. Never put a submission into `dangerouslySetInnerHTML`, an `href` without checking it, or an email header.
8. **Secrets** live in `src/lib/env.server.ts` (`server-only`). Nothing secret gets a `NEXT_PUBLIC_` name. Never log secrets, full request bodies, or what a visitor wrote in a form.
9. No `dangerouslySetInnerHTML` with user or database content (JSON-LD built from our own config is the one exception, and it must escape `<`).

## Next.js 16 rules that bite

- Cache Components: anything reading the request (`cookies()`, `headers()`, `searchParams`, `params` of a non-prerendered route, `getSession()`) must be inside `<Suspense>`. Cached data functions use `"use cache"` + `cacheLife()` + `cacheTag()`. No `export const dynamic/revalidate/runtime`.
- `new Date()`, `Date.now()` and `Math.random()` in a Server Component fail prerendering unless inside `"use cache"` or after `await connection()`.
- `params` and `searchParams` are Promises. Type them inline: `{ params: Promise<{ id: string }> }`.
- The public schedule is read through a cached function (`"use cache"` + `cacheTag`); after an admin write call `updateTag(tag)` in the Server Action so the page updates.
- Middleware is `src/proxy.ts`.
- Clerk 7: `<Show when="signed-in">` replaces `<SignedIn>`; `auth()` is async.

## Design system

The look comes from the logo: a puffy, friendly "sticker and bottle cap" world. Sky-to-butter background, thick pine outlines, hard offset shadows, pill buttons with a gloss streak, and holographic card foil as the one showpiece.

The palette is Pistachio (`#b9c255`), Frost (`#e6f1fa`) and Iced Denim (`#5798d7`), with deep denim (`#0b3a62`) for outlines, matching the recoloured logo. The token names are historical (from the first teal and caramel logo) and are kept on purpose: `teal` is now a denim blue, `caramel` is Pistachio, `cocoa` a dark olive, `pine` deep denim, `sky` Frost. See the comment at the top of `@theme` in `src/app/globals.css`. The logo files are built by `npm run brand:assets` from `assets/brand/logo-pistachio-denim/4-three-colour/`.

- Use the existing pieces first: `Button` / `ButtonLink` / `capClass` (`src/components/ui/button.tsx`), `Chip`, `InputField` / `TextareaField` / `SelectField`, `PuffText`, `Logo`, `CardArt`, `HoloCard`, `Glass`, and the classes `.shell`, `.sticker`, `.cap`, `.chip`, `.display-xl|lg|md|sm`, `.lede`, `.prose-measure`, `.crimp-top`, `.sleeve`, `.link`.
- Colours are tokens (`bg-teal`, `text-ink`, `border-pine`, ...). No raw hex in components, no Tailwind default palette colours, no dark mode (`dark:` classes are not used).
- Fonts: `font-display` (DynaPuff) for headings and buttons, `font-sans` (Atkinson Hyperlegible Next) for everything else.
- Icons: `@phosphor-icons/react` (import from `@phosphor-icons/react/dist/ssr` in Server Components).
- Sealed product and graded slabs are shown with real photos listed in `src/data/product-examples.ts`. Both are supplied by the owner (credit `{ kind: "owner" }`, no credit line): sealed product shots are square 800×800 WebP on white in `public/products/`, graded slab photos are in `public/cards/graded/`. A Wikimedia Commons photo (public domain, CC0, CC BY or CC BY-SA) may be added instead, credited (photographer, licence, link) next to the photo and on `/credits`. They are examples of what PokeCap buys, never stock, never priced.
- Card imagery comes in two kinds. Real card photos the owner chose live in `public/cards/` and are listed in `src/data/card-examples.ts`; they are shown as examples of cards PokeCap likes to buy. Drawn cards come from `CardArt` and `src/data/showcase-cards.ts`. Neither is ever presented as stock for sale or given a price. Card photos and the owner's sealed product photos (whose packaging shows the Pokémon logo and art) are the only official Pokémon material on the site: no other Pokémon logo, character art, sprites or screenshots, and the non-affiliation notice in the footer stays.
- Photos and videos live in `public/media/` and are listed, with their credit and licence, in `src/data/media.ts`. Only public-domain or CC0 files, or the owner's own. Show them through the media components in `src/components/motion/` (responsive sizes up to 4K, lazy loading, a poster for every video, a pause button on anything that moves for more than five seconds, a still image under reduced motion or data saver).
- Writing: plain, warm, specific. Sentence case. No all-caps eyebrow labels, no "→" inside buttons, no filler taglines, no invented statistics, testimonials or customer counts. If a fact about the business is unknown, put a `TODO(owner)` in `src/config/site.ts` rather than inventing it. Never promise prices, payout percentages or turnaround times that are not in the config.
- Liquid Glass (`Glass` in `src/components/ui/glass.tsx`, classes `.glass`, `.glass-clear`, `.glass-refract`) is now a main surface style across the site (the owner asked for it everywhere): header, navigation, panels, cards, forms framing, footer, badges. Keep it fast: blur no stronger than the existing tokens, no glass on full-screen or very large scrolling areas, never stack glass on glass, and prefer one glass layer per section. Only `text-ink` text on it, with something colourful behind it, and never fade a glass element in with opacity or give it a filter.
- Pieces adapted from UI libraries (Kokonut UI, Motion Primitives, React Bits, Bklit) live in `src/components/motion/` and `src/components/ui/`, keep their licence header, and are listed in `THIRD_PARTY_NOTICES.md`. Reuse one of those before adapting another.
- Motion: the owner wants a lively site (scroll-driven sections, video and photo bands, a calm and realistic warm sunrise light behind the page; the animated canvas background was removed at the owner's request because it did not run smoothly). Keep it purposeful: one orchestrated moment per view (on the home page, the hero cards dealing in), scroll effects that follow the reader rather than hijack scrolling, and nothing that delays the first paint. Drive it with `motion/react`, CSS or a canvas. Everything must be fine with `prefers-reduced-motion`, and text must stay readable over any photo or video (a scrim, 4.5:1).

## Accessibility (WCAG 2.2 AA is the floor)

- Semantic HTML first: one `<h1>` per page, headings in order, landmarks (`header`, `nav` with `aria-label`, `main`, `footer`), lists for lists, `<button>` for actions and `<a>`/`Link` for navigation.
- Everything works with the keyboard alone, with a visible focus ring (the global `:focus-visible` style; do not remove outlines).
- Forms: every input has a visible `<label>`, errors are text tied to the field with `aria-describedby`, and form results are announced (`role="status"` / `role="alert"`).
- Text contrast at least 4.5:1 (3:1 for large text and UI shapes). Never signal state with colour alone.
- Touch targets at least 44 by 44 CSS pixels. Layouts work from 320px wide to large desktop, and at 200% zoom.
- Images: meaningful `alt`, or `alt=""` / `aria-hidden` when decorative.
- Dialogs and drawers use Radix primitives (`radix-ui`), call `useScrollLock(open)`, and put `data-lenis-prevent` on their scrolling panel.
- Scrolling is the browser's own by default (`smoothScroll: false` in the config); Lenis is an optional extra. Scroll-linked effects use `motion/react` `useScroll`, never a scroll event listener that does work on every frame.

## Layout of the code

```
src/app/                 routes: / , /sell, /buy (buying from us in person; no online sales), /schedule, /contact, /about, /faq, /condition-guide, /guides, /credits, /privacy, /terms, /sign-in, /admin
src/components/ui/       generic building blocks
src/components/<area>/   feature components (home, forms, schedule, content, admin, auth, layout, brand, cards, consent)
src/components/motion/   animated pieces adapted from UI libraries
src/content/             the words of the information pages, as data
src/lib/                 server and shared logic (auth, forms, schedule, admin, security, supabase, analytics, cards)
src/config/site.ts       business details and navigation
src/data/                card examples (real photos), drawn showcase cards, the media list
public/cards, public/media   card photos; nature and card photos and videos
supabase/migrations/     database schema
supabase/tests/          database lock-down test
tests/                   Vitest unit tests and Playwright end-to-end tests
```

## Skills and agents in this repo

Third-party skills and agents are vendored under `.claude/` (reviewed and edited; no hooks, no scripts). This file wins wherever one of them disagrees with it. Full guide, including what was left out and why: `docs/skills.md`. Sources and edits: `.claude/THIRD_PARTY.md`.

- **Design and UI** (`frontend-design`, `web-design-guidelines`, `frontend-a11y`, `composition-patterns`): when building or reviewing a page or component.
- **React and performance** (`react-best-practices`, `react-view-transitions`): heuristics only; the bundled Next.js docs stay authoritative.
- **Motion and scroll** (`motion-foundations`, `motion-patterns`, `lenis`): when adding animation or touching smooth scrolling.
- **Working method** (`verification-before-completion`, `systematic-debugging`, `test-driven-development`): before saying work is done, when chasing a bug, when adding logic.
- **Tests** (`react-testing`, `e2e-testing`): when writing Vitest or Playwright tests.
- **Security and database** (`security-checklist`, `postgres-patterns`, `database-migrations`): while writing auth, forms, queries or migrations. To review a finished diff use the built-in `/security-review`.
- **Browser** (`chrome-devtools`, `a11y-debugging`, `debug-optimize-lcp`): need the chrome-devtools server in `.mcp.json`. Localhost and preview sites only, test accounts only, never the owner's own browser.

Agents (all read-only; they report, they do not edit):

- `appsec-engineer`: threat model before a sensitive feature; review of Server Actions and Route Handlers after.
- `database-reviewer`: new or changed migrations, RLS policies and queries.
- `react-reviewer`: a second look at `.tsx` changes before calling them finished.
- `accessibility-auditor`: WCAG 2.2 AA audit from source, with a manual test plan.
- `brand-guardian`: does new UI or copy look and sound like PokeCap.
- `seo-specialist`, `tiktok-strategist`, `instagram-curator`: search and social planning; these three can also search the web.

No plugin is enabled. superpowers, ECC and claude-mem are listed switched off in `.claude/settings.json`; read `docs/skills.md` before enabling one.

## Working agreements

- Keep changes small and readable; comment the "why", not the "what".
- Do not add a dependency without a clear need; prefer what is installed.
- Code copied from a third-party UI library keeps its licence header and is listed in `THIRD_PARTY_NOTICES.md`.
- Run `npm run typecheck`, `npm run lint` and the tests before calling work finished.

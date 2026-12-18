# PokeCap

This is the website for PokeCap, a business in Ottawa that buys Pokémon cards, has a table at card shows and meets people in the Ottawa area. The address is https://pokecap.ca.

The site is for information. Visitors can:

- read about PokeCap and the guides,
- see the vending schedule (where PokeCap has a table next),
- fill in one of two forms: **sell us your cards** (`/sell`) or **contact** (`/contact`).

You read what people send in a small admin area at `/admin`, edit the schedule there, and reply by email.

There is no shop on the site: no card listings, no prices, no cart, no checkout, no payments and no customer accounts. Only you (and anyone you invite) ever sign in. The old shop is kept safely in the project's history; see [docs/archive.md](docs/archive.md).

## What is live

| Piece | Where | Notes |
|---|---|---|
| The website | Vercel, project `pokecap` | Live at https://pokecap.ca. |
| The domain's DNS | Cloudflare | Two records point the domain at Vercel: `A` for `@` to `216.198.79.1`, and `CNAME` for `www` to Vercel. Both must stay **DNS only** (grey cloud, not orange). |
| Database | Supabase, project `pokecap` | Saves form messages and the schedule. Connected (step 1 below is done). |
| Sign-in for the admin area | Clerk | Connected, but with development keys (step 2 below). |
| Error reports | Sentry | Switched on in Vercel. |

### How changes reach the site

1. Changes are made on a separate branch and offered as a pull request on GitHub.
2. When you merge the pull request into `main`, Vercel builds and publishes `main` by itself. This takes a few minutes.
3. A commit whose message contains `[wip]` (work in progress) is skipped on purpose, so half-finished work never goes live. That rule is in `vercel.json`.

If something goes wrong after a change, Vercel keeps every earlier version: Vercel → project `pokecap` → Deployments → pick the last good one → "Promote to Production" (or "Instant Rollback").

### Connecting pokecap.ca

This is already done. For the record, and in case it ever needs redoing:

1. Vercel → project `pokecap` → Settings → Domains: `pokecap.ca` and `www.pokecap.ca` are added there.
2. Cloudflare → pokecap.ca → DNS: an `A` record for `@` with the value `216.198.79.1`, and a `CNAME` record for `www` pointing to Vercel (Vercel shows the exact value on its Domains page).
3. Both records are set to **DNS only**. With Cloudflare's proxy (orange cloud) switched on, Vercel cannot renew the site's security certificate.

### Tidying up (you can do these whenever you like)

1. **Delete the Cloudflare Workers "pokecap-website" and "pokecap-websit"** (the second really is spelled that way). They are not needed: the site runs on Vercel, and Cloudflare only holds the domain's DNS records (keep those). Both Workers are still connected to this code, so Cloudflare tries to build them on every change. That is why each pull request on GitHub shows two red "Workers Builds" checks. They do not affect the site, and they stop once both Workers are deleted. The files they would have deployed (`wrangler.jsonc` and the `cloudflare/` folder) have been removed. For each one: Cloudflare → Workers & Pages → the Worker → Settings → Delete.
2. **Delete three duplicate Vercel projects:** `pokecaps`, `pokecapi` and `pokecapss`. They are copies linked to the same code, so every change is built four times. For each one: Vercel → the project → Settings → Advanced → Delete Project. Keep `pokecap`.
3. **Move to Vercel Pro.** Vercel's free Hobby plan is for personal, non-commercial use only. A business site should be on the Pro plan. Check Vercel's current terms and price, then upgrade under Vercel → Settings → Billing.

## Setup still to do

Every key goes into Vercel: **project `pokecap` → Settings → Environment Variables**. Add each one for Production and Preview. The names below are exactly as they appear in `.env.example`.

Never paste a secret key into a chat (including a chat with an AI assistant), an email or the code. After adding or changing keys, redeploy: Deployments → the latest one → Redeploy.

### 1. Supabase secret key (done)

This is done: the key is in Vercel, so the forms save what people send and the schedule editor saves your dates. For the record, and in case the key ever needs replacing:

1. Open the Supabase dashboard → project `pokecap` → Settings → API keys.
2. Create (or copy) a **secret key**. It starts with `sb_secret_`.
3. In Vercel, add it as `SUPABASE_SECRET_KEY`.
4. Redeploy.

Without this key, the forms tell visitors they are not connected yet and offer your email address instead, and the schedule editor cannot save. The key can read and change everything in the database, so it only ever lives in Vercel. `NEXT_PUBLIC_SUPABASE_URL` is not secret and is already set.

### 2. Clerk (sign-in for the admin area)

Clerk is connected, but with **development** keys (they start with `pk_test_` and `sk_test_`). These work, but they are meant for testing.

1. **Stop strangers signing up.** Clerk dashboard → your application → Configure → Restrictions: switch on the restricted (invite-only or allowlist) mode, so only you and the people you invite can create an account. Nobody else could reach the admin area anyway, but there is no reason to let them make accounts.
2. **Rotate the secret key.** The current `CLERK_SECRET_KEY` was pasted into a chat, so treat it as known to others. Clerk dashboard → API keys → create a new secret key, put it into Vercel as `CLERK_SECRET_KEY`, redeploy, then delete the old key in Clerk.
3. **Later: make a production instance for pokecap.ca.** Clerk dashboard → switch the application to Production and follow its steps for the domain `pokecap.ca` (it asks for a few DNS records in Cloudflare; set them to DNS only). Then replace `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_...`) and `CLERK_SECRET_KEY` (`sk_live_...`) in Vercel and redeploy. Your admin account has to be created again in the production instance.

**Who may open `/admin`.** `ADMIN_EMAILS` is already set to your email address. Someone counts as an admin if any one of these is true:

- their primary email is listed in `ADMIN_EMAILS` **and** Clerk has verified it,
- their Clerk user ID (`user_...`) is listed in `ADMIN_USER_IDS`,
- they have the role `admin` in their Clerk public metadata.

To add a helper, put their email address in `ADMIN_EMAILS` too, separated by a comma, and redeploy.

**Recommended: add your own user ID as well.** To check an email, the site has to ask Clerk's servers, and Clerk answers only so many of those questions a minute (fewer on development keys). The site remembers each answer for five minutes so it rarely has to ask, but while Clerk is not answering, someone who gets in by email alone sees "page not found" at `/admin`. A user ID in `ADMIN_USER_IDS` is checked first, without asking Clerk anything. To add yours: Clerk dashboard → Users → your account → copy the user ID (it starts with `user_`). In Vercel, add it as `ADMIN_USER_IDS` for Production and Preview, then redeploy. Keep your email in `ADMIN_EMAILS` too.

### 3. Optional services

None of these is needed for the site to work.

- **Upstash Redis (spam limits for the forms).** Without it a simpler built-in limit is used. Easiest route: Vercel → Storage → Upstash → create a Redis database and connect it to project `pokecap`; Vercel adds the keys for you. Or create one at console.upstash.com and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- **PostHog (visitor statistics).** Create a project at posthog.com and add `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` (and `NEXT_PUBLIC_POSTHOG_HOST` if your project is not in the US region). Visitors are only counted after they accept the banner.
- **Sentry auth token.** Error reports already work. Adding `SENTRY_AUTH_TOKEN` (with `SENTRY_ORG` and `SENTRY_PROJECT`) lets error reports point at the exact line of code. Create the token in Sentry → Settings → Auth Tokens.

The admin area has a **Setup** page (`/admin/setup`) that shows which of these are connected.

## Adding a vending date

1. Go to https://pokecap.ca/admin and sign in.
2. Open **Vending schedule**, then press **Add a date**.
3. Fill in the form:
   - **Name of the show or market** (needed), up to 120 characters.
   - **Date (first day)** (needed).
   - **Last day**, only for events longer than one day. Leave it empty for a one-day event.
   - **Hours**, for example "10 am to 4 pm".
   - **Venue** and **Town or city**.
   - **Details**, up to 1,000 characters. Line breaks are kept.
   - **Link to the event's own page**. It must be an `https://` address; if you leave out `https://` it is added for you.
4. Under **On the website**, tick **Show on the website** to publish it now, or leave it unticked to keep it as a draft only you can see.
5. Press **Add to the schedule**.

Published dates appear on the public schedule straight away. After the last day has passed (by Ottawa time), a date drops off the public page by itself and moves to **Past dates** in the admin area.

To change a date, press **Edit** next to it. **Move to drafts** hides a published date; **Publish** shows a draft. To remove one for good, open it with **Edit** and use **Delete this entry** at the bottom.

The schedule editor saves with the Supabase secret key, which is already set up (setup step 1, done).

## Your own photos and videos

**Scenery photos and video clips** live in `public/media/`, and the list the site reads is `src/data/media.ts`. It holds public-domain and CC0 nature photos from Wikimedia Commons and one short clip, and `pagePhotos` in that file gives each page its own photo (all but the guides list, which shows a drawn infographic instead). Every credit is shown on the photo credits page, `/credits`.

To add your own, follow `scripts/media/README.md`: it walks through every step in plain words (`node scripts/media/build.mjs photo <id>` makes the web version and prints the entry to paste into `src/data/media.ts`; `node scripts/media/build.mjs check` checks everything agrees). Then run `node scripts/media/manifest.mjs` so the admin area's Media page knows about the new file (the build also does this).

Two rules: every photo needs a one-sentence description (`alt`) for people who cannot see it, and only public-domain, CC0 or your own files may be used.

**Card photos** live in `public/cards/` and are listed in `src/data/card-examples.ts`. They are shown on the home page as examples of cards PokeCap likes to buy, never as stock for sale and never with a price. The ones there now are scans of real cards; please replace them with your own photos of cards you have handled when you can. To add one:

1. Put the image in `public/cards/` (about 734 by 1024 pixels, WebP or JPEG).
2. Copy one entry in `src/data/card-examples.ts` and change the name, set, number, year, file path, size and the short label.

Give every new photo a file name of its own; do not save a different picture over one that is already on the site. Visitors' browsers keep each picture for up to a week, so a picture replaced under the same name can stay old for them. The same goes for the photos in `public/products/` and `public/media/`.

## Business details still to fill in

Everything about the business is in `src/config/site.ts`. These values are marked `TODO(owner)` and are waiting for you. Until they are filled in, the site leaves the detail out or says it is not confirmed; it never guesses. The admin **Setup** page shows the same list.

| Setting | What it needs |
|---|---|
| `legalName` | The registered business name, if there is one. |
| `timeZone` | Confirm your time zone (set to `America/Toronto`, which is Ottawa time). |
| `contact.responseTime` | How quickly you usually reply, for example "within two business days". |
| `social.tiktok`, `social.youtube`, `social.whatnot` | Links to your other profiles (leave empty to hide one). Instagram is done. |

Already settled, so not on the list: how you pay (cash, e-Transfer or trade), offer timing and postage (agreed by email), no minimum collection, no postal address on the site, Ontario law, keeping submissions for up to two years, and the legal pages no longer marked as a draft.

`src/data/card-examples.ts` also carries a `TODO(owner)`: swap the card scans for your own photos.

## Being found in search

The code side is done: every page has a title, a description and an address search engines can trust, there is a sitemap, and the guides answer questions people really search for. The rest only you can do:

1. **Google Search Console.** Add a "Domain" property for `pokecap.ca`, verify it with the TXT record Google gives you (add it in Cloudflare → DNS), then submit `https://pokecap.ca/sitemap.xml` under Sitemaps.
2. **Bing Webmaster Tools.** Sign in and choose "Import from Google Search Console".
3. **Google Business Profile.** Create one as a **service-area business**: choose the option that you do not have a location customers visit, so your address stays hidden. Add Ottawa as the service area (and nearby places only if you really meet people there). Use the name exactly "PokeCap", with no added words; extra keywords in the name can get a profile suspended. Add the website and your email. Expect Google to ask for a short verification video.
4. **Reviews.** After real deals, ask people for a Google review. Never offer anything in return and never write one yourself.
5. **Social profiles.** Use the same name, "Ottawa, Ontario", the same email and the pokecap.ca link everywhere. Then add the profile links to `src/config/site.ts`.
6. **Show organisers.** Each time you book a table, ask to be on the show's vendor list with a link to pokecap.ca. This is the best honest way to get other sites linking to yours.
7. **Local groups.** Ottawa-area buy, sell and trade groups are a normal place to say you buy collections and to share your next show date, following each group's rules.

An honest word on what to expect: a small local site will not rank for the single word "pokemon"; that belongs to the official site and very large stores. Searches like "sell Pokémon cards Ottawa" are realistic. Results for "near me" come from the Google Business Profile, not from the website, which is why step 3 matters most. All of this usually takes months, and none of it needs a paid tool.

## Scrolling

Scrolling uses the browser's own behaviour, which is the fastest and smoothest. If you would like the softer, "floaty" wheel scrolling instead, set `smoothScroll` to `true` in `src/config/site.ts`.

## How security works here

- **The browser never talks to the database.** Everything goes through the server.
- **Every table is locked.** Row level security is on with no rules that let the public in, so only the server, using the secret key, can read or write. The tests for this are in `supabase/tests/`.
- **Every form** is checked on the server with length limits, limited against spam, and carries a hidden trap field for bots.
- **What visitors write is shown as plain text** in the admin area, never as code, and a link they send is only shown if it is a safe `https://` address.
- **The admin area** returns "not found" to anyone who is not an admin, and every admin action checks again.
- **Secret keys** live only in Vercel and only on the server. Nothing secret is ever given a `NEXT_PUBLIC_` name, and form contents are never written to logs.
- **Security headers** (content security policy, HSTS, no framing) are set for every page in `next.config.ts`.

## For developers

The site builds and runs with no keys at all ("demo mode"): every page works, and the forms say they are not connected yet.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Copy `.env.example` to `.env.local` to connect real services locally.

| Command | What it does |
|---|---|
| `npm run dev` | Local site with live reload |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser and accessibility tests (Playwright and axe) |
| `npm run format` | Prettier |

To look at the admin screens locally with sample data and no accounts, run `ADMIN_DEMO_PREVIEW=1 npm run dev` and open `/admin`. It only works under `next dev` with no sign-in or database keys set; it cannot be switched on in a deployed site.

### Where things live

```
src/app/                 pages: /, /sell, /buy, /schedule, /guides, /contact, /about, /faq, /condition-guide, /privacy, /terms, /sign-in, /admin
src/components/          interface pieces, grouped by area
src/content/             the words of the information pages and guides
src/lib/                 server and shared logic (auth, forms, schedule, admin, security)
src/config/site.ts       business details and navigation
src/data/                card photos list, drawn showcase cards, the media list
public/cards, public/media   card photos; scenery photos and videos
supabase/migrations/     database schema
supabase/tests/          database lock-down test
tests/                   unit tests and browser tests
docs/                    the archive note and the guide to Claude Code skills and agents
CLAUDE.md                rules for AI assistants working on this code
THIRD_PARTY_NOTICES.md   credits and licences for adapted code and card images
```

PokeCap is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related names are trademarks of their respective owners.

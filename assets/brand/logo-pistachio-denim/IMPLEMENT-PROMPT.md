Re-theme the PokeCap website (repo `unboxeric/pokecap-website`) to a new Pistachio, Frost and Iced Denim colour scheme, and swap in the matching recoloured logo. Keep the same design and layout; only colours and the logo files change.

## Where things are

- The website code (Next.js 16, Tailwind v4) is on branch `claude/elegant-sagan-1cn4i5` (pull request #1, not merged into `main`). Start from that branch and read its `CLAUDE.md` first; its rules (no shop, accessibility floor, tokens only, run checks before finishing) all apply.
- The new logo files are on branch `claude/intelligent-planck-2zk1xk`, in `assets/brand/logo-pistachio-denim/4-three-colour/`:
  - `pokecap-wordmark.png` and `pokecap-wordmark.webp`: 889 × 276 px, the same size and shape as the current `public/brand/pokecap-wordmark.*`, so they replace them directly.
  - `icon-512.png`: the round app icon (P on a Frost disc with a deep denim ring).
  - `assets/brand/logo-pistachio-denim/README.md` explains the palette. The recolour script is in `scripts/logo-recolour/` on that branch, if any other logo size is needed.
  - Get them with `git fetch origin claude/intelligent-planck-2zk1xk` and `git checkout origin/claude/intelligent-planck-2zk1xk -- <path>`.

## The chosen logo

The owner's existing bubble-letter artwork, unchanged in shape, recoloured: letter fills repeat Frost, Pistachio, Iced Denim (P Frost, O Pistachio, K Denim, E Frost, C Pistachio, A Denim, P Frost), with one deep denim outline. Holes inside the letters are Frost.

| Name | Hex |
|---|---|
| Pistachio | `#B9C255` |
| Frost | `#E6F1FA` |
| Iced Denim | `#5798D7` |
| Deep denim (outline, added because the palette has no dark colour) | `#0B3A62` |

## 1. Swap the logo

1. Copy the two wordmark files over `public/brand/pokecap-wordmark.png` and `.webp`. The `Logo` component (`src/components/brand/logo.tsx`) reads the size from the file and builds its shine and reflection from the image's transparency, so it needs no code change.
2. Replace every app icon with the new one: `public/brand/icon-512.png`, `public/brand/icon-192.png`, `src/app/icon.png` (96 px), `src/app/favicon.ico` (16, 32 and 48 px PNGs inside), `src/app/apple-icon.png` (180 px, square, no transparency: fill the corners with Frost) and `public/brand/icon-maskable-512.png` (square, full-bleed Frost background, keep the P disc inside the central 80% safe zone). Use `sharp`, which the project already has.
3. `scripts/build-brand-assets.mjs` rebuilds the wordmark and icons from the OLD artwork (`assets/brand/logo-source.jpg`), so running it would put the old colours back. Update it so it builds from the new files (or make it clearly refuse to overwrite them), and change its hard-coded colours (badge gradient, `#123b3b` ring, outline RGB, social card gradient) to the new palette.

## 2. Re-colour the site through its tokens

All colours are tokens in `src/app/globals.css` (`@theme`). Keep the token NAMES (so `bg-teal`, `border-pine` and every component keep working) and change their VALUES. Add a short comment at the top of the block saying the names are historical and the palette is now Pistachio, Frost and Iced Denim. Starting values, already checked for contrast:

| Token | Old | New | Role |
|---|---|---|---|
| `--color-sky` | `#d4eefb` | `#e6f1fa` | page backdrop, start (Frost) |
| `--color-mist` | `#e6f7f1` | `#e1f4e9` | backdrop, middle |
| `--color-butter` | `#fff3bf` | `#eff3cc` | backdrop, end (pale pistachio) |
| `--color-aqua` | `#a6f4fb` | `#c5def8` | light blue fill |
| `--color-bluebell` | `#82d7fe` | `#93bfec` | mid blue fill |
| `--color-lagoon` | `#25b6d3` | `#5798d7` | Iced Denim |
| `--color-teal` | `#019796` | `#3b78b2` | main accent / buttons (white text 4.65:1) |
| `--color-teal-deep` | `#017574` | `#275e90` | darker accent (white text 6.8:1) |
| `--color-caramel` | `#cdab72` | `#b9c255` | Pistachio (ink text 7.8:1) |
| `--color-caramel-deep` | `#8a6a36` | `#636925` | dark pistachio |
| `--color-pine` | `#1f5c5c` | `#0b3a62` | outlines and hard shadows (deep denim) |
| `--color-ink` | `#123b3b` | `#042847` | main text (13:1 on Frost) |
| `--color-ink-soft` | `#2f5150` | `#2d4a67` | secondary text (8:1 on the backdrop) |
| `--color-cocoa` | `#7a4f3d` | `#4d5117` | outline for pistachio caps and stickers |
| `--color-paper` | `#fffdf4` | `#f8fcff` | surfaces |
| `--color-cream` | `#fff8dc` | `#f7f9e2` | warm surface |
| `--color-foam` | `#f1fbfd` | `#f1f8ff` | cool surface |

Leave the feedback colours (`berry`, `berry-soft`, `leaf`, `leaf-soft`) as they are unless they clash; if `leaf` looks too close to Pistachio, nudge it, and keep it readable.

Then hunt down colours that are not tokens and move them to the new palette:

- Raw hex inside `globals.css` itself (for example `--cap-ink`, `--cap-edge`, any gradients, the warm "sunlight" background layer).
- `src/components/cards/card-art.tsx` (about 10 hex values), `src/lib/seo/share-image.tsx` (about 8, the social share images), `src/app/manifest.ts` and `src/app/layout.tsx` (`themeColor`), and anything else `git grep -nE '#[0-9a-fA-F]{6}' src` finds.
- `PuffText` (`src/components/brand/puff-text.tsx`): its `LETTERS` list mirrors the logo's letter colours. Change it to the new logo's order: Frost, Pistachio, Denim repeating, all with the deep denim (`pine`) outline. Frost letters only show because of their outline, so check those headings stay readable on the Frost backdrop; if not, use `paper` or `aqua` for the light step.
- `BottleCap` tones and `.cap-*` button variants: check each still has text that passes 4.5:1.

## 3. Check it

- Run `npm run typecheck`, `npm run lint`, `npm run test`, and the Playwright + axe tests (`npm run test:e2e -- --trace off`). Fix any contrast failures axe reports by adjusting the token, not by hiding the test.
- Take before and after screenshots of the home page, `/sell`, `/schedule` and the header and footer at desktop and phone widths, and look at them: the logo, puffy headings, buttons, glass panels, stickers and the footer should all read as one Pistachio, Frost and Denim family with no leftover teal, aqua or caramel.
- Commit on a new branch made from `claude/elegant-sagan-1cn4i5`, push it, and report what changed and anything you could not match. Don't merge anything.

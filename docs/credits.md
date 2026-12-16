# Credits: where they live, and what to update

Everything on the site that someone else made is credited in two places: for visitors on the photo credits page, `/credits`, and for developers in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). This page says which file feeds which, so a new photo or a new adapted component is never left uncredited.

| What | Listed in | Shown to visitors on `/credits` |
|---|---|---|
| Nature photos and clips (`public/media/`) | `src/data/media.ts`, with the original's details in `scripts/media/sources.json` | Yes, built from `media.ts` automatically |
| Sealed product and graded card photos (`public/products/`) | `src/data/product-examples.ts` | Yes, built automatically, and also in a credit line next to each photo |
| Card photos (`public/cards/`) | `src/data/card-examples.ts` | Yes, as one note: shown as examples of cards PokeCap buys, never for sale |
| Fonts and icons | `src/app/credits/page.tsx` (by hand), `src/lib/seo/fonts/README.md` | Yes |
| Code adapted from UI libraries (Kokonut UI, Motion Primitives, React Bits, Bklit UI) | A licence note at the top of each file, and `THIRD_PARTY_NOTICES.md` | No: a code licence asks for the notice to travel with the code, not for a credit on the page |
| Claude Code skills and agents (`.claude/`) | `.claude/THIRD_PARTY.md` | No: they are tools for working on the site, not part of it |

## Adding something

- **A nature photo or clip:** follow `scripts/media/README.md`, then run `node scripts/media/build.mjs check`. The credit appears on `/credits` by itself.
- **A product photo:** only from Wikimedia Commons under public domain, CC0, CC BY or CC BY-SA. Put the WebP in `public/products/` and add an entry with its full credit to `src/data/product-examples.ts` (set `cropped: true` if you cut it out of a larger photo).
- **Adapted component code:** keep the original's licence note at the top of the file, saying what was changed, put the file in `src/components/motion/` or `src/components/ui/`, and add a row to the library's table in `THIRD_PARTY_NOTICES.md` (a new library also needs its licence text at the bottom). If only the idea was borrowed, still list it there, marked "idea only".
- **A new font or icon set:** add it to the fonts section of `src/app/credits/page.tsx` and to `THIRD_PARTY_NOTICES.md`.

## Adapted code in the site today

Every file with a licence note, checked against `THIRD_PARTY_NOTICES.md`:

| File | From |
|---|---|
| `src/components/motion/card-flip.tsx` | Kokonut UI, "Flick Card" |
| `src/components/motion/background-scene.ts`, `src/components/motion/interactive-background.tsx` | Kokonut UI, caustics background |
| `src/components/ui/hold-button.tsx` | Kokonut UI, hold button |
| `src/components/ui/glass.tsx`, the `.glass` rules in `src/app/globals.css` | Kokonut UI, glass rim |
| `src/components/motion/magnetic.tsx`, `in-view.tsx`, `scroll-progress.tsx`, `infinite-slider.tsx`, `text-effect.tsx` | Motion Primitives |
| `src/components/motion/spotlight-card.tsx` | React Bits, Spotlight Card |
| `src/components/home/card-fan.module.css` | React Bits, BounceCards (idea only) |
| `src/components/admin/weekly-chart.tsx` | Bklit UI, Profit/Loss Line (technique only) |

The other files in `src/components/motion/` and `src/components/ui/` (for example the lightbox, photo gallery and parallax) carry no licence note: as far as the code and its history show, they were written for PokeCap. If you adapt one from a library later, add its note and its row as above.

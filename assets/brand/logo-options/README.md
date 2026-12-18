# PokeCap logo options

Six refinements of the current PokeCap logo, to choose from. They keep its look (puffy bubble letters, the site's own colours, cocoa and pine outlines, gloss streaks, the bottle cap) but are drawn cleanly as vectors, so they stay sharp at any size.

Each one is a transparent wordmark of about the same shape as today's, so it drops into the existing `Logo` component (`src/components/brand/logo.tsx` on the site branch) with no layout changes. Its gloss, shine sweep and reflection are cut from the image's own transparency, so they follow the new letters automatically.

![All six options](previews/all-options.png)

| Option | What it is | Shape (w : h) | Header width for today's height |
|---|---|---|---|
| Today's logo | for reference | 3.22 | 124 (unchanged) |
| `1-classic` | Today's logo redrawn: same bubble letters, colour order, cocoa-to-pine outlines and upward tilt | 3.36 | 129 |
| `2-headings` | Drawn in DynaPuff, the site's heading font, so the logo matches the page titles | 3.62 | 139 |
| `3-sticker` | On a die-cut paper sticker with a pine edge and hard shadow, like the `.sticker` panels | 3.18 | 122 |
| `4-jelly` | Light-to-deep shaded letters, ink outline, glassy highlights | 3.93 | 151 |
| `5-two-tone` | Poke in bluebell, Cap in caramel; the easiest to read small | 3.81 | 147 |
| `6-cap-lockup` | The bottle cap app icon in front of the name | 4.31 | 166 |

The header uses `<Logo width={124} />`. Leaving it alone works for every option; the wider ones are then a few pixels shorter. To keep today's height, use the width in the last column.

## What is in each folder

- `pokecap-wordmark.svg`: the vector original (letters are shapes, no font needed)
- `pokecap-wordmark.png`, `pokecap-wordmark.webp`: 1000 px wide, transparent
- `icon.svg`, `icon-512.png`: the matching bottle-cap app icon

`previews/` has the live site's header with each option swapped in.

## Swapping one in (on the site branch)

1. Copy the chosen `pokecap-wordmark.png` and `pokecap-wordmark.webp` over `public/brand/`.
2. Make the app icons and favicon from the chosen `icon.svg` (`scripts/build-brand-assets.mjs` currently cuts them from the old artwork and would need pointing at the new icon).
3. Optional: change the header's `Logo` width as in the table.

## Rebuilding or tweaking

`scripts/logo-options/build-logos.mjs` draws all six from the brand colour tokens. It needs `opentype.js`, `sharp`, `clipper-lib`, `@fontsource/bagel-fat-one`, `@fontsource/dynapuff` and `@fontsource/fredoka` installed in the folder you run it from (`node build-logos.mjs out`). The fonts are under the SIL Open Font License, which allows using them in a logo.

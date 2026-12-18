# PokeCap logo: recolour options

These are the owner's real PokeCap artwork with only the colours changed. Every letter, outline, gloss streak and edge is exactly where it was. Each wordmark is 889 × 276 px like today's `public/brand/pokecap-wordmark.png`, so it replaces that file with nothing else to change.

![Today's logo and the five recolours](previews/all-recolours.png)

## Why today's colours feel busy

Measured on the current wordmark (OKLCH, a colour scale where equal numbers look equally light):

- Lightness zig-zags letter to letter: 0.92, 0.83, 0.75, 0.72, 0.75, 0.91, 0.61. No letter leads, so the eye bounces.
- The blues move back and forth between sky blue (hue 231) and green-teal (hue 193).
- The two caramels (K, C) and the two pale aquas (P, A) are slightly different colours.
- The outline changes from brown to dark teal in the middle of the word.

## What the research suggests

- Neighbouring hues (an analogous palette, like aqua to teal) are the most reliable way to make several colours read as one family ([Linearity](https://www.linearity.io/blog/analogous-colors/), [ManyPixels](https://www.manypixels.co/blog/brand-design/logo-color-palettes)).
- Give colours roles, roughly 60-30-10: a lead family, a support, an accent ([Sketchplanations](https://www.sketchplanations.com/60-30-10-colour-rule)).
- Even, ordered lightness steps read as calm; OKLCH makes the steps even across hues ([Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)).
- Fewer colours and one outline reproduce better on stickers, signs and favicons.

## The options

All colours are the site's own tokens from `globals.css`, or even steps between them.

| Option | Idea | Fills, P O K E C A P | Outline |
|---|---|---|---|
| `a-tidied` | Same colours in the same spots, snapped to the exact tokens, one outline | aqua, bluebell, caramel, lagoon, caramel, aqua, teal | pine |
| `b-ramp-caramel` (recommended) | Blue letters step light to deep, left to right; K and C stay caramel as the warm accent | `#a6f4fb` `#6ed5e6` caramel `#25b6d3` caramel `#09a7b4` `#019796` | pine |
| `c-poke-cap` | Poke in a blue ramp, Cap in a caramel ramp | `#a6f4fb` `#81e0ed` `#5acbdf` `#25b6d3` `#dcc08f` `#cdab72` `#b5925a` | pine |
| `d-all-cool` | Seven steps from aqua to teal, no warm letters | `#a6f4fb` `#81e0ed` `#5acbdf` `#25b6d3` `#12acbe` `#03a2aa` `#019796` | pine |
| `e-cocoa-outline` | Option B with today's brown outline all the way round | as B | cocoa `#7a4f3d` |

Each folder has `pokecap-wordmark.png`, `pokecap-wordmark.webp` and `icon-512.png` (today's round app icon with its P recoloured to match). `previews/` has the live site's header with each one swapped in.

## Using one (on the site branch)

1. Copy the chosen `pokecap-wordmark.png` and `pokecap-wordmark.webp` over `public/brand/`.
2. Copy `icon-512.png` over `public/brand/icon-512.png`, and resize it for `public/brand/icon-192.png`, `src/app/icon.png` (96 px) and the favicon. The square icons (`icon-maskable-512.png`, `apple-icon.png`) still have the brown-outlined P until they are remade.
3. Don't rerun `scripts/build-brand-assets.mjs` as it is: it rebuilds the wordmark from the old artwork (`assets/brand/logo-source.jpg`) and would put the old colours back.

## How the recolour works

`scripts/logo-recolour/` reads each pixel of the current wordmark as a mix of its letter's fill, the white gloss and the outline (by lightness), then rebuilds the same mix from the new colours. The holes inside letters keep their pale backdrop. To try another palette, edit `palettes.mjs` and run `node scripts/logo-recolour/run-recolor.mjs out` from the site folder (needs `sharp`, which the site already has).

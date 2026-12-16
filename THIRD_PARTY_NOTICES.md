# Third-party notices

The PokeCap website includes some pieces adapted from other people's open-source work, photos shared by other people under free licences, and images of Pokémon cards. This page lists each one, where it came from, its licence, and where it lives in this project. Every adapted file also keeps its own licence note at the top.

Visitors see the credits for every photo, clip, card photo and font on the site's photo credits page, `/credits` (`src/app/credits/page.tsx`). That page is built from the data files named below, so it stays right when a photo is added or removed.

Packages installed through npm (Next.js, React, Motion and so on) carry their own licences inside `node_modules/` and are not repeated here. The Claude Code skills and agents vendored under `.claude/` are listed separately in [.claude/THIRD_PARTY.md](.claude/THIRD_PARTY.md).

## Adapted code

### Kokonut UI

- Website: https://kokonutui.com, source: https://github.com/kokonut-labs/kokonutui
- Licence: MIT (full text below)
- Copyright (c) 2025 kokonutUI

| What | Original | Where it lives here |
|---|---|---|
| Hold button (press and hold to confirm) | `components/kokonutui/hold-button.tsx` | `src/components/ui/hold-button.tsx` |
| Card flip ("Flick Card") | `components/kokonutui/card-flip.tsx` | `src/components/motion/card-flip.tsx` |
| Light web of the page background (caustics) | `components/kokonutui/caustics-background.tsx` | `src/components/motion/background-scene.ts`, `src/components/motion/interactive-background.tsx` |
| Liquid Glass rim recipe | Kokonut UI's glass components (the code note names the library, not a single file) | `src/components/ui/glass.tsx`, the `.glass` classes in `src/app/globals.css` |

### Motion Primitives

- Website: https://motion-primitives.com (by ibelick)
- Licence: MIT, as stated in the project's README and its `LICENCE.md` (full text below)
- Copyright (c) 2024 ibelick

| What | Original | Where it lives here |
|---|---|---|
| Magnetic (leans towards the pointer) | `components/core/magnetic.tsx` | `src/components/motion/magnetic.tsx` |
| InView (animate on first scroll into view) | `components/core/in-view.tsx` | `src/components/motion/in-view.tsx` |
| Scroll progress bar | `components/core/scroll-progress.tsx` | `src/components/motion/scroll-progress.tsx` |
| Infinite slider | `components/core/infinite-slider.tsx` | `src/components/motion/infinite-slider.tsx` |
| Text effect (words pop in) | `components/core/text-effect.tsx` | `src/components/motion/text-effect.tsx` |

### React Bits

- Website: https://reactbits.dev, source: https://github.com/davidhdev/react-bits
- Licence: MIT + Commons Clause License Condition v1.0 (full text below). In short: free to use and change as part of a website, but the components themselves may not be sold or redistributed on their own.
- Copyright (c) 2026 David Haz

| What | Original | Where it lives here |
|---|---|---|
| Spotlight card (soft light that follows the pointer) | `src/ts-tailwind/Components/SpotlightCard/SpotlightCard.tsx` | `src/components/motion/spotlight-card.tsx` |
| The "neighbours make room" idea for the fanned hand of cards | `BounceCards` component | `src/components/home/card-fan.module.css`. Idea only: it is plain CSS and none of the React Bits code is used. Listed for credit. |

### Bklit UI

- Source: https://github.com/bklit/bklit-ui
- Licence: MIT (full text below)
- Copyright (c) 2026 uixmat

| What | Original | Where it lives here |
|---|---|---|
| The two-colour line around a baseline, used in the admin area's weekly chart | `packages/ui/src/charts/profit-loss-line.tsx` ("Profit/Loss Line") | `src/components/admin/weekly-chart.tsx`. The technique is adapted; no Bklit code is copied. Listed for credit. |

## Card photos

The card images in `public/cards/` (the ones listed in `src/data/card-examples.ts` are shown on the site) are scans of Pokémon Trading Card Game cards. The cards and their artwork are © Pokémon / Nintendo / Creatures / GAME FREAK.

They are shown only as examples of the kinds of cards PokeCap likes to buy. They are not stock for sale and carry no price. PokeCap is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company, and the site's footer says so.

The owner should replace these scans with their own photos of cards they have handled when possible. The note about them is on `/credits`.

## Sealed product and graded card photos

The photos of sealed packs and boxes and of a graded card in its case, in `public/products/`, come from [Wikimedia Commons](https://commons.wikimedia.org). Each one's photographer, licence and Commons page is recorded in `src/data/product-examples.ts`, shown in a credit line next to the photo, and listed on `/credits`.

- The four sealed product examples are cropped from one photo, "Pokemon cards and sets.jpg" by Fernando Martello, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0). The credits say they were cropped, as that licence asks.
- The graded card examples are photos of graded slabs supplied by the owner (`public/cards/graded/`); no third-party licence applies.

The graded cases drawn around the owner's card photos (`src/components/cards/graded-slab.tsx`) are our own drawings and copy no grading company's design.

## Scenery photos and videos

The nature photos and video clips in `public/media/` are public domain or CC0, all from Wikimedia Commons. Each one's title, author, source page and licence is recorded in `src/data/media.ts` (and, with the original file's details, in `scripts/media/sources.json`), and credited on `/credits`. The two clips are slow camera drifts made from two of those photos, and carry the photo's credit. How to add or remove one: `scripts/media/README.md`.

## Fonts

| Font | Used for | Licence |
|---|---|---|
| DynaPuff | headings and buttons | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Next | everything else | SIL Open Font License 1.1 |

The pages load both from Google Fonts through `next/font` (`src/app/layout.tsx`). Copies of one weight of each are kept in `src/lib/seo/fonts/` to draw the share images; that folder's README records where they came from. The licence text: https://openfontlicense.org. Both are listed on `/credits`.

## Licence texts

### MIT License

Applies to the Kokonut UI, Motion Primitives and Bklit UI pieces above, each with its own copyright line as listed.

```
MIT License

Copyright (c) <year> <copyright holders>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### MIT + Commons Clause License Condition v1.0 (React Bits)

```
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

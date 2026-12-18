# PokeCap logo in the new palette

The owner's real PokeCap artwork, recoloured with the new palette (no caramel). Letters, outlines and gloss are untouched. Each wordmark is 889 × 276 px like today's `public/brand/pokecap-wordmark.png`, so it replaces that file directly. The holes inside the letters and the icon's background are Ivory, and the icon ring matches the outline.

| Colour | Hex |
|---|---|
| Dandelion | `#EDBD60` |
| Pale Shell | `#B6C8DF` |
| Navy | `#3F49A5` |
| Strawberry | `#AB3730` |
| Ivory | `#FFF8EF` |
| Deep navy (outline where letters are Navy or Strawberry) | `#1F2464` |

![Today's logo and the five options](previews/all.png)

| Option | Fills, P O K E C A P | Outline |
|---|---|---|
| `2-shell-dandelion` (recommended) | Shell and Dandelion taking turns | Navy |
| `3-poke-cap` | Poke Shell, Cap Dandelion | Navy |
| `1-blue-ramp-dandelion` | Shell to Navy ramp, K and C Dandelion | Deep navy |
| `4-three-colour` | Shell, Dandelion, Strawberry repeating | Deep navy |
| `5-red-cap` | Poke Shell, Cap Strawberry | Deep navy |

The site's own colours (dark teal header edge and text, sky-to-butter background) are still the old palette, so they won't match until the colour tokens in `src/app/globals.css` move too. Swap steps and caveats are the same as in `../logo-recolours/README.md`. To rebuild, run `node scripts/logo-recolour/run-recolor-new.mjs out` from the site folder.

# PokeCap logo in the retro cassette palette

The owner's real PokeCap artwork, recoloured with colours sampled from a retro video-cassette cover the owner shared. Letters, outlines and gloss are untouched. Each wordmark is 889 × 276 px like today's `public/brand/pokecap-wordmark.png`, so it replaces that file directly. The outline is the cover's dark brown lettering. The holes inside the letters and the icon's background are its cream, and the icon ring is brown.

| Colour | Hex |
|---|---|
| Pink | `#F05C7E` |
| Red | `#EF1A12` |
| Orange | `#F2410C` |
| Yellow | `#F2A408` |
| Green | `#0A913B` |
| Blue | `#0984A5` |
| Cream | `#E9C99C` |
| Brown (outline) | `#3A201C` |

![Today's logo and the five options](previews/all.png)

| Option | Fills, P O K E C A P |
|---|---|
| `1-rainbow-stripe` (recommended) | Pink, red, orange, yellow, green, blue, pink: the cover's stripe order |
| `2-warm-poke-cool-cap` | Red, orange, yellow, pink, then green, blue, green |
| `3-sunset` | Pink, red, orange, yellow, orange, red, pink |
| `4-red-blue` | Poke red, Cap blue |
| `5-cool-orange` | Blue, green, orange, blue, orange, green, blue |

The site's own colours (dark teal header edge and text, sky-to-butter background) are still the old palette, so they won't match until the colour tokens in `src/app/globals.css` move too. Swap steps and caveats are the same as in `../logo-recolours/README.md`. To rebuild, run `node scripts/logo-recolour/run-recolor-cassette.mjs out` from the site folder.

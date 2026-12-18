# PokeCap logo in pistachio and denim

The owner's real PokeCap artwork, recoloured with Pistachio, Frost and Iced Denim. Letters, outlines and gloss are untouched. Each wordmark is 889 × 276 px like today's `public/brand/pokecap-wordmark.png`, so it replaces that file directly. The holes inside the letters and the icon's background are Frost, and the icon ring matches the outline.

| Colour | Hex |
|---|---|
| Pistachio | `#B9C255` |
| Frost | `#E6F1FA` |
| Iced Denim | `#5798D7` |
| Deep denim (outline, added: the palette has no dark colour) | `#0B3A62` |

![Today's logo and the five options](previews/all.png)

| Option | Fills, P O K E C A P |
|---|---|
| `1-denim-pistachio` (recommended) | Iced Denim and Pistachio taking turns |
| `2-poke-cap` | Poke Iced Denim, Cap Pistachio |
| `3-denim-ramp` | Frost to Iced Denim ramp, K and C Pistachio |
| `4-three-colour` | Frost, Pistachio, Iced Denim repeating |
| `5-pistachio-poke` | Poke Pistachio, Cap Iced Denim |

All use the deep denim outline. The site's own colours (dark teal header edge and text, sky-to-butter background) are still the old palette, so they won't match until the colour tokens in `src/app/globals.css` move too. Swap steps and caveats are the same as in `../logo-recolours/README.md`. To rebuild, run `node scripts/logo-recolour/run-recolor-pistachio.mjs out` from the site folder.

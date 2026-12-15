# Nature photos and video clips

The scenery on the site (beaches, water, forest, sky) lives in `public/media/`. The site reads the list of what is there from `src/data/media.ts`.

Three things belong together:

| What | Where | Kept in the repository? |
|---|---|---|
| The big original files | `scripts/media/originals/` | No. They are large, and git ignores that folder. |
| The description of each one (where it came from, who made it, its licence, the words that describe it) | `scripts/media/sources.json` | Yes |
| The versions the site shows, made small enough for the web | `public/media/photos/`, `public/media/videos/` and the list in `src/data/media.ts` | Yes |

`src/data/media.ts` is written by the script below. Do not edit it by hand; change `sources.json` and run the script again.

## The one command

```bash
node scripts/media/build.mjs
```

It reads `sources.json`, encodes any original it finds in `scripts/media/originals/` that has not been encoded yet, and rewrites `src/data/media.ts`. It is safe to run at any time: an entry whose original is not on this computer is left exactly as it is.

Other ways to run it:

```bash
node scripts/media/build.mjs --only tropical-beach   # do just that one again
node scripts/media/build.mjs --force                  # do everything again
node scripts/media/build.mjs --originals ~/Pictures/pokecap   # originals kept somewhere else
```

Photos need nothing extra. Video clips need [ffmpeg](https://ffmpeg.org) installed (`brew install ffmpeg` on a Mac, `winget install ffmpeg` on Windows, `sudo apt install ffmpeg` on Ubuntu).

## Adding your own photo

1. Put the original in `scripts/media/originals/`, for example `table-at-the-show.jpg`. Use the full-size file from the camera or phone. It should be at least 3840 pixels wide; the script warns you if it is smaller.
2. Add one entry to the `photos` list in `scripts/media/sources.json`:

   ```json
   {
     "id": "table-at-the-show",
     "file": "table-at-the-show.jpg",
     "title": "Our table at the spring show",
     "author": "PokeCap",
     "sourceUrl": "https://example.com/where-it-came-from",
     "licence": "CC0",
     "alt": "A folding table covered in binders and card sleeves at a card show.",
     "tags": []
   }
   ```

3. Run `node scripts/media/build.mjs`.

What the fields mean:

- `id`: a short name in lower-case words joined by dashes. The site refers to the photo by this name, and the encoded file is called `<id>.webp`.
- `file`: the name of the original in the originals folder.
- `title`, `author`, `sourceUrl`, `licence`: the credit. `sourceUrl` must start with `https://`.
- `alt`: one plain sentence saying what is in the picture, for people who cannot see it. Describe, do not sell.
- `tags`: any of `ocean`, `beach`, `island`, `forest`, `waterfall`, `mountain`, `lake`, `sky`, and `tall-ok` if the photo still works when cropped to a tall phone-shaped frame.
- `crop` (optional): `{ "left": 0, "top": 120, "width": 5000, "height": 2813 }` in pixels of the original, to trim an edge before it is resized.

**About the licence.** Today the list only accepts `"Public domain"` and `"CC0"`, because every file so far came from someone else and those are the only two kinds the site takes from other people. A photo you took yourself is yours and is welcome, but it needs its own wording (for example "Own photo") adding in two places: the `LICENCES` line near the top of `build.mjs`, and the part of the site that prints credits. Ask for that the first time you add one. Do not mark your own photo as CC0 unless you really do want to give up all rights to it.

Check before you add a photo of your own: no recognisable people unless they have said yes, no other trader's stock or prices, no official Pokémon artwork other than cards lying on your table.

## Adding your own video clip

Clips are short, silent, looping background scenery. Shoot on a tripod or rest the phone on something: any shake is very visible in a loop. The original must be 4K (3840 by 2160) or larger; the script refuses smaller footage rather than stretching it. If your phone records in HDR (Dolby Vision), switch that off first or export an SDR copy, or the colours come out washed.

1. Put the original in `scripts/media/originals/`.
2. Add one entry to the `videos` list in `sources.json`:

   ```json
   {
     "id": "show-floor",
     "file": "show-floor.mov",
     "title": "The hall before doors open",
     "author": "PokeCap",
     "sourceUrl": "https://example.com/where-it-came-from",
     "licence": "CC0",
     "alt": "Rows of empty tables in a hall with morning light coming through the windows.",
     "tags": [],
     "start": 12,
     "seconds": 10,
     "loop": "crossfade"
   }
   ```

   - `start`: where the steady part begins, in seconds from the start of the original.
   - `seconds`: how long the clip should be. Between 8 and 12 works best.
   - `loop`: `"crossfade"` blends the last second into the first so the loop has no visible jump (good for water, leaves, clouds; it needs one spare second of footage before `start + seconds` runs out). `"cut"` leaves a plain cut (better when something clearly moves across the frame).

3. Run `node scripts/media/build.mjs`. A clip takes a few minutes.

For each clip the script writes four files into `public/media/videos/`:

| File | What it is | Size limit |
|---|---|---|
| `<id>-2160.mp4` | 4K, H.264 | 14 MB |
| `<id>-1080.mp4` | Full HD, H.264 | 4 MB |
| `<id>-1080.webm` | Full HD, VP9 | 3 MB |
| `<id>-poster.webp` | the first frame as a still, 3840 pixels wide | 1.6 MB |

The sound track is always removed. If a clip will not fit its size limit the script says so; choose a shorter or calmer stretch.

## Removing one

Delete its entry from `sources.json`, delete its files from `public/media/`, and run the script. Make sure no page still asks for that `id` first: the site stops with a clear "Unknown photo" message if one does.

## Keeping the whole folder small

Everything in `public/media/` is downloaded by visitors' browsers, so the folder is kept under 80 MB in total. Check with `du -sh public/media`.

## How the files that are here now were made

Every photo and clip currently in `public/media/` came from [Wikimedia Commons](https://commons.wikimedia.org) and is either in the public domain or released under CC0 (no rights reserved). Nothing with any other licence was used. `sources.json` records, for each one: its title on Commons, the page it came from, the author or agency, the licence, the size of the original, and which file was downloaded.

What the script does to a photo:

1. Turns it the right way up, and removes location and camera details.
2. Resizes it to 3840 pixels wide (never larger than the original).
3. Saves it as WebP, starting at quality 82 and stepping down until the file is under 1.6 MB.
4. Works out a tiny 16-pixel copy and an average colour, which the site shows for a moment while the real photo loads.

What it does to a clip:

1. Cuts out the chosen seconds, scales them to exactly 3840 by 2160 (a wider or taller original is trimmed at the edges, never squashed), at 30 frames a second at most.
2. For a `"crossfade"` loop, dissolves the final second into the second just before the clip starts.
3. Saves the first frame as the poster.
4. Encodes the three video files, raising the compression one step at a time until each fits its size limit.

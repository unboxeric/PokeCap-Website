# Nature photos and video clips

The scenery on the site (beaches, water, forest, sky) lives in `public/media/`. The site reads the list of what is there from `src/data/media.ts`, and every photo and clip is credited on the site's photo credits page, `/credits` (`src/app/credits/page.tsx`), which is built from that list.

Four things belong together:

| What | Where | Kept in the repository? |
|---|---|---|
| The big original files | `scripts/media/originals/` | No. They are large, and git ignores that folder. |
| Where each one came from: its file on Wikimedia Commons, the photographer, the licence, the size of the original | `scripts/media/sources.json` | Yes |
| The versions the site shows, made small enough for the web | `public/media/photos/`, `public/media/videos/` | Yes |
| The list the site reads: size, description (`alt`), tags, credit, and which photo each page shows | `src/data/media.ts` | Yes |

`src/data/media.ts` is **kept by hand**. No script rewrites it. A script makes the web versions and prints the entry for you to paste in, and another command checks that all four places agree.

## The two commands

```bash
node scripts/media/build.mjs photo <id>    # make one photo's web version and print its entry
node scripts/media/build.mjs check         # check media.ts, sources.json and public/media agree
```

`check` changes nothing. It says "All in order" or lists exactly what disagrees (a photo with no credit record, a credit that differs from its record, a photo or clip with no alt text or an unknown tag, a file that is missing or not listed, a page asking for a photo that does not exist). Run it after every change. It also warns about any photo over 1.6 MB and about `public/media` going over 80 MB. Hidden files such as the `.DS_Store` a Mac adds to folders are ignored.

`check` needs Node 22.18 or newer (it reads `src/data/media.ts` as it is, and older Node cannot read TypeScript). `node --version` shows which one you have.

## Adding a photo from Wikimedia Commons

Only files in the **public domain** or released under **CC0** are used, because those need no permission and no conditions. On the file's page on [Wikimedia Commons](https://commons.wikimedia.org), the licence is in the "Licensing" box.

1. Pick a short id in lower-case words joined by dashes, for example `rideau-canal-morning`. The site refers to the photo by this id, and the web file is called `<id>.webp`.
2. Download the original (the "Original file" link on the Commons page) and put it in `scripts/media/originals/` as `<id>.jpg`. It should be at least 3840 pixels wide; the script warns you if it is smaller.
3. Add a record to the `photos` list in `scripts/media/sources.json`. Every record has exactly this shape:

   ```json
   {
     "id": "rideau-canal-morning",
     "commonsTitle": "File:Rideau Canal at dawn.jpg",
     "sourceUrl": "https://commons.wikimedia.org/wiki/File:Rideau_Canal_at_dawn.jpg",
     "author": "The photographer, as named on the Commons page",
     "licence": "CC0",
     "originalWidth": 6000,
     "originalHeight": 4000
   }
   ```

   - `commonsTitle`: the file's title, starting with `File:`, as shown at the top of its Commons page. The credit's title is this without `File:` and the extension.
   - `sourceUrl`: the address of the file's Commons page. Must start with `https://`.
   - `author`: the photographer or agency named on that page.
   - `licence`: `"CC0"` or `"Public domain"`, exactly like that.
   - `originalWidth`, `originalHeight`: the original's size in pixels, from the Commons page. The script uses them to warn you if you encode a different file by mistake.

4. Run `node scripts/media/build.mjs photo rideau-canal-morning`. It writes `public/media/photos/rideau-canal-morning.webp` (turned the right way up, location and camera details removed, 3840 pixels wide, WebP starting at quality 82 and stepping down until it is under 1.6 MB, or to quality 61 at the lowest; it warns you if a very detailed photo is still over) and prints an entry like this:

   ```ts
   {
     id: "rideau-canal-morning",
     src: "/media/photos/rideau-canal-morning.webp",
     width: 3840,
     height: 2560,
     alt: "TODO: one plain sentence saying what is in the picture.",
     blurDataURL: "data:image/webp;base64,...",
     credit: { title: "Rideau Canal at dawn", author: "...", sourceUrl: "https://...", licence: "CC0" },
     tags: [],
     colour: "rgb(140 160 156)",
   },
   ```

5. Paste it at the end of the `photos` list in `src/data/media.ts`, then:
   - replace the `alt` with one plain sentence saying what is in the picture, for people who cannot see it. Describe, do not sell.
   - fill in `tags` from: `ocean`, `beach`, `island`, `forest`, `waterfall`, `mountain`, `lake`, `sky`, `river`, `autumn`, `sunrise`, `mist`, and `tall-ok` if the photo still works cropped to a tall phone-shaped frame.
6. To show it on a page, put its id against that page in `pagePhotos`, further down `src/data/media.ts`. Each page has one photo and no photo is used on two pages. Every photo in the list must be shown somewhere: the tests (`npm run test`) fail while one is on no page (see "Keeping the whole folder small" below).
7. Run `node scripts/media/build.mjs check`, then `node scripts/media/manifest.mjs` so the admin area's Media page knows about the new file. The credit appears on /credits by itself.

To try a photo out before it goes on the site, add `--out <folder>` (for example `--out ~/Desktop/try`): the web version is written there instead. If the original is somewhere other than `scripts/media/originals/<id>.jpg`, give its path after the id: `node scripts/media/build.mjs photo rideau-canal-morning ~/Downloads/dawn.jpg`.

**Your own photos.** A photo you took yourself is yours and is welcome, but it is not on Commons and has neither of the two licences above, so it needs its own wording (for example "Own photo") added in three places the first time: the `LICENCES` line near the top of `build.mjs`, the `MediaCredit` type in `src/data/media.ts`, and the credits page. Ask for that the first time you add one. Do not mark your own photo as CC0 unless you really do want to give up all rights to it.

Check before you add a photo of your own: no recognisable people unless they have said yes, no other trader's stock or prices, no official Pokémon artwork other than cards lying on your table.

## Adding a video clip

Clips are short, silent, looping background scenery. Shoot on a tripod or rest the phone on something: any shake is very visible in a loop. The original must be 4K (3840 by 2160) or larger; the script refuses smaller footage rather than stretching it. If your phone records in HDR (Dolby Vision), switch that off first or export an SDR copy, or the colours come out washed. Video clips need [ffmpeg](https://ffmpeg.org) installed (`brew install ffmpeg` on a Mac, `winget install ffmpeg` on Windows, `sudo apt install ffmpeg` on Ubuntu).

1. Add a record to the `videos` list in `sources.json`, in the same shape as a photo record.
2. Run:

   ```bash
   node scripts/media/build.mjs video <id> <original> --seconds 10 --start 12 --loop crossfade
   ```

   - `--seconds`: how long the clip should be, between 4 and 20. Between 8 and 12 works best.
   - `--start`: where the steady part begins, in seconds from the start of the original (0 if left out).
   - `--loop`: `crossfade` (the default) blends the last second into the first so the loop has no visible jump (good for water, leaves, clouds; it needs one spare second of footage after `start + seconds`). `cut` leaves a plain cut (better when something clearly moves across the frame).

   A clip takes a few minutes. It writes four files into `public/media/videos/`, with the sound track removed:

   | File | What it is | Size limit |
   |---|---|---|
   | `<id>-2160.mp4` | 4K, H.264 | 14 MB |
   | `<id>-1080.mp4` | Full HD, H.264 | 4 MB |
   | `<id>-1080.webm` | Full HD, VP9 | 3 MB |
   | `<id>-poster.webp` | the first frame as a still, 3840 pixels wide | 1.6 MB |

   If a clip will not fit its size limit the script says so; choose a shorter or calmer stretch.

3. Paste the printed entry into the `videos` list in `src/data/media.ts`, write its `alt` and `tags`, and run `node scripts/media/build.mjs check`.

## Changing one

To change a photo or clip, add the new one under a new id, use the new id wherever the old one was used (usually `pagePhotos`), then remove the old one as below. Do not write a different picture over a file name that is already on the site: visitors' browsers keep each picture for up to a week, and the resized copies for up to 30 days, so a picture replaced under the same name can stay old for them.

## Removing one

Delete its entry from `src/data/media.ts` (and from `pagePhotos` if a page uses it), its record from `sources.json`, and its files from `public/media/`. Then run `node scripts/media/build.mjs check` and `node scripts/media/manifest.mjs`. If a page still asks for the id, the site stops with a clear "Unknown photo" message. A removed file is still in the git history, so it can be brought back later.

## Keeping the whole folder small

Everything in `public/media/` goes up with every deployment, and visitors' browsers download whatever a page shows, so the folder is kept under 80 MB in total. `check` prints its size.

Only files that a page shows belong here. A test (`tests/unit/data/media-files-in-use.test.ts`) fails while a photo or clip in the list is shown on no page, or while a file in `public/media/` is missing from the list. Keep a spare for later outside `public/`. The one photo that stays without being shown is `forest-waterfall`: the `waterfall-drift` clip was made from it and carries its credit.

## How the files that are here now were made

All 23 photos in `public/media/photos/` came from Wikimedia Commons and are public domain or CC0; each has its record in `sources.json` with the Commons file, author, licence and original size. They were added in two batches, before the `photo` command above existed: the first by a process that was never committed (not the old `build.mjs`), the second with a one-off helper, `add-commons-photos.cjs`, that wrote straight into `media.ts`. That helper is still in the git history but is no longer needed (and no longer worked once `pagePhotos` was added). Neither stepped the quality down to fit 1.6 MB, which is why `check` warns that nine of them are over it (two of them, re-encoded as a test at the `photo` command's lowest quality, were still over 2 MB: fine leaves and spray do not compress well); together they are still well within the 80 MB total. Four more photos and a second clip, which no page showed, were removed in December 2026. Later that month the home page's "Local, and in person" photos (a Myanmar lake and an Oregon waterfall) were swapped for `parliament-hill-twilight`, so the band shows Ottawa; it was added with the `photo` command from a crop of Commons' 3840-pixel download, which is why `photo` warned it is smaller than 4K and not the original's size.

The clip, `waterfall-drift`, is not real footage. It is a slow camera drift rendered with ffmpeg from the photo `forest-waterfall`, because no suitable free 4K footage could be downloaded at the time, so it carries that photo's credit and has no record of its own in `sources.json` (`check` accepts a clip credited to one of the photos). It has no WebM version. Replace it with real footage whenever you like, using the `video` command above.

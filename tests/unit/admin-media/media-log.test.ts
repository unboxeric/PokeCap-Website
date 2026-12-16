import { describe, expect, it } from "vitest";
import {
  CARD_LICENCE,
  SUPPLIED_LICENCE,
  buildMediaLog,
  cardEntries,
  combinePages,
  getMediaLog,
  isLicenceAllowed,
  isPublicPath,
  mediaEntries,
  pageMapFrom,
  productEntries,
  safeHttpsUrl,
  showcaseEntries,
  type RawMediaEntry,
} from "@/lib/admin/media-log";
import { buildUsageIndex, routeOf, webpSize } from "../../../scripts/media/manifest.mjs";

/** A nature photo that passes every check, to change one thing at a time. */
function photo(overrides: Partial<RawMediaEntry> = {}): RawMediaEntry {
  return {
    key: "photo:palm-coast",
    id: "palm-coast",
    kind: "photo",
    title: "Palm coast",
    width: 3840,
    height: 2560,
    licence: "CC0",
    author: "Someone",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Palm.jpg",
    files: [{ role: "Image", path: "/media/photos/palm-coast.webp" }],
    ...overrides,
  };
}

const present = (sizes: Record<string, number>) => (file: string) => sizes[file] ?? null;

describe("buildMediaLog", () => {
  it("passes an entry whose licence is allowed and whose file is there", () => {
    const log = buildMediaLog([photo()], { fileSize: present({ "/media/photos/palm-coast.webp": 2048 }) });
    const [entry] = log.entries;
    expect(entry.problems).toEqual([]);
    expect(entry.thumbnail).toBe("/media/photos/palm-coast.webp");
    expect(entry.bytes).toBe(2048);
    expect(log.totals).toMatchObject({
      entries: 1,
      files: 1,
      bytes: 2048,
      flagged: 0,
      missingFiles: 0,
      badLicences: 0,
    });
    expect(log.filesChecked).toBe(true);
  });

  it("flags a missing file and never uses it as the thumbnail", () => {
    const log = buildMediaLog([photo()], { fileSize: present({}) });
    const [entry] = log.entries;
    expect(entry.problemKinds).toEqual(["missing-file"]);
    expect(entry.problems[0]).toContain("public/media/photos/palm-coast.webp");
    expect(entry.files[0].exists).toBe(false);
    expect(entry.thumbnail).toBeNull();
    expect(log.totals).toMatchObject({ flagged: 1, missingFiles: 1 });
  });

  it("flags only the missing one of a clip's several files", () => {
    const clip = photo({
      key: "video:waves",
      kind: "video",
      files: [
        { role: "Poster", path: "/media/videos/waves-poster.webp" },
        { role: "Video, 1080p", path: "/media/videos/waves-1080.mp4" },
      ],
    });
    const log = buildMediaLog([clip], { fileSize: present({ "/media/videos/waves-poster.webp": 10 }) });
    expect(log.entries[0].files.map((file) => file.exists)).toEqual([true, false]);
    expect(log.entries[0].thumbnail).toBe("/media/videos/waves-poster.webp");
    expect(log.totals.missingFiles).toBe(1);
  });

  it("flags a licence the site does not allow", () => {
    const log = buildMediaLog([photo({ licence: "CC BY-NC 4.0" })], { fileSize: () => 1 });
    expect(log.entries[0].licenceAllowed).toBe(false);
    expect(log.entries[0].problemKinds).toEqual(["licence"]);
    expect(log.entries[0].problems[0]).toContain("CC BY-NC 4.0");
    expect(log.totals.badLicences).toBe(1);
  });

  it("flags an entry with no licence at all", () => {
    const log = buildMediaLog([photo({ licence: "" })], { fileSize: () => 1 });
    expect(log.entries[0].problems).toEqual(["No licence is recorded."]);
  });

  it("never passes on a source link that is not https, and flags it", () => {
    for (const sourceUrl of ["http://example.com/a", "javascript:alert(1)", "not a url"]) {
      const log = buildMediaLog([photo({ sourceUrl })], { fileSize: () => 1 });
      expect(log.entries[0].sourceUrl).toBeNull();
      expect(log.entries[0].problemKinds).toEqual(["source-link"]);
    }
  });

  it("treats a path that climbs out of public/ as a missing file without looking it up", () => {
    const looked: string[] = [];
    const log = buildMediaLog([photo({ files: [{ role: "Image", path: "/../.env" }] })], {
      fileSize: (file) => {
        looked.push(file);
        return 1;
      },
    });
    expect(looked).toEqual([]);
    expect(log.entries[0].problemKinds).toContain("missing-file");
    expect(log.entries[0].thumbnail).toBeNull();
  });

  it("calls nothing missing when files cannot be checked on this server", () => {
    const log = buildMediaLog([photo()]);
    expect(log.filesChecked).toBe(false);
    expect(log.entries[0].files[0].exists).toBeNull();
    expect(log.entries[0].problems).toEqual([]);
    expect(log.entries[0].thumbnail).toBe("/media/photos/palm-coast.webp");
  });

  it("lists files in public/ that no entry points to", () => {
    const log = buildMediaLog([photo()], {
      fileSize: () => 1,
      publicFiles: ["/media/photos/palm-coast.webp", "/media/photos/stray.webp"],
    });
    expect(log.unlisted).toEqual(["/media/photos/stray.webp"]);
  });

  it("counts each kind and passes the pages through", () => {
    const card = photo({ key: "card:a", kind: "card", licence: CARD_LICENCE, sourceUrl: null });
    const log = buildMediaLog([photo(), card], { fileSize: () => 1, pagesFor: (entry) => [`/${entry.kind}`] });
    expect(log.totals.byKind).toEqual({ photo: 1, video: 0, card: 1, product: 0 });
    expect(log.entries.map((entry) => entry.pages)).toEqual([["/photo"], ["/card"]]);
    // A card photo has no source page and that is fine.
    expect(log.entries[1].problems).toEqual([]);
  });
});

describe("isLicenceAllowed", () => {
  it("allows public domain, CC0 and the owner's own for nature photos and clips", () => {
    for (const licence of ["Public domain", "CC0", "CC0 1.0", "Owner's own", "owner’s own"]) {
      expect(isLicenceAllowed("photo", licence)).toBe(true);
      expect(isLicenceAllowed("video", licence)).toBe(true);
    }
    for (const licence of ["CC BY 4.0", "CC BY-SA 4.0", "All rights reserved", ""]) {
      expect(isLicenceAllowed("photo", licence)).toBe(false);
    }
  });

  it("also allows CC BY and CC BY-SA for product photos, but never NC or ND", () => {
    for (const licence of ["CC BY 4.0", "CC BY-SA 3.0", "CC BY", "CC-BY-SA 4.0", "Public domain"]) {
      expect(isLicenceAllowed("product", licence)).toBe(true);
    }
    for (const licence of ["CC BY-NC 4.0", "CC BY-ND 4.0", "CC BY-NC-SA 4.0", "Fair use"]) {
      expect(isLicenceAllowed("product", licence)).toBe(false);
    }
  });

  it("allows card photos only under the card rule", () => {
    expect(isLicenceAllowed("card", CARD_LICENCE)).toBe(true);
    expect(isLicenceAllowed("card", "CC0")).toBe(false);
  });
});

describe("small helpers", () => {
  it("safeHttpsUrl keeps https only", () => {
    expect(safeHttpsUrl("https://commons.wikimedia.org/x")).toBe("https://commons.wikimedia.org/x");
    expect(safeHttpsUrl("http://commons.wikimedia.org/x")).toBeNull();
    expect(safeHttpsUrl(null)).toBeNull();
  });

  it("isPublicPath accepts site paths only", () => {
    expect(isPublicPath("/cards/a.webp")).toBe(true);
    expect(isPublicPath("cards/a.webp")).toBe(false);
    expect(isPublicPath("//evil.example/a.webp")).toBe(false);
    expect(isPublicPath("/cards/../../secret")).toBe(false);
    expect(isPublicPath("https://example.com/a.webp")).toBe(false);
  });

  it("routeOf turns page and layout files into addresses and skips the admin area", () => {
    expect(routeOf("page.tsx")).toBe("/");
    expect(routeOf("about/page.tsx")).toBe("/about");
    expect(routeOf("(site)/guides/grading/page.tsx")).toBe("/guides/grading");
    expect(routeOf("layout.tsx")).toBe("Every page");
    expect(routeOf("guides/layout.tsx")).toBe("Every page under /guides");
    expect(routeOf("admin/media/page.tsx")).toBeNull();
    expect(routeOf("about/opengraph-image.tsx")).toBeNull();
  });

  it("pageMapFrom reads either shape of a page map", () => {
    expect(pageMapFrom({ "/about": ["palm-coast"], "/": "palm-coast" })?.get("palm-coast")).toEqual(["/", "/about"]);
    expect(pageMapFrom({ "palm-coast": ["/faq"] })?.get("palm-coast")).toEqual(["/faq"]);
    const byName = pageMapFrom({ home: "palm-coast", sell: "fern-stream", "card-show-tips": "palm-coast" });
    expect(byName?.get("palm-coast")).toEqual(["/", "/guides/card-show-tips"]);
    expect(byName?.get("fern-stream")).toEqual(["/sell"]);
    expect(pageMapFrom(undefined)).toBeNull();
  });
});

describe("reading the data files", () => {
  it("reads photos and clips with all their files", () => {
    const entries = mediaEntries({
      photos: [
        {
          id: "p",
          src: "/media/photos/p.webp",
          width: 10,
          height: 5,
          credit: { title: "P", author: "A", sourceUrl: "https://x.org", licence: "CC0" },
        },
      ],
      videos: [
        { id: "v", poster: "/v.webp", sources: { hd: "/v-1080.mp4", uhd: "/v-2160.mp4" }, credit: { licence: "CC0" } },
      ],
    });
    expect(entries.map((entry) => entry.key)).toEqual(["photo:p", "video:v"]);
    expect(entries[1].files.map((file) => file.path)).toEqual(["/v.webp", "/v-1080.mp4", "/v-2160.mp4"]);
  });

  it("reads each card once, under the card rule", () => {
    const card = { id: "c", name: "Card", setName: "Set", src: "/cards/c.webp", width: 734, height: 1024 };
    const entries = cardEntries({ cardExamples: [card], moreCardExamples: [card] });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ kind: "card", title: "Card, Set", licence: CARD_LICENCE });
  });

  it("reads product photos whatever their shape, and counts drawn items", () => {
    const { entries, drawn } = productEntries({
      sealedExamples: [{ id: "drawn-box", kind: "booster-box" }],
      productPhotos: [
        {
          id: "box",
          title: "Box",
          image: { src: "/products/box.webp", width: 800, height: 600 },
          credit: { author: "B", licence: "CC BY-SA 4.0", sourceUrl: "https://commons.wikimedia.org/b" },
        },
      ],
      notAList: "ignored",
    });
    expect(drawn).toBe(1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ kind: "product", title: "Box", width: 800, licence: "CC BY-SA 4.0" });
  });

  it("logs a photo the owner supplied without a source link, and does not flag it", () => {
    const { entries } = productEntries({
      productExamples: [
        {
          id: "slab",
          title: "Slab",
          src: "/cards/graded/slab.webp",
          width: 800,
          height: 1300,
          credit: { kind: "owner" },
        },
      ],
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ licence: SUPPLIED_LICENCE, sourceUrl: null, supplied: true });
    const log = buildMediaLog(entries, { fileSize: present({ "/cards/graded/slab.webp": 1024 }) });
    expect(log.entries[0]!.problems).toEqual([]);
    expect(log.totals.flagged).toBe(0);
  });

  it("still flags a Commons product photo with no source link", () => {
    const { entries } = productEntries({
      productExamples: [
        { id: "box", title: "Box", src: "/products/box.webp", credit: { kind: "commons", licence: "CC BY-SA 4.0" } },
      ],
    });
    expect(buildMediaLog(entries).entries[0]!.problemKinds).toEqual(["source-link"]);
  });

  it("flags no licence or source link in the real data", () => {
    const real = [...mediaEntries(), ...cardEntries(), ...showcaseEntries(), ...productEntries().entries];
    const log = buildMediaLog(real);
    expect(log.totals.badLicences).toBe(0);
    expect(log.totals.badSourceLinks).toBe(0);
  });

  it("every entry in the real data passes its licence check", () => {
    const real = [...mediaEntries(), ...cardEntries(), ...showcaseEntries(), ...productEntries().entries];
    expect(real.length).toBeGreaterThan(0);
    for (const entry of real) expect(isLicenceAllowed(entry.kind, entry.licence), entry.key).toBe(true);
  });
});

describe("card photos on the drawn showcase cards", () => {
  it("lists only the cards that have a photo, under the card rule", () => {
    const entries = showcaseEntries({
      showcaseCards: [
        { name: "Starmie GX", setName: "Hidden Fates", photo: "/cards/starmie.webp" },
        { name: "Drawn only", setName: "None" },
      ],
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: "starmie",
      kind: "card",
      title: "Starmie GX, Hidden Fates",
      licence: CARD_LICENCE,
      dataFile: "src/data/showcase-cards.ts",
    });
  });
});

describe("webpSize", () => {
  const head = (chunk: string, fill: (bytes: Uint8Array) => void) => {
    const bytes = new Uint8Array(30);
    bytes.set(new TextEncoder().encode(`RIFF\0\0\0\0WEBP${chunk}`));
    fill(bytes);
    return bytes;
  };

  it("reads an extended (VP8X) header", () => {
    const bytes = head("VP8X", (b) => {
      b.set([733 - 1, (733 - 1) >> 8, 0], 24);
      b.set([1024 - 1, (1024 - 1) >> 8, 0], 27);
    });
    expect(webpSize(bytes)).toEqual({ width: 733, height: 1024 });
  });

  it("reads a lossy (VP8) header", () => {
    const bytes = head("VP8 ", (b) => {
      new DataView(b.buffer).setUint16(26, 600, true);
      new DataView(b.buffer).setUint16(28, 825, true);
    });
    expect(webpSize(bytes)).toEqual({ width: 600, height: 825 });
  });

  it("gives null for anything that is not WebP", () => {
    expect(webpSize(new Uint8Array(30))).toBeNull();
    expect(webpSize(new Uint8Array(4))).toBeNull();
  });
});

describe("buildUsageIndex", () => {
  const src = "/repo/src";
  const sources = new Map([
    [`${src}/data/media.ts`, `export const photos = [{ id: "a" }, { id: "b" }];`],
    // Shows the whole list.
    [
      `${src}/app/credits/page.tsx`,
      `import { photos } from "@/data/media";\nexport default function P() { return photos; }`,
    ],
    // Picks one photo by id, and is used by the home page.
    [
      `${src}/components/band.tsx`,
      `import { photos } from "@/data/media";\nconst want = "a";\nexport const Band = () => photos.find((p) => p.id === want);`,
    ],
    [`${src}/app/page.tsx`, `import { Band } from "@/components/band";`],
    // Only a type import, and an id in a comment: neither counts.
    [`${src}/app/faq/page.tsx`, `import type { Photo } from "@/data/media";\n// <Photo id="b" />`],
    // The admin area reads every list, which is not the public site using it.
    [`${src}/app/admin/media/page.tsx`, `import { photos } from "@/data/media";`],
  ]);
  const index = buildUsageIndex(src, sources);

  it("finds pages that show the whole list and pages that name the item", () => {
    expect(index.pagesFor(`${src}/data/media.ts`, ["a"])).toEqual(["/", "/credits"]);
    expect(index.pagesFor(`${src}/data/media.ts`, ["b"])).toEqual(["/credits"]);
  });
});

describe("review fixes", () => {
  it("counts source-link problems separately, so a flagged item is never explained as zero problems", () => {
    const log = buildMediaLog([photo({ sourceUrl: "http://example.com/a" })], {
      fileSize: present({ "/media/photos/palm-coast.webp": 10 }),
    });
    expect(log.totals.flagged).toBe(1);
    expect(log.totals.missingFiles).toBe(0);
    expect(log.totals.badLicences).toBe(0);
    expect(log.totals.badSourceLinks).toBe(1);
  });

  it("adds a hand-kept page map to what the code shows, and falls back to the code for entries the map leaves out", () => {
    expect(combinePages(["/about"], ["/credits"])).toEqual(["/about", "/credits"]);
    expect(combinePages(undefined, ["/credits"])).toEqual(["/credits"]);
    expect(combinePages(["/about"], null)).toEqual(["/about"]);
    expect(combinePages(undefined, null)).toBeNull();
  });

  it("refuses to build the log without an admin session", async () => {
    const notAdmin = { userId: null, isAuthenticated: false, role: null, isAdmin: false };
    // @ts-expect-error a signed-out session is exactly what the type is meant to stop
    await expect(getMediaLog(notAdmin)).rejects.toThrow();
  });
});

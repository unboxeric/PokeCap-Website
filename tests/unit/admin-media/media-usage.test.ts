import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildUsageIndex } from "../../../scripts/media/manifest.mjs";

/*
 * "Used on" in the admin media log (/admin/media), as worked out from the code
 * by scripts/media/manifest.mjs. A page that picks a few items out of a list
 * must not be taken for a page that shows the whole list: that once listed
 * every nature photo and clip as used on the same 19 pages, so the owner could
 * not tell which page shows which photo, or which photos are spare.
 */

const src = "/repo/src";
const media = `${src}/data/media.ts`;
const cards = `${src}/data/card-examples.ts`;
const products = `${src}/data/product-examples.ts`;

/** Small stand-ins for the real data files: lists, the page map, and helper functions. */
const DATA = {
  [media]: [
    `export const photos = [{ id: "faq-photo" }, { id: "about-photo" }, { id: "spare-photo" }];`,
    `export const pagePhotos: Record<string, string> = { faq: "faq-photo", about: "about-photo" };`,
    `export function photo(id: string) { return photos.find((item) => item.id === id)!; }`,
  ].join("\n"),
  [cards]: [
    `export const cardExamples = [{ id: "charizard" }, { id: "pikachu" }];`,
    `export function cardAlt(card: { id: string }) { return card.id; }`,
  ].join("\n"),
  [products]: [
    `export const productExamples = [{ id: "box", kind: "sealed" }, { id: "slab", kind: "graded" }];`,
    `export const sealedPhotos = productExamples.filter((item) => item.kind === "sealed");`,
    `export function isCommonsCredit(credit: { kind: string }) { return credit.kind === "commons"; }`,
  ].join("\n"),
  // The credits page lists every photo, card and product: it shows each whole list.
  [`${src}/app/credits/page.tsx`]: [
    `import { photos } from "@/data/media";`,
    `import { cardExamples } from "@/data/card-examples";`,
    `import { productExamples } from "@/data/product-examples";`,
    `export default () => [...photos, ...cardExamples, ...productExamples].map((item) => item.id);`,
  ].join("\n"),
};

/** The usage index for the data files above plus the given files (path from src/ → code). */
function indexWith(files: Record<string, string>) {
  const sources = new Map(Object.entries({ ...DATA }));
  for (const [file, code] of Object.entries(files)) sources.set(`${src}/${file}`, code);
  return buildUsageIndex(src, sources);
}

describe("a page that shows one photo from pagePhotos", () => {
  const index = indexWith({
    // Like PagePhoto (src/components/guides/figures/guide-photo.tsx).
    "components/page-photo.tsx": [
      `import { pagePhotos, photo as findPhoto } from "@/data/media";`,
      `export function PagePhoto({ page }: { page: string }) { return findPhoto(pagePhotos[page]).id; }`,
    ].join("\n"),
    // Like the About hero (src/app/about/_parts/about-hero.tsx).
    "app/about/_parts/about-hero.tsx": `import { pagePhotos } from "@/data/media";\nexport const HERO_PHOTO = pagePhotos.about;`,
    "app/about/page.tsx": `import { HERO_PHOTO } from "./_parts/about-hero";\nexport default () => HERO_PHOTO;`,
    "app/faq/page.tsx": `import { PagePhoto } from "@/components/page-photo";\nexport default () => PagePhoto({ page: "faq" });`,
    "app/sell/page.tsx": `import { PagePhoto } from "@/components/page-photo";\nexport default () => PagePhoto({ page: "sell" });`,
  });

  it("is not counted as showing every photo", () => {
    expect(index.pagesShowingAll(media)).toEqual(["/credits"]);
  });

  it("leaves a photo no page shows listed on /credits only, so it reads as spare", () => {
    // Which page shows which photo comes from pagePhotos itself (pageMapFrom in src/lib/admin/media-log.ts).
    expect(index.pagesFor(media, ["spare-photo"])).toEqual(["/credits"]);
  });
});

describe("a file that imports only helper functions", () => {
  const index = indexWith({
    // Like ActionSleeve: draws the one card it is given, and only borrows cardAlt().
    "components/sleeve.tsx": `import { cardAlt } from "@/data/card-examples";\nexport const Sleeve = ({ card }: { card: { id: string } }) => cardAlt(card);`,
    // Like ProductPhoto: draws the photos it is given, and only borrows isCommonsCredit().
    "components/product-photo.tsx": `import { isCommonsCredit } from "@/data/product-examples";\nexport const Credit = (credit: { kind: string }) => isCommonsCredit(credit);`,
    "app/sell/page.tsx": [
      `import { cardExamples } from "@/data/card-examples";`,
      `import { Sleeve } from "@/components/sleeve";`,
      `import { Credit } from "@/components/product-photo";`,
      `const card = cardExamples.find((item) => item.id === "charizard") ?? cardExamples[0];`,
      `export default () => [Sleeve({ card }), Credit({ kind: "owner" })];`,
    ].join("\n"),
  });

  it("shows no list by itself", () => {
    expect(index.pagesShowingAll(cards)).toEqual(["/credits"]);
    expect(index.pagesShowingAll(products)).toEqual(["/credits"]);
  });

  it("leaves the page with only the card it names", () => {
    expect(index.pagesFor(cards, ["charizard"])).toEqual(["/credits", "/sell"]);
    expect(index.pagesFor(cards, ["pikachu"])).toEqual(["/credits"]);
  });
});

describe("picking items with .find(", () => {
  it("counts only for the list it searches, not for another list the same file shows whole", () => {
    // Like ExampleShelf: finds a card by id for its fallback, and shows every sealed photo.
    const index = indexWith({
      "components/shelf.tsx": [
        `import { cardExamples } from "@/data/card-examples";`,
        `import { sealedPhotos } from "@/data/product-examples";`,
        `export const cardById = (id: string) => cardExamples.find((card) => card.id === id);`,
        `export const Shelf = () => sealedPhotos.map((item) => item.id);`,
      ].join("\n"),
      "app/page.tsx": `import { Shelf } from "@/components/shelf";\nexport default Shelf;`,
    });
    expect(index.pagesShowingAll(products)).toEqual(["/", "/credits"]);
    expect(index.pagesShowingAll(cards)).toEqual(["/credits"]);
  });

  it("also counts through another name given to the list, as in `cards = cardExamples`", () => {
    // Like CardShowcase: every page that uses it passes the cards it wants.
    const index = indexWith({
      "components/showcase.tsx": [
        `import { cardExamples } from "@/data/card-examples";`,
        `export function Showcase({ cards = cardExamples, lifted }: { cards?: typeof cardExamples; lifted: string }) {`,
        `  return cards.find((card) => card.id === lifted);`,
        `}`,
      ].join("\n"),
      "app/guides/page.tsx": `import { Showcase } from "@/components/showcase";\nexport default () => Showcase({ lifted: "pikachu" });`,
    });
    expect(index.pagesShowingAll(cards)).toEqual(["/credits"]);
  });
});

describe("when the code cannot say which item a page shows", () => {
  it("counts a list read by position (`list[0]`) as shown whole, so nothing looks spare that is not", () => {
    const index = indexWith({
      "app/sell/page.tsx": `import { cardExamples } from "@/data/card-examples";\nexport default () => cardExamples[0];`,
    });
    expect(index.pagesFor(cards, ["pikachu"])).toEqual(["/credits", "/sell"]);
  });

  it("counts an import that does not name what it takes as showing everything", () => {
    const index = indexWith({
      "app/sell/page.tsx": `import * as media from "@/data/media";\nexport default () => media.photo("faq-photo");`,
    });
    expect(index.pagesShowingAll(media)).toEqual(["/credits", "/sell"]);
  });

  it("never counts an import of types only", () => {
    const index = indexWith({
      "app/faq/page.tsx": `import { type Photo } from "@/data/media";\nexport default (p: Photo) => p.id;`,
    });
    expect(index.pagesShowingAll(media)).toEqual(["/credits"]);
  });
});

/** Every .ts/.tsx/.mts file under a folder, with its code, the way the script reads them. */
async function sourcesUnder(dir: string, out = new Map<string, string>()): Promise<Map<string, string>> {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith(".") || item.name === "node_modules") continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) await sourcesUnder(full, out);
    else if (/\.(ts|tsx|mts)$/.test(item.name)) out.set(full, await readFile(full, "utf8"));
  }
  return out;
}

describe("the real site", () => {
  it("lists a nature photo or clip that no page shows on /credits only", async () => {
    const srcDir = path.join(process.cwd(), "src");
    const index = buildUsageIndex(srcDir, await sourcesUnder(srcDir));
    // If a page really does show every photo now (a gallery, say), add it here.
    expect(index.pagesFor(path.join(srcDir, "data", "media.ts"), ["a-photo-no-page-shows"])).toEqual(["/credits"]);
  });
});

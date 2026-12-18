import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gradedPhotos, isCommonsCredit, productExamples, sealedPhotos } from "@/data/product-examples";

const publicFile = (src: string) => path.join(process.cwd(), "public", src);

describe("product examples", () => {
  it("has a file in public/ for every photo", () => {
    for (const example of productExamples) expect(existsSync(publicFile(example.src)), example.id).toBe(true);
  });

  it("uses the owner's five graded case photos, and no baseball card", () => {
    expect(gradedPhotos.map((example) => example.id).sort()).toEqual([
      "bulbasaur-bulbasaur-deck-japanese-psa-10",
      "ditto-phantom-gate-promo-japanese-psa-9",
      "raichu-bulbasaur-deck-japanese-psa-10",
      "shining-charizard-neo-destiny-psa-8",
      "squirtle-mcdonalds-japanese-psa-10",
    ]);
    for (const example of gradedPhotos) {
      expect(example.src, example.id).toMatch(/^\/cards\/graded\/[a-z0-9-]+\.webp$/);
      // Supplied by the owner: no photographer, licence or link is invented for them.
      expect(example.credit, example.id).toEqual({ kind: "owner" });
    }
    expect(JSON.stringify(productExamples)).not.toMatch(/baseball/i);
  });

  it("names the card, the language, the grading company and the grade in each graded alt text", () => {
    for (const example of gradedPhotos) {
      expect(example.alt, example.id).toMatch(/\b(Japanese|English)\b/);
      expect(example.alt, example.id).toMatch(/\bPSA\b/);
      expect(example.alt, example.id).toMatch(/\b(GEM MT 10|MINT 9|NM-MT 8)\b/);
      const grade = example.alt.match(/(\d+)\.$/)?.[1];
      expect(example.title, example.id).toContain(`PSA ${grade}`);
    }
  });

  it("reads each graded label as printed on the photo: year, card, number and grade", () => {
    // Copied from the labels in public/cards/graded/ (checked by eye).
    const labels: Record<string, readonly string[]> = {
      "shining-charizard-neo-destiny-psa-8": ["2002", "Shining Charizard", "Neo Destiny", "number 107", "NM-MT 8"],
      "squirtle-mcdonalds-japanese-psa-10": ["2002", "Japanese", "McDonald's", "Squirtle", "number 007", "GEM MT 10"],
      "ditto-phantom-gate-promo-japanese-psa-9": ["2014", "Japanese", "Ditto", "Phantom Gate", "number 77", "MINT 9"],
      "raichu-bulbasaur-deck-japanese-psa-10": ["1999", "Japanese", "Raichu", "Bulbasaur deck", "number 3,", "GEM MT 10"],
      "bulbasaur-bulbasaur-deck-japanese-psa-10": ["1999", "Japanese", "Bulbasaur", "Bulbasaur deck", "number 18", "GEM MT 10"],
    };
    for (const example of gradedPhotos) {
      const expected = labels[example.id];
      expect(expected, example.id).toBeDefined();
      for (const part of expected ?? []) expect(example.alt, example.id).toContain(part);
    }
  });

  it("never mentions a price or a sale", () => {
    for (const example of productExamples) {
      expect(`${example.title} ${example.alt}`, example.id).not.toMatch(/\$|price|for sale|buy now/i);
    }
  });

  it("uses the owner's four square sealed product photos, one of each kind of product", () => {
    expect(sealedPhotos.map((example) => example.id)).toEqual([
      "booster-packs",
      "booster-bundles",
      "build-and-battle-boxes",
      "booster-display-box",
    ]);
    for (const example of sealedPhotos) {
      expect(example.src, example.id).toMatch(/^\/products\/[a-z0-9-]+\.webp$/);
      expect([example.width, example.height], example.id).toEqual([800, 800]);
      // Supplied by the owner: no photographer, licence or link is invented for them.
      expect(example.credit, example.id).toEqual({ kind: "owner" });
      expect(example.alt, example.id).toMatch(/\bsealed\b/i);
    }
  });

  it("keeps a full credit on any Commons photo", () => {
    for (const example of productExamples) {
      const { credit } = example;
      if (!isCommonsCredit(credit)) continue;
      expect(credit.author, example.id).toBeTruthy();
      expect(credit.licence, example.id).toBeTruthy();
      expect(credit.sourceUrl, example.id).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });
});

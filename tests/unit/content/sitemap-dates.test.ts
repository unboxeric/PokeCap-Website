import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";

/**
 * The schedule's shows come from the database and change in the admin area,
 * so the sitemap gives it no last-changed date rather than one that is wrong.
 * (Next.js leaves the <lastmod> line out for an entry without a date.)
 */
describe("sitemap.xml dates", () => {
  const entries = sitemap();

  it("lists the schedule with no last-changed date", () => {
    const schedule = entries.find((entry) => new URL(entry.url).pathname === "/schedule");
    expect(schedule).toBeDefined();
    expect(schedule?.lastModified).toBeUndefined();
  });

  it("gives every other page a date", () => {
    for (const entry of entries) {
      if (new URL(entry.url).pathname === "/schedule") continue;
      expect(entry.lastModified, entry.url).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

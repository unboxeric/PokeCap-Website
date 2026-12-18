import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import { describe, expect, it } from "vitest";
import { pictureCacheHeaderRules } from "@/lib/observability/picture-cache-headers";
import nextConfig from "../../next.config";

/** The header rules next.config.ts hands to Next.js, as `next build`, `next start` or `next dev` sees them. */
async function headerRules(phase: string) {
  const config = await nextConfig(phase);
  return (await config.headers?.()) ?? [];
}

const PICTURE_RULES = pictureCacheHeaderRules({ isDev: false });

describe("the headers next.config.ts sends", () => {
  it.each([PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER])(
    "lets browsers keep the pictures in public/, after the security headers (%s)",
    async (phase) => {
      const rules = await headerRules(phase);
      expect(rules[0]?.source).toBe("/:path*");
      expect(rules.slice(-PICTURE_RULES.length)).toEqual(PICTURE_RULES);
    },
  );

  it("keeps the security headers and adds no picture rule under `next dev`", async () => {
    const rules = await headerRules(PHASE_DEVELOPMENT_SERVER);
    expect(rules[0]?.source).toBe("/:path*");
    const pictureSources = new Set(PICTURE_RULES.map((rule) => rule.source));
    expect(rules.filter((rule) => pictureSources.has(rule.source))).toEqual([]);
  });
});

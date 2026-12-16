import { afterEach, describe, expect, it, vi } from "vitest";
import { getMediaLog } from "@/lib/admin/media-log";
import type { AdminSession } from "@/lib/auth/session";

// A saved manifest that has fallen behind: it knows of no files at all.
vi.mock("@/data/media-manifest.json", () => ({
  default: { version: 1, folders: ["media", "cards", "products"], files: {}, usage: { wholeList: {}, named: {} } },
}));

const ADMIN: AdminSession = { userId: "test_admin", isAuthenticated: true, role: "admin", isAdmin: true };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("a saved manifest that is out of date", () => {
  it("is trusted as it is on a deployed server, so the missing files show up as flagged", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const log = await getMediaLog(ADMIN);
    expect(log.checkedFrom).toBe("manifest");
    expect(log.manifestOutOfDate).toBe(false);
    expect(log.totals.missingFiles).toBeGreaterThan(0);
  });

  it("is replaced by a fresh reading of the disk under next dev, and the page is told so", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const log = await getMediaLog(ADMIN);
    expect(log.checkedFrom).toBe("live");
    expect(log.manifestOutOfDate).toBe(true);
    expect(log.totals.missingFiles).toBe(0);
    expect(log.unlisted).toEqual([]);
  });
});

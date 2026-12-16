import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cardEntries,
  getMediaLog,
  mediaEntries,
  pagesFromManifest,
  productEntries,
  readManifest,
  showcaseEntries,
  sortRoutes,
} from "@/lib/admin/media-log";
import type { AdminSession } from "@/lib/auth/session";
import {
  MANIFEST_PATH,
  buildManifest,
  buildUsageIndex,
  serializeManifest,
  sortRoutes as scriptSortRoutes,
} from "../../../scripts/media/manifest.mjs";

const ROOT = process.cwd();
const ADMIN: AdminSession = { userId: "test_admin", isAuthenticated: true, role: "admin", isAdmin: true };

async function committedManifest(): Promise<unknown> {
  return JSON.parse(await readFile(path.join(ROOT, MANIFEST_PATH), "utf8"));
}

/** Every .ts/.tsx/.mts file under src/, with its code, the way the script reads them. */
async function sourcesUnder(dir: string, out = new Map<string, string>()): Promise<Map<string, string>> {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith(".") || item.name === "node_modules") continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) await sourcesUnder(full, out);
    else if (/\.(ts|tsx|mts)$/.test(item.name)) out.set(full, await readFile(full, "utf8"));
  }
  return out;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the committed media manifest", () => {
  it("is up to date (if this fails, run: node scripts/media/manifest.mjs)", async () => {
    const fresh = await buildManifest(ROOT);
    expect(await committedManifest()).toEqual(JSON.parse(serializeManifest(fresh)));
  });

  it("is in the shape the admin page reads, with safe paths only", async () => {
    const manifest = readManifest(await committedManifest());
    expect(manifest).not.toBeNull();
    expect(manifest!.files.size).toBeGreaterThan(0);
    for (const file of manifest!.files.keys()) expect(file).toMatch(/^\/(media|cards|products)\/[^\\]+$/);
  });

  it("gives the same 'Used on' for every real entry as reading the code directly", async () => {
    const manifest = readManifest(await committedManifest())!;
    const srcDir = path.join(ROOT, "src");
    const index = buildUsageIndex(srcDir, await sourcesUnder(srcDir));
    const defaults = {
      photo: "src/data/media.ts",
      video: "src/data/media.ts",
      card: "src/data/card-examples.ts",
      product: "src/data/product-examples.ts",
    } as const;
    const real = [...mediaEntries(), ...cardEntries(), ...showcaseEntries(), ...productEntries().entries];
    expect(real.length).toBeGreaterThan(0);
    for (const entry of real) {
      const dataFile = entry.dataFile ?? defaults[entry.kind];
      const names = [entry.id, ...entry.files.map((file) => file.path)];
      expect(pagesFromManifest(manifest, dataFile, names), entry.key).toEqual(
        index.pagesFor(path.join(ROOT, dataFile), names),
      );
    }
  });

  it("passes the script's own --check", async () => {
    const { stdout } = await promisify(execFile)(process.execPath, ["scripts/media/manifest.mjs", "--check"], {
      cwd: ROOT,
    });
    expect(stdout).toContain("up to date");
  });
});

describe("running the script", () => {
  it("is part of every npm build, so Vercel makes a fresh manifest", async () => {
    const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.prebuild).toContain("scripts/media/manifest.mjs");
  });

  it("still runs when the project is reached through a symlinked folder", async () => {
    // Node gives the module its real path; a plain path comparison would skip main() here,
    // write nothing, and let `--check` pass without checking.
    const dir = await mkdtemp(path.join(tmpdir(), "pokecap-link-"));
    const link = path.join(dir, "project");
    try {
      await symlink(ROOT, link, "dir");
      const result = await promisify(execFile)(process.execPath, [
        path.join(link, "scripts/media/manifest.mjs"),
        "--check",
      ]).catch((error: { stdout?: string }) => ({ stdout: error.stdout ?? "" }));
      expect(result.stdout).toMatch(/is (up to|out of) date/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("getMediaLog on a server with no public/ or src/ (as on Vercel)", () => {
  it("still checks every file and works out 'Used on', from the manifest alone", async () => {
    const empty = await mkdtemp(path.join(tmpdir(), "pokecap-no-files-"));
    vi.spyOn(process, "cwd").mockReturnValue(empty);
    try {
      const log = await getMediaLog(ADMIN);
      expect(log.checkedFrom).toBe("manifest");
      expect(log.filesChecked).toBe(true);
      expect(log.manifestOutOfDate).toBe(false);
      expect(log.totals.missingFiles).toBe(0);
      expect(log.totals.bytes).toBeGreaterThan(0);
      expect(log.unlisted).toEqual([]);
      for (const entry of log.entries) {
        expect(entry.pages, entry.key).not.toBeNull();
        expect(
          entry.files.every((file) => file.exists === true && (file.bytes ?? 0) > 0),
          entry.key,
        ).toBe(true);
        expect(entry.width && entry.height, entry.key).toBeTruthy();
      }
    } finally {
      await rm(empty, { recursive: true, force: true });
    }
  });

  it("never reads the disk outside next dev", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const log = await getMediaLog(ADMIN);
    expect(log.checkedFrom).toBe("manifest");
  });
});

describe("readManifest", () => {
  const good = () => ({
    version: 1,
    folders: ["media", "cards", "products"],
    files: { "/cards/a.webp": { bytes: 10, width: 600, height: 825 }, "/media/videos/a.mp4": { bytes: 5 } },
    usage: { wholeList: { "src/data/media.ts": ["/about"] }, named: { a: ["Every page", "/"] } },
  });

  it("reads a good manifest", () => {
    const manifest = readManifest(good());
    expect(manifest?.files.get("/cards/a.webp")).toEqual({ bytes: 10, width: 600, height: 825 });
    expect(manifest?.files.get("/media/videos/a.mp4")).toEqual({ bytes: 5, width: null, height: null });
  });

  it("refuses anything else rather than trusting it", () => {
    const broken: unknown[] = [
      null,
      "nope",
      { ...good(), version: 2 },
      { ...good(), files: { "/../.env": { bytes: 1 } } },
      { ...good(), files: { "//evil.example/a.webp": { bytes: 1 } } },
      { ...good(), files: { "/secret/a.webp": { bytes: 1 } } },
      { ...good(), files: { "/cards/a.webp": { bytes: -1 } } },
      { ...good(), files: { "/cards/a.webp": { bytes: "10" } } },
      { ...good(), usage: { wholeList: {}, named: { a: ["javascript:alert(1)"] } } },
      { ...good(), usage: { wholeList: { x: "/about" }, named: {} } },
      { ...good(), usage: { named: {} } },
    ];
    for (const value of broken) expect(readManifest(value), JSON.stringify(value)).toBeNull();
  });
});

describe("pagesFromManifest", () => {
  it("adds the pages that show the whole list to the pages that name the item", () => {
    const manifest = readManifest({
      version: 1,
      files: {},
      usage: {
        wholeList: { "src/data/media.ts": ["/credits"] },
        named: { a: ["/sell", "/"], "/media/photos/a.webp": ["Every page"] },
      },
    })!;
    expect(pagesFromManifest(manifest, "src/data/media.ts", ["a", "/media/photos/a.webp"])).toEqual([
      "Every page",
      "/",
      "/credits",
      "/sell",
    ]);
    expect(pagesFromManifest(manifest, "src/data/other.ts", ["unknown"])).toEqual([]);
  });

  it("sorts pages the same way as the script", () => {
    const routes = ["/sell", "Every page under /guides", "/", "/about", "Every page"];
    expect(sortRoutes([...routes])).toEqual(scriptSortRoutes([...routes]));
  });
});

describe("buildManifest", () => {
  it("lists every media file with its size, and keeps only names some page uses", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "pokecap-manifest-"));
    const write = async (file: string, body: string | Uint8Array) => {
      const { mkdir, writeFile } = await import("node:fs/promises");
      await mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await writeFile(path.join(root, file), body);
    };
    try {
      await write("public/media/photos/a.webp", "12345");
      await write("public/cards/c.webp", "1");
      await write("public/other/ignored.png", "1");
      await write(
        "src/data/media.ts",
        `export const photos = [{ id: "a", src: "/media/photos/a.webp" }, { id: "b" }];`,
      );
      await write(
        "src/components/band.tsx",
        `import { photos } from "@/data/media";\nexport const B = () => photos.find((p) => p.id === "a");`,
      );
      await write("src/app/page.tsx", `import { B } from "@/components/band";\nexport default B;`);
      await write(
        "src/app/credits/page.tsx",
        `import { photos } from "../../data/media";\nexport default () => photos;`,
      );
      await write("src/app/admin/media/page.tsx", `const x = "b";`);

      const manifest = await buildManifest(root);
      expect(manifest.files).toEqual({ "/cards/c.webp": { bytes: 1 }, "/media/photos/a.webp": { bytes: 5 } });
      expect(manifest.usage.wholeList).toEqual({ "src/data/media.ts": ["/credits"] });
      // "b" is only named in the admin area, which is not the public site.
      expect(manifest.usage.named).toEqual({ a: ["/"] });
      expect(serializeManifest(manifest).endsWith("}\n")).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

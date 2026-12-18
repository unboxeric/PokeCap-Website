import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/*
 * The media list (src/data/media.ts: every scenery photo with its blurred
 * preview and credit) is only needed on the server. A Client Component (a
 * file that starts with "use client"), and every file it imports, is sent to
 * each visitor's browser, so none of them may import the list at run time.
 * Importing only its types is fine: types vanish when the code is built.
 *
 * Server Components look entries up with media-lookup.ts and hand Client
 * Components the entry itself (PhotoBand does this for BackgroundVideo).
 */

const SRC = path.join(process.cwd(), "src");
const MEDIA_LIST = path.join(SRC, "data", "media.ts");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx|mts)$/.test(name) && !name.endsWith(".d.ts") ? [full] : [];
  });
}

/** The code without comments, so an import written in a comment does not count. */
function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

/** `import ... from "x"`, `export ... from "x"`, `import "x"` and `import("x")`. */
const IMPORT = /\b(?:import|export)\s+(type\s+)?([^'";]*?)\bfrom\s*["']([^"']+)["']|\bimport\s+["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

/** True for `import type { A }` and for `import { type A, type B }`: nothing is loaded at run time. */
function typesOnly(typeKeyword: string | undefined, clause: string): boolean {
  if (typeKeyword) return true;
  const braces = /\{([^}]*)\}/.exec(clause);
  const outsideBraces = clause.replace(/\{[^}]*\}/, "").replace(/,/g, "").trim();
  if (!braces || outsideBraces) return false;
  const names = braces[1].split(",").map((name) => name.trim()).filter(Boolean);
  return names.length > 0 && names.every((name) => name.startsWith("type "));
}

function resolveImport(spec: string, from: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null; // a package from node_modules
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.mts`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

const runtimeImports = new Map<string, string[]>();
const clientModules: string[] = [];
for (const file of sourceFiles(SRC)) {
  const code = withoutComments(readFileSync(file, "utf8"));
  if (/^\s*["']use client["']/.test(code)) clientModules.push(file);
  const targets: string[] = [];
  for (const match of code.matchAll(IMPORT)) {
    if (match[3] !== undefined && typesOnly(match[1], match[2] ?? "")) continue;
    const target = resolveImport(match[3] ?? match[4] ?? match[5] ?? "", file);
    if (target) targets.push(target);
  }
  runtimeImports.set(file, targets);
}

/** For each file in the browser's code, the file that pulled it in (null for a "use client" file itself). */
function browserCode(): Map<string, string | null> {
  const pulledInBy = new Map<string, string | null>(clientModules.map((file) => [file, null]));
  const queue = [...clientModules];
  while (queue.length > 0) {
    const file = queue.shift()!;
    for (const target of runtimeImports.get(file) ?? []) {
      if (pulledInBy.has(target)) continue;
      pulledInBy.set(target, file);
      queue.push(target);
    }
  }
  return pulledInBy;
}

describe("the media list stays on the server", () => {
  it("finds the Client Components to check", () => {
    const names = clientModules.map((file) => path.relative(SRC, file));
    // Two that show media; if these are missing, the check below has nothing to look at.
    expect(names).toContain(path.join("components", "motion", "background-video.tsx"));
    expect(names).toContain(path.join("components", "motion", "lightbox.tsx"));
  });

  it("is not imported, directly or through another file, by any Client Component", () => {
    const pulledInBy = browserCode();
    const chain: string[] = [];
    let file: string | null | undefined = pulledInBy.has(MEDIA_LIST) ? MEDIA_LIST : null;
    while (file) {
      chain.unshift(path.relative(SRC, file));
      file = pulledInBy.get(file);
    }
    // Empty when the list stays on the server; otherwise how it reaches the browser, from the "use client" file on.
    expect(chain.join(" -> ")).toBe("");
  });
});

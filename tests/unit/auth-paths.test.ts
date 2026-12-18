import { describe, expect, it } from "vitest";
import { ADMIN_HOME, returnPathFrom, safeReturnPath } from "@/lib/auth/paths";

describe("safeReturnPath", () => {
  it("keeps a path inside the admin area", () => {
    expect(safeReturnPath("/admin/schedule")).toBe("/admin/schedule");
  });

  it.each([
    ["an absolute URL", "https://evil.example/admin"],
    ["a protocol-relative URL", "//evil.example/admin"],
    ["a backslash trick", "/\\evil.example"],
    ["something that is not a path", "admin"],
    ["an empty value", ""],
    ["a tab trick", "/\t/evil.example"],
    ["a line-feed trick", "/\n/evil.example"],
    ["a carriage-return trick", "/\r/evil.example"],
    ["a space trick", "/ /evil.example"],
  ])("falls back to the admin home for %s", (_name, value) => {
    expect(safeReturnPath(value)).toBe(ADMIN_HOME);
  });
});

describe("returnPathFrom", () => {
  it("reads a single value and ignores anything else", () => {
    expect(returnPathFrom("/admin/messages")).toBe("/admin/messages");
    expect(returnPathFrom(undefined)).toBe(ADMIN_HOME);
    expect(returnPathFrom(["/admin/messages", "/admin"])).toBe("/admin/messages");
  });
});

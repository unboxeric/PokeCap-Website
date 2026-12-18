import { describe, expect, it } from "vitest";
import { formatMoney, slugify } from "@/lib/utils";

describe("utils", () => {
  it("formats minor units as money", () => {
    expect(formatMoney(1999, "USD", "en-US")).toBe("$19.99");
  });

  it("slugifies names", () => {
    expect(slugify("Charizard ex  223/197")).toBe("charizard-ex-223-197");
  });
});

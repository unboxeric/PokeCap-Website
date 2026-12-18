import { describe, expect, it } from "vitest";
import { replyMailto, safeHttpsHref } from "@/lib/admin/links";
import { NOTICES, noticeFor } from "@/lib/admin/notices";
import { PAGE_SIZE, firstValue, listHref, pageCountFor, paginate, parsePage } from "@/lib/admin/paging";
import { cleanLine, cleanText, hasHiddenInLine, hasHiddenInText, previewOf } from "@/lib/admin/text";

/**
 * What the admin area does with untrusted text: links a visitor supplied,
 * "reply by email" links, notices named in the address bar, and page numbers.
 */

describe("a link a visitor supplied", () => {
  it("is made clickable only when it is a plain https address", () => {
    expect(safeHttpsHref("https://example.com/album")).toBe("https://example.com/album");
    expect(safeHttpsHref("  https://example.com/album?id=1#top  ")).toBe("https://example.com/album?id=1#top");
  });

  it.each([
    ["nothing stored", null],
    ["nothing stored (undefined)", undefined],
    ["an empty value", ""],
    ["blank space", "   "],
    ["plain http", "http://example.com/not-a-secure-link"],
    ["a script address", "javascript:alert(1)"],
    ["a script address dressed up as a link", "javascript://example.com/%0Aalert(1)"],
    ["a script address in mixed case", "JaVaScRiPt:alert(1)"],
    ["a script address after a space", " javascript:alert(1)"],
    ["a script address split by a tab", "java\tscript:alert(1)"],
    ["a script address split by a line break", "java\nscript:alert(1)"],
    ["a data address", "data:text/html,<script>alert(1)</script>"],
    ["a vbscript address", "vbscript:msgbox(1)"],
    ["a file address", "file:///etc/passwd"],
    ["a blob address", "blob:https://example.com/123"],
    ["a protocol-relative address", "//example.com/album"],
    ["a path on this site", "/admin/messages"],
    ["an address without a scheme", "example.com/album"],
    ["sign-in details in the address", "https://user:secret@example.com/"],
    ["a user name in the address", "https://example.com@evil.example/"],
    ["two links", "https://example.com https://evil.example"],
    ["a link with a line break in it", "https://example.com/\nhttps://evil.example"],
    ["a machine name with no dot", "https://localhost/"],
    ["only the scheme", "https://"],
    ["words", "ask me for photos"],
  ])("shows %s as text, not as a link", (_what, value) => {
    expect(safeHttpsHref(value)).toBeNull();
  });

  it("only ever returns an address that starts with https://", () => {
    const tried = [
      "HTTPS://EXAMPLE.COM/A",
      "https:example.com",
      "https:/example.com",
      "https://example.com\\@evil.example/",
      "https://example.com/<script>",
      'https://example.com/"onmouseover="alert(1)',
    ];
    for (const value of tried) {
      const href = safeHttpsHref(value);
      if (href === null) continue;
      expect(href, value).toMatch(/^https:\/\/[^\s"<>]+$/);
      expect(new URL(href).username).toBe("");
    }
  });

  it("escapes quotes and angle brackets, so the address cannot break out of the link", () => {
    const href = safeHttpsHref('https://example.com/a"b<c>d');
    expect(href).not.toBeNull();
    expect(href).not.toMatch(/["<>]/);
  });
});

describe("the 'reply by email' link", () => {
  const SUBJECT = "Your sell request to PokeCap";

  it("is addressed to the stored address, with our own subject and no body", () => {
    expect(replyMailto("seller01@example.com", SUBJECT)).toBe(
      "mailto:seller01@example.com?subject=Your%20sell%20request%20to%20PokeCap",
    );
  });

  it("accepts everyday addresses: dots, plus tags, apostrophes, subdomains, capitals", () => {
    expect(replyMailto("first.last+cards@mail.example.co.uk", SUBJECT)).toMatch(
      /^mailto:first\.last%2Bcards@mail\.example\.co\.uk\?subject=/,
    );
    expect(replyMailto("  Seller@Example.COM ", SUBJECT)).toMatch(/^mailto:Seller@example\.com\?subject=/);
    expect(replyMailto("o'neil@example.com", SUBJECT)).not.toBeNull();
  });

  it.each([
    ["nothing stored", null],
    ["an empty value", ""],
    ["a second recipient after a comma", "a@example.com,b@evil.example"],
    ["a second recipient after a semicolon", "a@example.com;b@evil.example"],
    ["a cc smuggled in after a question mark", "a@example.com?cc=b@evil.example"],
    ["a bcc smuggled in after an ampersand", "a@example.com&bcc=b@evil.example"],
    ["a body smuggled in", "a@example.com?body=Send%20money"],
    ["a subject smuggled in", "a@example.com?subject=Urgent"],
    ["a percent-encoded line break and header", "a%0D%0ABcc:b@evil.example@example.com"],
    ["a real line break and header", "a@example.com\r\nBcc: b@evil.example"],
    ["a line break inside the address", "a\n@example.com"],
    ["a space inside the address", "a b@example.com"],
    ["a display name", "Evil <a@example.com>"],
    ["a quoted local part", '"a b"@example.com'],
    ["a script address", "javascript:alert(1)//@example.com"],
    ["an address with no domain ending", "a@localhost"],
    ["an address with no at sign", "example.com"],
    ["two at signs", "a@b@example.com"],
    ["a domain that starts with a dash", "a@-example.com"],
    ["an IP address in brackets", "a@[127.0.0.1]"],
    ["a slash in the address", "a/b@example.com"],
    ["a hash in the address", "a#b@example.com"],
  ])("gives no link for %s (the page shows the address as text instead)", (_what, value) => {
    expect(replyMailto(value, SUBJECT)).toBeNull();
  });

  it("always has exactly one recipient, one subject and nothing else", () => {
    const tried = ["seller@example.com", "a.b+c@example.org", "x_y'z@sub.example.net", "UPPER@EXAMPLE.COM"];
    for (const address of tried) {
      const link = replyMailto(address, SUBJECT);
      expect(link).not.toBeNull();
      const [recipient, query, ...rest] = link!.slice("mailto:".length).split("?");
      expect(rest).toEqual([]);
      expect(recipient).not.toMatch(/[,;&?%\s](?!2B)/);
      expect(recipient!.split("@")).toHaveLength(2);
      expect([...new URLSearchParams(query).keys()]).toEqual(["subject"]);
      expect(new URLSearchParams(query).get("subject")).toBe(SUBJECT);
    }
  });

  it("encodes the subject, so even odd wording of our own cannot add a header or a body", () => {
    const link = replyMailto("seller@example.com", "Cards & more?\r\nBcc: x@evil.example&body=hello");
    expect(link).not.toBeNull();
    const query = link!.split("?")[1]!;
    expect(link!.split("?")).toHaveLength(2);
    expect(query).not.toMatch(/[\r\n &]/);
    expect([...new URLSearchParams(query).keys()]).toEqual(["subject"]);
  });
});

describe("cleaning what the owner types", () => {
  it("trims a one-line answer and composes accents", () => {
    expect(cleanLine("  Café  ")).toBe("Café");
  });

  it("stores browser line breaks as plain ones and trims both ends", () => {
    expect(cleanText("\r\n one\r\ntwo\rthree \r\n")).toBe("one\ntwo\nthree");
  });

  it("spots line breaks, control characters and direction marks in a one-line answer", () => {
    for (const hidden of ["\n", "\r", "\t", "\u0000", "\u001B", "\u007F", "\u0085", " ", " ", "‮", "⁦"]) {
      expect(hasHiddenInLine(`a${hidden}b`), JSON.stringify(hidden)).toBe(true);
    }
    expect(hasHiddenInLine("Ottawa card show: 10am to 4pm (free!) é 日本")).toBe(false);
  });

  it("allows line breaks and tabs in longer text, and no other control character", () => {
    expect(hasHiddenInText("one\n\ttwo")).toBe(false);
    for (const hidden of ["\u0000", "\u0008", "\u001B", "\u007F", "\u0085"]) {
      expect(hasHiddenInText(`a${hidden}b`), JSON.stringify(hidden)).toBe(true);
    }
  });
});

describe("the preview of a message in a list row", () => {
  it("puts a message on one line", () => {
    expect(previewOf("Hello,\r\n\r\n  do you buy\tJapanese cards?  ")).toBe("Hello, do you buy Japanese cards?");
  });

  it("leaves a short message whole", () => {
    expect(previewOf("Is there parking?")).toBe("Is there parking?");
    expect(previewOf("x".repeat(110))).toBe("x".repeat(110));
  });

  it("cuts a long message short and says so with an ellipsis", () => {
    const preview = previewOf("word ".repeat(100));
    expect(preview.length).toBeLessThanOrEqual(111);
    expect(preview.endsWith("…")).toBe(true);
    expect(preview).not.toMatch(/\s…$/);
    expect(previewOf("abcdefghij", 4)).toBe("abcd…");
  });

  it("shows nothing for an empty or blank message", () => {
    expect(previewOf("")).toBe("");
    expect(previewOf(" \n\t ")).toBe("");
  });
});

describe("the notice named in the address", () => {
  it("shows our own words for a code we know", () => {
    expect(noticeFor("event-deleted")).toEqual(NOTICES["event-deleted"]);
    expect(noticeFor(["sell-deleted", "event-deleted"])).toEqual(NOTICES["sell-deleted"]);
  });

  it.each([
    undefined,
    "",
    "nope",
    "Event-Deleted",
    "event-deleted ",
    "<script>alert(1)</script>",
    "toString",
    "constructor",
    "__proto__",
    "hasOwnProperty",
  ])("shows nothing for %j, so text typed into the address bar never reaches the page", (code) => {
    expect(noticeFor(code)).toBeNull();
  });

  it("shows nothing for an empty list", () => {
    expect(noticeFor([])).toBeNull();
  });

  it("has a short sentence for every code", () => {
    for (const notice of Object.values(NOTICES)) {
      expect(notice.message.length).toBeGreaterThan(10);
      expect(["success", "info"]).toContain(notice.tone);
    }
  });
});

describe("page numbers from the address", () => {
  it("reads a whole number of 1 or more", () => {
    expect(parsePage("1")).toBe(1);
    expect(parsePage("3")).toBe(3);
    expect(parsePage("007")).toBe(7);
    expect(parsePage(["4", "9"])).toBe(4);
  });

  it.each([undefined, "", "0", "-1", "1.5", "1e3", "abc", "2 ", " 2", "2;drop", "٣", "0x10", "NaN", "Infinity"])(
    "falls back to page 1 for %j",
    (value) => {
      expect(parsePage(value)).toBe(1);
    },
  );

  it("caps absurd page numbers", () => {
    expect(parsePage("99999")).toBe(10_000);
    expect(parsePage("100000")).toBe(1);
    expect(parsePage("9".repeat(400))).toBe(1);
  });

  it("takes the first value when one is given several times", () => {
    expect(firstValue(["a", "b"])).toBe("a");
    expect(firstValue("a")).toBe("a");
    expect(firstValue(undefined)).toBeUndefined();
    expect(firstValue([])).toBeUndefined();
  });

  it("works out how many pages a list needs, never fewer than one", () => {
    expect(PAGE_SIZE).toBe(20);
    expect(pageCountFor(0)).toBe(1);
    expect(pageCountFor(1)).toBe(1);
    expect(pageCountFor(20)).toBe(1);
    expect(pageCountFor(21)).toBe(2);
    expect(pageCountFor(30)).toBe(2);
    expect(pageCountFor(7, 3)).toBe(3);
  });

  it("cuts one page out of a list", () => {
    const rows = Array.from({ length: 30 }, (_, index) => index + 1);
    expect(paginate(rows, 1)).toEqual({ rows: rows.slice(0, 20), total: 30, page: 1, pageCount: 2 });
    expect(paginate(rows, 2)).toEqual({ rows: rows.slice(20), total: 30, page: 2, pageCount: 2 });
  });

  it("shows the last page when asked for one past the end, instead of an empty page", () => {
    const rows = Array.from({ length: 30 }, (_, index) => index + 1);
    expect(paginate(rows, 99)).toMatchObject({ page: 2, rows: rows.slice(20) });
    expect(paginate([], 5)).toEqual({ rows: [], total: 0, page: 1, pageCount: 1 });
  });

  it("builds a list address with only the settings that differ from the default", () => {
    expect(listHref("/admin/messages", {})).toBe("/admin/messages");
    expect(listHref("/admin/messages", { page: 1, status: null })).toBe("/admin/messages");
    expect(listHref("/admin/messages", { page: 3 })).toBe("/admin/messages?page=3");
    expect(listHref("/admin/sell-requests", { status: "offer_sent", page: 2 })).toBe(
      "/admin/sell-requests?status=offer_sent&page=2",
    );
  });

  it("encodes a status, so nothing typed into the address can add settings of its own", () => {
    expect(listHref("/admin/messages", { status: "new&page=9#x" })).toBe("/admin/messages?status=new%26page%3D9%23x");
  });
});

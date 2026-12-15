import { describe, expect, it } from "vitest";
import { COLLECTION_TYPES, CONTACT_TOPICS, PAYOUT_OPTIONS } from "@/lib/forms/options";
import {
  CONTACT_FIELDS,
  SELL_FIELDS,
  contactSchema,
  fieldProblems,
  normaliseHttpsUrl,
  sellSchema,
  validateForm,
} from "@/lib/forms/schemas";
import { columnLimit, hasLaterConstraintOn } from "./database-limits";

const validContact = {
  name: "Ash Ketchum",
  email: "ash@example.com",
  topic: CONTACT_TOPICS[0].value,
  message: "Hello, I have a question about the next show.",
};

const validSell = {
  name: "Misty Waterflower",
  email: "misty@example.com",
  collection_type: COLLECTION_TYPES[0].value,
  estimated_count: "250",
  description: "A binder of cards from the late nineties, mostly lightly played.",
  photo_link: "",
  preferred_payout: PAYOUT_OPTIONS[0]!.value,
};

function contact(overrides: Record<string, string> = {}) {
  return validateForm(contactSchema, { ...validContact, ...overrides });
}

function sell(overrides: Record<string, string> = {}) {
  return validateForm(sellSchema, { ...validSell, ...overrides });
}

/** The clean data of a submit that must have passed. */
function accepted<Data>(result: { success: true; data: Data } | { success: false; fieldErrors: Record<string, string> }) {
  if (!result.success) throw new Error(`Expected the form to pass, got: ${JSON.stringify(result.fieldErrors)}`);
  return result.data;
}

/** The message shown under one field of a submit that must have failed. */
function problem(
  result: { success: true; data: unknown } | { success: false; fieldErrors: Record<string, string> },
  field: string,
): string {
  if (result.success) throw new Error(`Expected "${field}" to be refused, but the form passed`);
  const message = result.fieldErrors[field];
  if (!message) throw new Error(`Expected a message for "${field}", got: ${JSON.stringify(result.fieldErrors)}`);
  return message;
}

function emailOfLength(length: number): string {
  const domain = "@example.com";
  return "a".repeat(length - domain.length) + domain;
}

describe("the forms accept a complete, ordinary submission", () => {
  it("passes a filled-in contact form and hands back exactly its four fields", () => {
    expect(accepted(contact())).toEqual(validContact);
  });

  it("passes a filled-in sell form, with the count as a number and no photo link as null", () => {
    expect(accepted(sell())).toEqual({ ...validSell, estimated_count: 250, photo_link: null });
  });

  it("says nothing is wrong when asked for field problems on a good form", () => {
    expect(fieldProblems(contactSchema, validContact)).toBeNull();
    expect(fieldProblems(sellSchema, validSell)).toBeNull();
  });

  it("drops fields a visitor adds that the form never asked for", () => {
    const data = accepted(contact({ status: "done", admin_notes: "paid in full", id: "1" }));
    expect(Object.keys(data).sort()).toEqual([...CONTACT_FIELDS].sort());

    const sold = accepted(sell({ status: "completed", offer_cents: "999999", admin_notes: "x" }));
    expect(Object.keys(sold).sort()).toEqual([...SELL_FIELDS].sort());
  });
});

describe("an empty form", () => {
  const emptyOf = (fields: readonly string[]) => Object.fromEntries(fields.map((field) => [field, ""]));

  it("gives one message for every required contact field", () => {
    const problems = fieldProblems(contactSchema, emptyOf(CONTACT_FIELDS));
    expect(Object.keys(problems ?? {}).sort()).toEqual([...CONTACT_FIELDS].sort());
  });

  it("gives one message for every sell field except the optional photo link", () => {
    const problems = fieldProblems(sellSchema, emptyOf(SELL_FIELDS));
    const required = SELL_FIELDS.filter((field) => field !== "photo_link");
    expect(Object.keys(problems ?? {}).sort()).toEqual([...required].sort());
  });

  it("treats a field that was not sent at all like an empty one", () => {
    const problems = fieldProblems(contactSchema, {});
    expect(Object.keys(problems ?? {}).sort()).toEqual([...CONTACT_FIELDS].sort());
    expect(problems?.name).toBe("Enter your name.");
  });

  it("refuses answers made only of spaces", () => {
    expect(problem(contact({ name: "   " }), "name")).toBe("Enter your name.");
    expect(problem(contact({ message: " \n\t " }), "message")).toBe("Enter your message.");
    expect(problem(sell({ description: "\r\n\r\n" }), "description")).toBe("Tell us a little about what you have.");
  });
});

describe("limits match the database CHECK constraints", () => {
  const db = {
    contactName: columnLimit("contact_messages", "name"),
    contactEmail: columnLimit("contact_messages", "email"),
    contactTopic: columnLimit("contact_messages", "topic"),
    contactMessage: columnLimit("contact_messages", "message"),
    sellName: columnLimit("sell_submissions", "name"),
    sellEmail: columnLimit("sell_submissions", "email"),
    sellType: columnLimit("sell_submissions", "collection_type"),
    sellCount: columnLimit("sell_submissions", "estimated_count"),
    sellDescription: columnLimit("sell_submissions", "description"),
    sellPhotoLinks: columnLimit("sell_submissions", "photo_links"),
    sellPayout: columnLimit("sell_submissions", "preferred_payout"),
  };

  it("reads the limits from the migrations, and no later migration changes them", () => {
    expect(db.contactMessage).toEqual({ min: 1, max: 4000 });
    for (const [table, column] of [
      ["contact_messages", "name"],
      ["contact_messages", "email"],
      ["contact_messages", "topic"],
      ["contact_messages", "message"],
      ["sell_submissions", "name"],
      ["sell_submissions", "email"],
      ["sell_submissions", "collection_type"],
      ["sell_submissions", "estimated_count"],
      ["sell_submissions", "description"],
      ["sell_submissions", "photo_links"],
      ["sell_submissions", "preferred_payout"],
    ] as const) {
      expect(hasLaterConstraintOn(table, column), `${table}.${column}`).toBe(false);
    }
    // The check above can tell: this column did get a constraint in a later migration.
    expect(hasLaterConstraintOn("sell_submissions", "admin_notes")).toBe(true);
  });

  it("accepts a name of exactly the longest length the database stores and refuses one character more", () => {
    expect(accepted(contact({ name: "n".repeat(db.contactName.max) })).name).toHaveLength(db.contactName.max);
    expect(problem(contact({ name: "n".repeat(db.contactName.max + 1) }), "name")).toContain(String(db.contactName.max));

    expect(accepted(sell({ name: "n".repeat(db.sellName.max) })).name).toHaveLength(db.sellName.max);
    expect(problem(sell({ name: "n".repeat(db.sellName.max + 1) }), "name")).toContain(String(db.sellName.max));
  });

  it("measures a name after trimming, so spaces around a longest-allowed name do not count", () => {
    const padded = `   ${"n".repeat(db.contactName.max)}   `;
    expect(accepted(contact({ name: padded })).name).toHaveLength(db.contactName.max);
  });

  it("accepts an email address of exactly the longest length and refuses one character more", () => {
    expect(accepted(contact({ email: emailOfLength(db.contactEmail.max) })).email).toHaveLength(db.contactEmail.max);
    expect(problem(contact({ email: emailOfLength(db.contactEmail.max + 1) }), "email")).toContain(
      String(db.contactEmail.max),
    );

    expect(accepted(sell({ email: emailOfLength(db.sellEmail.max) })).email).toHaveLength(db.sellEmail.max);
    expect(problem(sell({ email: emailOfLength(db.sellEmail.max + 1) }), "email")).toContain(String(db.sellEmail.max));
  });

  it("accepts a message of exactly the longest length and refuses one character more", () => {
    const { max } = db.contactMessage;
    expect(accepted(contact({ message: "m".repeat(max) })).message).toHaveLength(max);
    expect(problem(contact({ message: "m".repeat(max + 1) }), "message")).toContain(max.toLocaleString("en-US"));
  });

  it("accepts a description of exactly the longest length and refuses one character more", () => {
    const { max } = db.sellDescription;
    expect(accepted(sell({ description: "d".repeat(max) })).description).toHaveLength(max);
    expect(problem(sell({ description: "d".repeat(max + 1) }), "description")).toContain(max.toLocaleString("en-US"));
  });

  it("counts a browser line break (CR LF) as the one character the database will store", () => {
    const { max } = db.contactMessage;
    // max characters once every CR LF has become LF, but max + 100 as the browser sends it.
    const asSent = "line\r\n".repeat(100) + "m".repeat(max - 500);
    expect(asSent.length).toBe(max + 100);
    expect(accepted(contact({ message: asSent })).message).toHaveLength(max);
  });

  it("accepts a card count at both ends of the database range and refuses the numbers just outside it", () => {
    const { min, max } = db.sellCount;
    expect(accepted(sell({ estimated_count: String(min) })).estimated_count).toBe(min);
    expect(accepted(sell({ estimated_count: String(max) })).estimated_count).toBe(max);
    expect(problem(sell({ estimated_count: String(min - 1) }), "estimated_count")).toBe("Enter a number of 1 or more.");
    expect(problem(sell({ estimated_count: String(max + 1) }), "estimated_count")).toBe(
      "Enter a number of 1,000,000 or fewer.",
    );
  });

  it("accepts a photo link of exactly the longest length and refuses one character more", () => {
    const { max } = db.sellPhotoLinks;
    const start = "https://photos.example.com/";
    const longest = start + "a".repeat(max - start.length);
    expect(accepted(sell({ photo_link: longest })).photo_link).toBe(longest);
    expect(problem(sell({ photo_link: `${longest}a` }), "photo_link")).toContain(String(max));
  });

  it("never stores a photo link longer than the column, even when tidying the link makes it longer", () => {
    const { max } = db.sellPhotoLinks;
    // Fits as typed, but "https://" is added in front, which pushes it over.
    const noScheme = "photos.example.com/" + "a".repeat(max - "photos.example.com/".length);
    expect(noScheme).toHaveLength(max);
    expect(problem(sell({ photo_link: noScheme }), "photo_link")).toContain("https://");

    // Fits as typed, but each accented letter becomes six characters in a web address.
    const accented = "https://photos.example.com/" + "é".repeat(300);
    expect(accented.length).toBeLessThan(max);
    expect(problem(sell({ photo_link: accented }), "photo_link")).toContain("https://");
  });

  it("only offers choices whose stored key fits its database column", () => {
    for (const option of CONTACT_TOPICS) expect(option.value.length).toBeLessThanOrEqual(db.contactTopic.max);
    for (const option of COLLECTION_TYPES) expect(option.value.length).toBeLessThanOrEqual(db.sellType.max);
    for (const option of PAYOUT_OPTIONS) expect(option.value.length).toBeLessThanOrEqual(db.sellPayout.max);
  });
});

describe("name", () => {
  it("trims the spaces around a name", () => {
    expect(accepted(contact({ name: "  Ash Ketchum \n" })).name).toBe("Ash Ketchum");
  });

  it("keeps accents, apostrophes and non-Latin names as typed", () => {
    for (const name of ["Zoë O'Brien-Smith", "José Ángel", "山田 太郎", "Søren"]) {
      expect(accepted(contact({ name })).name).toBe(name);
    }
  });

  it("stores a name typed with combining accents in its composed form", () => {
    // "e" followed by a combining acute accent, as some keyboards send it.
    expect(accepted(contact({ name: "José" })).name).toBe("José");
  });

  it.each([
    ["a line break, as used to forge an email header", "Ash\r\nBcc: everyone@example.com"],
    ["a tab", "Ash\tKetchum"],
    ["a null character", "Ash\u0000Ketchum"],
    ["a right-to-left override, which can disguise what the text says", "Ash‮muhcte K"],
    ["a Unicode line separator", "Ash Ketchum"],
    ["a directional isolate", "Ash⁦Ketchum⁩"],
  ])("refuses a name containing %s", (_what, name) => {
    expect(problem(contact({ name }), "name")).toBe("Remove any line breaks or hidden characters and try again.");
    expect(problem(sell({ name }), "name")).toBe("Remove any line breaks or hidden characters and try again.");
  });
});

describe("email address", () => {
  it("trims and lower-cases the address, so one person always appears under one address", () => {
    expect(accepted(contact({ email: "  Ash.Ketchum@Example.COM " })).email).toBe("ash.ketchum@example.com");
    expect(accepted(sell({ email: "MISTY@EXAMPLE.COM" })).email).toBe("misty@example.com");
  });

  it("accepts plus addressing and subdomains", () => {
    expect(accepted(contact({ email: "ash+cards@mail.example.co.uk" })).email).toBe("ash+cards@mail.example.co.uk");
  });

  it.each([
    ["no @ sign", "ash.example.com"],
    ["nothing after the @", "ash@"],
    ["nothing before the @", "@example.com"],
    ["a domain with no dot", "ash@example"],
    ["a space inside", "ash ketchum@example.com"],
    ["two addresses", "ash@example.com, misty@example.com"],
    ["angle brackets and a display name", "Ash <ash@example.com>"],
    ["a line break followed by a forged header", "ash@example.com\r\nBcc: everyone@example.com"],
    ["a mailto: prefix", "mailto:ash@example.com"],
  ])("refuses an address with %s", (_what, email) => {
    expect(problem(contact({ email }), "email")).toBe("Enter an email address like name@example.com.");
  });

  it("asks for an address when the field is empty", () => {
    expect(problem(contact({ email: "  " }), "email")).toBe("Enter your email address.");
  });
});

describe("choices", () => {
  it("accepts every topic, collection type and payout choice the forms offer", () => {
    for (const option of CONTACT_TOPICS) expect(accepted(contact({ topic: option.value })).topic).toBe(option.value);
    for (const option of COLLECTION_TYPES) {
      expect(accepted(sell({ collection_type: option.value })).collection_type).toBe(option.value);
    }
    for (const option of PAYOUT_OPTIONS) {
      expect(accepted(sell({ preferred_payout: option.value })).preferred_payout).toBe(option.value);
    }
  });

  it("refuses a choice that is not on the list, including a label or a different letter case", () => {
    expect(problem(contact({ topic: "refund" }), "topic")).toBe("Choose what your message is about.");
    expect(problem(contact({ topic: CONTACT_TOPICS[0].label }), "topic")).toBe("Choose what your message is about.");
    expect(problem(contact({ topic: CONTACT_TOPICS[0].value.toUpperCase() }), "topic")).toBe(
      "Choose what your message is about.",
    );
    expect(problem(sell({ collection_type: "everything" }), "collection_type")).toBe(
      "Choose what you would like to sell.",
    );
    expect(problem(sell({ preferred_payout: "bitcoin" }), "preferred_payout")).toBe(
      "Choose how you would prefer to be paid.",
    );
  });
});

describe("message and description", () => {
  it("keeps line breaks and tabs, and stores browser line breaks as plain ones", () => {
    expect(accepted(contact({ message: "First line\r\nSecond line\rThird\n\tindented" })).message).toBe(
      "First line\nSecond line\nThird\n\tindented",
    );
  });

  it("trims blank lines and spaces from both ends but leaves the middle alone", () => {
    expect(accepted(sell({ description: "\n\n  Two binders.\n\n  One box.  \n" })).description).toBe(
      "Two binders.\n\n  One box.",
    );
  });

  it("keeps text that looks like HTML exactly as typed, to be shown later as plain text", () => {
    const message = '<script>alert("hi")</script> & <b>bold</b>';
    expect(accepted(contact({ message })).message).toBe(message);
  });

  it.each([
    ["a null character", "Hello\u0000there"],
    ["an escape character", "Hello\u001b[31mthere"],
    ["a backspace", "Hello\u0008there"],
    ["a C1 control character", "Hello\u0085there"],
  ])("refuses text containing %s", (_what, text) => {
    const expected = "This text contains hidden control characters. Remove them and try again.";
    expect(problem(contact({ message: text }), "message")).toBe(expected);
    expect(problem(sell({ description: text }), "description")).toBe(expected);
  });
});

describe("estimated number of cards", () => {
  it.each([
    ["250", 250],
    ["1,200", 1200],
    ["1 200", 1200],
    [" 75 ", 75],
    ["1,000,000", 1_000_000],
    ["0042", 42],
  ])("reads %j as %d", (typed, expected) => {
    expect(accepted(sell({ estimated_count: typed })).estimated_count).toBe(expected);
  });

  it.each([
    ["a decimal", "12.5"],
    ["a negative number", "-5"],
    ["words", "about fifty"],
    ["a number with a unit", "250 cards"],
    ["scientific notation", "1e3"],
    ["a plus sign", "+250"],
    ["a hexadecimal number", "0x10"],
    ["a number far too long to be real", "1".repeat(13)],
  ])("asks for a whole number when given %s", (_what, typed) => {
    expect(problem(sell({ estimated_count: typed }), "estimated_count")).toBe("Enter a whole number, like 250.");
  });

  it("refuses zero, written any way", () => {
    for (const typed of ["0", "000", "0,000"]) {
      expect(problem(sell({ estimated_count: typed }), "estimated_count")).toBe("Enter a number of 1 or more.");
    }
  });

  it("asks for a guess when the field is empty", () => {
    expect(problem(sell({ estimated_count: "  " }), "estimated_count")).toContain("A guess is fine");
  });
});

describe("photo link", () => {
  const LINK_MESSAGE = "Enter one link that starts with https://, like https://photos.example.com/my-album.";

  it("is optional: empty or blank is stored as no link", () => {
    expect(accepted(sell({ photo_link: "" })).photo_link).toBeNull();
    expect(accepted(sell({ photo_link: "   \n" })).photo_link).toBeNull();
  });

  it.each([
    ["https://photos.example.com/album/123", "https://photos.example.com/album/123"],
    ["  https://photos.example.com/album  ", "https://photos.example.com/album"],
    ["https://photos.example.com/a?share=abc&x=1#top", "https://photos.example.com/a?share=abc&x=1#top"],
    ["HTTPS://Photos.Example.COM/Album", "https://photos.example.com/Album"],
    ["https://photos.example.com", "https://photos.example.com/"],
    ["https://photos.example.com:8443/a", "https://photos.example.com:8443/a"],
  ])("accepts %j and stores %j", (typed, stored) => {
    expect(accepted(sell({ photo_link: typed })).photo_link).toBe(stored);
  });

  it("adds https:// to a link pasted without it", () => {
    expect(accepted(sell({ photo_link: "photos.example.com/my-album" })).photo_link).toBe(
      "https://photos.example.com/my-album",
    );
    expect(accepted(sell({ photo_link: "www.example.com" })).photo_link).toBe("https://www.example.com/");
  });

  it.each([
    ["an http link", "http://photos.example.com/album"],
    ["a javascript: link", "javascript:alert(document.cookie)"],
    ["a javascript: link dressed up with slashes", "javascript://photos.example.com/%0Aalert(1)"],
    ["a javascript: link in capitals", "JaVaScRiPt:alert(1)"],
    ["a data: link", "data:text/html,<script>alert(1)</script>"],
    ["a data: link with slashes", "data://text/html;base64,PHNjcmlwdD4="],
    ["a vbscript: link", "vbscript:msgbox(1)"],
    ["a file link", "file:///etc/passwd"],
    ["an ftp link", "ftp://photos.example.com/album"],
    ["a blob link", "blob:https://photos.example.com/1234"],
    ["a link with a user name and password", "https://ash:pikachu@photos.example.com/album"],
    ["a link with only a user name", "https://ash@photos.example.com/album"],
    ["a trusted name used as a user name in front of another site", "https://photos.example.com@evil.example/album"],
    ["a space in the middle", "https://photos.example.com/my album"],
    ["two links", "https://photos.example.com/a https://photos.example.com/b"],
    ["two links on two lines", "https://photos.example.com/a\nhttps://photos.example.com/b"],
    ["a tab hidden inside the scheme", "java\tscript:alert(1)"],
    ["a line break hidden inside the scheme", "https://photos.example.com/\r\njavascript:alert(1)"],
    ["a right-to-left override", "https://photos.example.com/‮gpj.exe"],
    ["a null character", "https://photos.example.com/\u0000"],
    ["a bare IPv4 address", "https://192.168.1.10/album"],
    ["an IPv4 address written as one number", "https://2130706433/"],
    ["an IPv4 address written in hexadecimal", "https://0x7f.0.0.1/"],
    ["an IPv6 address", "https://[::1]/album"],
    ["a local machine name", "https://localhost/album"],
    ["a single-word intranet name", "https://intranet/album"],
    ["a host name ending in a dot", "https://photos.example.com./album"],
    ["no host at all", "https:///album"],
    ["plain words", "ask me for photos"],
    ["a path on this site", "/admin"],
  ])("refuses %s", (_what, typed) => {
    expect(normaliseHttpsUrl(typed)).toBeNull();
    expect(problem(sell({ photo_link: typed }), "photo_link")).toBe(LINK_MESSAGE);
  });

  it("turns anything it does accept into a full https address with no sign-in details", () => {
    const tricky = [
      "//photos.example.com/album",
      "\\\\photos.example.com\\album",
      "https:\\\\photos.example.com\\album",
      "https:photos.example.com/album",
      "https:/photos.example.com/album",
      "photos.example.com:443/album",
      "user@photos.example.com/album",
      "javascript:alert(1)//photos.example.com",
      "photos.example.com/?next=javascript:alert(1)",
      "photos.example.com/#://",
    ];
    for (const typed of tricky) {
      const stored = normaliseHttpsUrl(typed);
      if (stored === null) continue;
      const url = new URL(stored);
      expect(stored.startsWith("https://"), typed).toBe(true);
      expect(url.protocol, typed).toBe("https:");
      expect(url.username + url.password, typed).toBe("");
      expect(url.hostname, typed).toContain(".");
    }
  });
});

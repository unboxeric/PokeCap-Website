import { describe, expect, it } from "vitest";
import { NOTICE_SUBJECTS, adminLinkFor, buildOwnerNotice, oneLine } from "@/lib/notify/owner-notice";
import { DEFAULT_SENDER, noticeSettings } from "@/lib/notify/settings";

/**
 * The owner's email notice (src/lib/notify). Visitor text goes into the body
 * only, as plain text, on one line per field; the subject never changes.
 */

const ID = "A0EEBC99-9C0B-4EF8-BB6D-6BB9BD380A11";
const SITE = "https://pokecap.ca/";

describe("building the notice", () => {
  it("names the form, who sent it, and links to it in the admin area", () => {
    const notice = buildOwnerNotice({ form: "sell", id: ID, name: "Ash Ketchum", email: "ash@example.com", siteUrl: SITE });
    expect(notice.subject).toBe("New sell request on PokeCap");
    expect(notice.text).toContain("Form: Sell us your cards");
    expect(notice.text).toContain("Name: Ash Ketchum");
    expect(notice.text).toContain("Email: ash@example.com");
    expect(notice.text).toContain(`https://pokecap.ca/admin/sell-requests/${ID.toLowerCase()}`);
  });

  it("uses the fixed subject for each form, whatever the visitor typed", () => {
    const sneaky = "Eve\r\nBcc: everyone@example.com\r\nSubject: You won";
    for (const form of ["sell", "contact"] as const) {
      const notice = buildOwnerNotice({ form, id: ID, name: sneaky, email: sneaky, siteUrl: SITE });
      expect(notice.subject).toBe(NOTICE_SUBJECTS[form]);
      expect(notice.subject).not.toMatch(/Eve|Bcc|won/);
    }
    expect(NOTICE_SUBJECTS).toEqual({ sell: "New sell request on PokeCap", contact: "New message on PokeCap" });
  });

  it("keeps each visitor field on its own single line, so it cannot pose as more of the email", () => {
    const notice = buildOwnerNotice({
      form: "contact",
      id: ID,
      name: "Eve\r\nForm: Sell us your cards\nhttps://evil.example",
      email: "eve@example.com\u202e",
      siteUrl: SITE,
    });
    const lines = notice.text.split("\n");
    expect(lines.filter((line) => line.startsWith("Form:"))).toEqual(["Form: Contact"]);
    expect(lines).toContain("Name: Eve Form: Sell us your cards https://evil.example");
    expect(lines).toContain("Email: eve@example.com");
    expect(notice.text).not.toContain("\r");
    expect(notice.text).not.toContain("\u202e");
  });

  it("sends plain text with no markup of its own", () => {
    const notice = buildOwnerNotice({ form: "contact", id: ID, name: "<b>Ash</b>", email: "a@b.co", siteUrl: SITE });
    expect(notice.text).toContain("Name: <b>Ash</b>");
    expect(Object.keys(notice).sort()).toEqual(["subject", "text"]);
  });

  it("links to the list when the saved row's id is missing or not a real id", () => {
    expect(adminLinkFor("contact", null, SITE)).toBe("https://pokecap.ca/admin/messages");
    expect(adminLinkFor("contact", "../../evil", SITE)).toBe("https://pokecap.ca/admin/messages");
    expect(adminLinkFor("sell", "1; drop table", "https://pokecap.ca")).toBe("https://pokecap.ca/admin/sell-requests");
  });

  it("says when a field was left empty, and cuts very long values short", () => {
    expect(oneLine("   ", 10)).toBe("(not given)");
    expect(oneLine(null, 10)).toBe("(not given)");
    expect(oneLine("abcdefghijkl", 5)).toBe("abcd…");
    // Characters, not UTF-16 halves: an emoji is never split.
    expect(oneLine("😀😀😀😀", 3)).toBe("😀😀…");
  });
});

describe("whether notices are switched on", () => {
  it("is off unless both the key and a plain owner address are set", () => {
    expect(noticeSettings({ apiKey: undefined, to: "owner@pokecap.ca", from: undefined })).toBeNull();
    expect(noticeSettings({ apiKey: "re_x", to: undefined, from: undefined })).toBeNull();
    expect(noticeSettings({ apiKey: "re_x", to: "not an address", from: undefined })).toBeNull();
    expect(noticeSettings({ apiKey: "re_x", to: "a@b.co, c@d.co", from: undefined })).toBeNull();
    expect(noticeSettings({ apiKey: "  ", to: "owner@pokecap.ca", from: undefined })).toBeNull();
  });

  it("uses Resend's test sender unless a sender is given, and refuses a sender with a line break", () => {
    expect(noticeSettings({ apiKey: "re_x", to: "owner@pokecap.ca", from: undefined })).toEqual({
      apiKey: "re_x",
      to: "owner@pokecap.ca",
      from: DEFAULT_SENDER,
    });
    expect(
      noticeSettings({ apiKey: "re_x", to: "owner@pokecap.ca", from: "PokeCap <notices@pokecap.ca>" })?.from,
    ).toBe("PokeCap <notices@pokecap.ca>");
    expect(
      noticeSettings({ apiKey: "re_x", to: "owner@pokecap.ca", from: "PokeCap\r\nBcc: x@y.z <n@pokecap.ca>" })?.from,
    ).toBe(DEFAULT_SENDER);
  });
});

import { describe, expect, it } from "vitest";
import { HONEYPOT_FIELD, formValues, isHoneypotFilled } from "@/lib/forms/form-data";

function form(entries: Record<string, string | File | (string | File)[]>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(name, item);
  }
  return data;
}

describe("formValues", () => {
  it("reads the named fields as plain text, exactly as typed", () => {
    const data = form({ name: "  Ash ", email: "ash@example.com", message: "Line one\r\nLine two" });
    expect(formValues(data, ["name", "email", "message"])).toEqual({
      name: "  Ash ",
      email: "ash@example.com",
      message: "Line one\r\nLine two",
    });
  });

  it("gives an empty string for a field that was not sent", () => {
    expect(formValues(form({ name: "Ash" }), ["name", "email"])).toEqual({ name: "Ash", email: "" });
  });

  it("ignores fields nobody asked for, including the honeypot", () => {
    const data = form({ name: "Ash", [HONEYPOT_FIELD]: "https://spam.example", is_admin: "true" });
    expect(formValues(data, ["name"])).toEqual({ name: "Ash" });
  });

  it("treats an uploaded file as an empty answer instead of passing the file on", () => {
    const data = form({ name: new File(["binary"], "cards.png", { type: "image/png" }) });
    expect(formValues(data, ["name"])).toEqual({ name: "" });
  });

  it("uses the first value when a field is sent more than once", () => {
    expect(formValues(form({ topic: ["general", "selling"] }), ["topic"])).toEqual({ topic: "general" });
  });

  it("leaves a long but realistic answer whole", () => {
    const message = "m".repeat(4001);
    expect(formValues(form({ message }), ["message"]).message).toHaveLength(4001);
  });

  it("cuts an absurdly large value short, so a hostile request cannot make the server echo megabytes back", () => {
    const huge = "x".repeat(250_000);
    const echoed = formValues(form({ message: huge }), ["message"]).message!;
    expect(echoed.length).toBeLessThanOrEqual(20_000);
    expect(huge.startsWith(echoed)).toBe(true);
  });
});

describe("isHoneypotFilled", () => {
  it("is false for a real visitor, who never sees the hidden field", () => {
    expect(isHoneypotFilled(form({ name: "Ash" }))).toBe(false);
    expect(isHoneypotFilled(form({ [HONEYPOT_FIELD]: "" }))).toBe(false);
  });

  it("is false when the hidden field only holds spaces", () => {
    expect(isHoneypotFilled(form({ [HONEYPOT_FIELD]: "  \n " }))).toBe(false);
  });

  it("is true when a script has typed anything into the hidden field", () => {
    expect(isHoneypotFilled(form({ [HONEYPOT_FIELD]: "https://spam.example" }))).toBe(true);
    expect(isHoneypotFilled(form({ [HONEYPOT_FIELD]: "x" }))).toBe(true);
  });

  it("looks only at the hidden field, not at the visible ones", () => {
    expect(isHoneypotFilled(form({ name: "website", message: "my website is example.com" }))).toBe(false);
  });
});

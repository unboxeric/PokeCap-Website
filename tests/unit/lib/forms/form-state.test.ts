import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  CHECK_FIELDS_MESSAGE,
  fieldErrorsFrom,
  formError,
  formInvalid,
  formSuccess,
  tooManyRequestsMessage,
} from "@/lib/forms/form-state";

function errorOf(schema: z.ZodType, value: unknown) {
  const result = schema.safeParse(value);
  if (result.success) throw new Error("Expected the value to fail validation");
  return result.error;
}

describe("fieldErrorsFrom", () => {
  it("keeps the first message for each field, keyed by the input's name", () => {
    const schema = z.object({
      name: z.string().min(3, "Name is too short.").regex(/^[A-Z]/, "Name must start with a capital."),
      email: z.email("Enter an email address."),
    });
    expect(fieldErrorsFrom(errorOf(schema, { name: "a", email: "nope" }))).toEqual({
      name: "Name is too short.",
      email: "Enter an email address.",
    });
  });

  it("leaves out fields that are fine", () => {
    const schema = z.object({ name: z.string().min(1, "Enter your name."), topic: z.string() });
    expect(fieldErrorsFrom(errorOf(schema, { name: "", topic: "general" }))).toEqual({ name: "Enter your name." });
  });

  it("names a field inside a group with dots", () => {
    const schema = z.object({ address: z.object({ city: z.string().min(1, "Enter a city.") }) });
    expect(fieldErrorsFrom(errorOf(schema, { address: { city: "" } }))).toEqual({ "address.city": "Enter a city." });
  });

  it("skips a problem that belongs to the whole form rather than to one field", () => {
    const schema = z.object({ a: z.string(), b: z.string() }).refine((value) => value.a === value.b, "They differ.");
    expect(fieldErrorsFrom(errorOf(schema, { a: "x", b: "y" }))).toEqual({});
  });
});

describe("form results", () => {
  it("reports success with a sentence and nothing else", () => {
    expect(formSuccess("Thanks, sent.")).toEqual({ status: "success", message: "Thanks, sent." });
  });

  it("reports an error with its sentence, and with the reason and typed values when given", () => {
    expect(formError("Something broke.")).toEqual({ status: "error", message: "Something broke." });
    expect(formError("Slow down.", { code: "rate_limited", values: { name: "Ash" } })).toEqual({
      status: "error",
      code: "rate_limited",
      message: "Slow down.",
      values: { name: "Ash" },
    });
  });

  it("returns field problems together with what was typed, so a failed submit does not wipe the form", () => {
    const state = formInvalid({ email: "Enter your email address." }, { name: "Ash", email: "" });
    expect(state).toEqual({
      status: "error",
      code: "invalid",
      message: CHECK_FIELDS_MESSAGE,
      fieldErrors: { email: "Enter your email address." },
      values: { name: "Ash", email: "" },
    });
  });
});

describe("tooManyRequestsMessage", () => {
  it.each([0, 1, 30, 59, 60])("asks to wait a minute when %d seconds remain", (seconds) => {
    expect(tooManyRequestsMessage(seconds)).toBe(
      "That was a lot of tries in a short time. Please wait a minute and try again.",
    );
  });

  it.each([
    [61, 2],
    [120, 2],
    [121, 3],
    [599, 10],
    [600, 10],
  ])("rounds %d seconds up to about %d minutes", (seconds, minutes) => {
    expect(tooManyRequestsMessage(seconds)).toBe(
      `That was a lot of tries in a short time. Please try again in about ${minutes} minutes.`,
    );
  });
});

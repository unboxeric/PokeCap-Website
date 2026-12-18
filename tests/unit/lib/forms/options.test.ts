import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COLLECTION_TYPES,
  CONTACT_TOPICS,
  GENERIC_PAYOUT_OPTIONS,
  PAYOUT_LABELS,
  PAYOUT_UNDECIDED,
  optionLabel,
  payoutKey,
  payoutOptions,
} from "@/lib/forms/options";
import { contactSchema, validateForm } from "@/lib/forms/schemas";
import { columnLimit } from "./database-limits";

/** Loads the forms code as it would behave with the owner's payout methods filled in under `selling` in the config. */
async function withPayoutMethods(payoutMethods: string[] | null) {
  vi.resetModules();
  vi.doMock("@/config/site", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/config/site")>();
    return { siteConfig: { ...actual.siteConfig, selling: { ...actual.siteConfig.selling, payoutMethods } } };
  });
  const options = await import("@/lib/forms/options");
  const schemas = await import("@/lib/forms/schemas");
  return { options, schemas };
}

afterEach(() => {
  vi.doUnmock("@/config/site");
  vi.resetModules();
});

describe("optionLabel", () => {
  it("turns a stored key into the words people read", () => {
    expect(optionLabel(CONTACT_TOPICS, "show")).toBe("An upcoming show");
    expect(optionLabel(COLLECTION_TYPES, "graded")).toBe("Graded cards");
  });

  it("shows the stored key itself when it is no longer on the list, rather than nothing", () => {
    expect(optionLabel(CONTACT_TOPICS, "order")).toBe("order");
  });

  it("shows nothing for a missing value", () => {
    expect(optionLabel(CONTACT_TOPICS, null)).toBe("");
    expect(optionLabel(CONTACT_TOPICS, undefined)).toBe("");
    expect(optionLabel(CONTACT_TOPICS, "")).toBe("");
  });

  it("does not confuse a key with a label", () => {
    expect(optionLabel(CONTACT_TOPICS, "An upcoming show")).toBe("An upcoming show");
    expect(optionLabel(CONTACT_TOPICS, "SHOW")).toBe("SHOW");
  });
});

describe("contact topics", () => {
  it("offers buying from us and arranging a meetup, which /contact and /buy invite people to write about", () => {
    expect(optionLabel(CONTACT_TOPICS, "buying")).toBe("Buying cards from us");
    expect(optionLabel(CONTACT_TOPICS, "meetup")).toBe("Arranging a meetup");
  });

  it("lets the server accept both, so the message is saved under its own topic", () => {
    for (const topic of ["buying", "meetup"]) {
      const result = validateForm(contactSchema, {
        name: "Brock Harrison",
        email: "brock@example.com",
        topic,
        message: "Could we meet in Ottawa next week? I am looking for a few base set cards.",
      });
      expect(result, topic).toMatchObject({ success: true, data: { topic } });
    }
  });

  it("starts on a general question, ends on something else, and stores each topic under its own key", () => {
    const values = CONTACT_TOPICS.map((option) => option.value);
    expect(values[0]).toBe("general");
    expect(values.at(-1)).toBe("other");
    expect(new Set(values).size).toBe(values.length);
  });
});

describe("payoutKey", () => {
  it.each([
    ["e-Transfer", "e_transfer"],
    ["Store credit", "store_credit"],
    ["PayPal", "paypal"],
    ["  Cash  ", "cash"],
    ["Café crédit", "cafe_credit"],
    ["Cheque (mailed)", "cheque_mailed"],
    ["50/50 cash & credit", "50_50_cash_credit"],
  ])("stores %j as %j", (label, key) => {
    expect(payoutKey(label)).toBe(key);
  });

  it("gives nothing for a name with no letters or digits", () => {
    expect(payoutKey("!!!")).toBe("");
    expect(payoutKey("   ")).toBe("");
    expect(payoutKey("")).toBe("");
  });

  it("never produces a key longer than the database column, and never ends one on an underscore", () => {
    const { max } = columnLimit("sell_submissions", "preferred_payout");
    const long = "Interac e-Transfer to the email address you give us on the form, sent the same day";
    expect(payoutKey(long).length).toBeLessThanOrEqual(max);
    expect(payoutKey(long)).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);

    // The cut lands exactly on a separator here.
    const cutOnSeparator = `${"a".repeat(max - 1)} b`;
    expect(payoutKey(cutOnSeparator)).toBe("a".repeat(max - 1));
  });
});

describe("payoutOptions", () => {
  it("offers the generic choices, which name no payment method, while none is confirmed", () => {
    expect(payoutOptions(null)).toEqual(GENERIC_PAYOUT_OPTIONS);
    expect(payoutOptions(undefined)).toEqual(GENERIC_PAYOUT_OPTIONS);
    expect(payoutOptions([])).toEqual(GENERIC_PAYOUT_OPTIONS);
  });

  it("falls back to the generic choices when nothing usable was typed into the config", () => {
    expect(payoutOptions(["", "   ", "!!!"])).toEqual(GENERIC_PAYOUT_OPTIONS);
  });

  it("offers 'Not sure yet' first, then the owner's methods in the owner's order and wording", () => {
    expect(payoutOptions(["e-Transfer", "PayPal", "Store credit"])).toEqual([
      PAYOUT_UNDECIDED,
      { value: "e_transfer", label: "e-Transfer" },
      { value: "paypal", label: "PayPal" },
      { value: "store_credit", label: "Store credit" },
    ]);
  });

  it("drops the generic 'sent' and 'in person' choices once real methods are confirmed", () => {
    const values = payoutOptions(["PayPal"]).map((option) => option.value);
    expect(values).toEqual(["undecided", "paypal"]);
  });

  it("trims labels and skips blanks", () => {
    expect(payoutOptions(["  Cash ", "", "  "])).toEqual([PAYOUT_UNDECIDED, { value: "cash", label: "Cash" }]);
  });

  it("offers a method once when it is listed twice, keeping the first wording", () => {
    expect(payoutOptions(["PayPal", "paypal", "Pay-Pal", "PAYPAL "])).toEqual([
      PAYOUT_UNDECIDED,
      { value: "paypal", label: "PayPal" },
      { value: "pay_pal", label: "Pay-Pal" },
    ]);
  });

  it("does not let a configured method take the place of 'Not sure yet'", () => {
    const options = payoutOptions(["Undecided", "Cash"]);
    expect(options[0]).toEqual(PAYOUT_UNDECIDED);
    expect(options.filter((option) => option.value === "undecided")).toHaveLength(1);
  });

  it("gives every choice a different key", () => {
    const values = payoutOptions(["e-Transfer", "E Transfer", "e_transfer", "Cash", "cash!"]).map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe("payout labels for requests already stored", () => {
  it("reads a generic key back as words", () => {
    expect(optionLabel(PAYOUT_LABELS, "sent")).toBe("A payment sent to me");
    expect(optionLabel(PAYOUT_LABELS, "in_person")).toBe("In person, at a show");
    expect(optionLabel(PAYOUT_LABELS, "undecided")).toBe("Not sure yet");
  });

  it("still reads the generic keys back as words after the owner confirms real methods", async () => {
    const { options } = await withPayoutMethods(["e-Transfer", "Store credit"]);
    expect(options.optionLabel(options.PAYOUT_LABELS, "sent")).toBe("A payment sent to me");
    expect(options.optionLabel(options.PAYOUT_LABELS, "in_person")).toBe("In person, at a show");
    expect(options.optionLabel(options.PAYOUT_LABELS, "e_transfer")).toBe("e-Transfer");
    expect(options.PAYOUT_LABELS.filter((option) => option.value === "undecided")).toHaveLength(1);
  });
});

describe("the sell form with payout methods confirmed in the config", () => {
  const sellRequest = {
    name: "Misty Waterflower",
    email: "misty@example.com",
    collection_type: "singles",
    estimated_count: "40",
    description: "Forty holographic cards.",
    photo_link: "",
  };

  it("accepts the owner's methods and 'Not sure yet'", async () => {
    const { schemas } = await withPayoutMethods(["e-Transfer", "Store credit"]);
    for (const preferred_payout of ["undecided", "e_transfer", "store_credit"]) {
      const result = schemas.validateForm(schemas.sellSchema, { ...sellRequest, preferred_payout });
      expect(result.success, preferred_payout).toBe(true);
    }
  });

  it("no longer accepts a generic choice the form has stopped offering", async () => {
    const { schemas } = await withPayoutMethods(["e-Transfer", "Store credit"]);
    const result = schemas.validateForm(schemas.sellSchema, { ...sellRequest, preferred_payout: "sent" });
    expect(result).toEqual({
      success: false,
      fieldErrors: { preferred_payout: "Choose how you would prefer to be paid." },
    });
  });

  it("refuses the label in place of the key", async () => {
    const { schemas } = await withPayoutMethods(["e-Transfer"]);
    const result = schemas.validateForm(schemas.sellSchema, { ...sellRequest, preferred_payout: "e-Transfer" });
    expect(result.success).toBe(false);
  });
});

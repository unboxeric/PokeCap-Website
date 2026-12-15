import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_STORAGE_KEY, parseStoredConsent, shouldAskAutomatically } from "@/lib/analytics/consent";

/**
 * The visitor's analytics choice (src/lib/analytics/consent.ts) and what
 * PostHog is allowed to do with it. The answer is "no" until someone says yes.
 *
 * The consent store keeps its state in the module, like a page keeps it until
 * it is reloaded. `openPage()` loads a fresh copy, which is a page load.
 */

const posthog = {
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
};
const posthogLoaded = vi.fn();
vi.mock("posthog-js", () => {
  posthogLoaded();
  return { default: posthog };
});

async function openPage() {
  vi.resetModules();
  return import("@/lib/analytics/consent");
}

/** A fresh page with the analytics code as well, with or without a PostHog token. */
async function openPageWithAnalytics(token: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", token ?? "");
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
  const consent = await import("@/lib/analytics/consent");
  const client = await import("@/lib/analytics/posthog-client");
  const { track } = await import("@/lib/analytics/track");
  return { consent, client, track };
}

/** Lets the dynamic import of PostHog and the promise chain after it finish. */
const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

function setGlobalPrivacyControl(value: boolean | undefined) {
  Object.defineProperty(window.navigator, "globalPrivacyControl", { value, configurable: true });
}

beforeEach(() => {
  window.localStorage.clear();
  setGlobalPrivacyControl(undefined);
  for (const mock of Object.values(posthog)) mock.mockClear();
  posthogLoaded.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("reading the stored answer", () => {
  it("knows the two answers", () => {
    expect(parseStoredConsent("granted")).toBe("granted");
    expect(parseStoredConsent("denied")).toBe("denied");
  });

  it.each([null, undefined, "", "yes", "true", "1", "GRANTED", "granted ", '"granted"', "{}"])(
    "treats %j as 'not answered', never as a yes",
    (value) => {
      expect(parseStoredConsent(value)).toBeNull();
    },
  );
});

describe("whether to show the banner without being asked", () => {
  it("asks only when there is no answer yet, the browser can remember one and it sends no 'do not track' signal", () => {
    expect(shouldAskAutomatically({ choice: null, storageWorks: true, globalPrivacyControl: false })).toBe(true);
    expect(shouldAskAutomatically({ choice: "granted", storageWorks: true, globalPrivacyControl: false })).toBe(false);
    expect(shouldAskAutomatically({ choice: "denied", storageWorks: true, globalPrivacyControl: false })).toBe(false);
    expect(shouldAskAutomatically({ choice: null, storageWorks: false, globalPrivacyControl: false })).toBe(false);
    expect(shouldAskAutomatically({ choice: null, storageWorks: true, globalPrivacyControl: true })).toBe(false);
  });
});

describe("a first visit", () => {
  it("has no answer, which means no analytics, and shows the banner", async () => {
    const consent = await openPage();
    expect(consent.readConsent()).toBeNull();
    expect(consent.getConsentSnapshot()).toEqual({ choice: null, bannerOpen: true, reopened: false });
  });

  it("stores nothing in the browser until the visitor answers", async () => {
    const consent = await openPage();
    consent.getConsentSnapshot();
    consent.readConsent();
    expect(window.localStorage.length).toBe(0);
  });

  it("knows nothing and shows nothing while the page is rendered on the server", async () => {
    const consent = await openPage();
    expect(consent.getServerConsentSnapshot()).toEqual({ choice: null, bannerOpen: false, reopened: false });
  });

  it("does not ask a browser that already says 'do not track me', and leaves analytics off", async () => {
    setGlobalPrivacyControl(true);
    const consent = await openPage();
    expect(consent.getConsentSnapshot()).toEqual({ choice: null, bannerOpen: false, reopened: false });
    expect(consent.readConsent()).not.toBe("granted");
  });

  it("ignores a stored value it does not recognise, rather than reading it as a yes", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "true");
    const consent = await openPage();
    expect(consent.readConsent()).toBeNull();
    expect(consent.getConsentSnapshot().bannerOpen).toBe(true);
  });
});

describe("answering the banner", () => {
  it("remembers a yes in this browser and closes the banner", async () => {
    const consent = await openPage();
    consent.saveConsent("granted");
    expect(consent.getConsentSnapshot()).toEqual({ choice: "granted", bannerOpen: false, reopened: false });
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("granted");
  });

  it("remembers a no in this browser and closes the banner", async () => {
    const consent = await openPage();
    consent.saveConsent("denied");
    expect(consent.getConsentSnapshot()).toEqual({ choice: "denied", bannerOpen: false, reopened: false });
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("denied");
  });

  it("stores the plain word and nothing else: no id, no date, no cookie", async () => {
    const consent = await openPage();
    consent.saveConsent("granted");
    expect(window.localStorage.length).toBe(1);
    expect(document.cookie).toBe("");
  });

  it.each(["granted", "denied"] as const)("does not ask again on the next visit after '%s'", async (choice) => {
    (await openPage()).saveConsent(choice);
    const nextVisit = await openPage();
    expect(nextVisit.getConsentSnapshot()).toEqual({ choice, bannerOpen: false, reopened: false });
    expect(nextVisit.readConsent()).toBe(choice);
  });

  it("tells whoever is listening, once per change", async () => {
    const consent = await openPage();
    const listener = vi.fn();
    const stop = consent.subscribeToConsent(listener);
    consent.getConsentSnapshot();

    consent.saveConsent("granted");
    expect(listener).toHaveBeenCalledTimes(1);
    consent.saveConsent("granted");
    expect(listener).toHaveBeenCalledTimes(1);

    stop();
    consent.saveConsent("denied");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("hands React the same snapshot object until something changes", async () => {
    const consent = await openPage();
    const first = consent.getConsentSnapshot();
    expect(consent.getConsentSnapshot()).toBe(first);
    consent.saveConsent("denied");
    expect(consent.getConsentSnapshot()).not.toBe(first);
  });
});

describe("changing the answer later", () => {
  it("opens the banner again from 'Privacy choices', keeping the current answer until a new one is given", async () => {
    const consent = await openPage();
    consent.saveConsent("granted");
    consent.openConsentBanner();
    expect(consent.getConsentSnapshot()).toEqual({ choice: "granted", bannerOpen: true, reopened: true });
  });

  it("replaces a yes with a no", async () => {
    const consent = await openPage();
    consent.saveConsent("granted");
    consent.openConsentBanner();
    consent.saveConsent("denied");
    expect(consent.getConsentSnapshot()).toEqual({ choice: "denied", bannerOpen: false, reopened: false });
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("denied");
    expect((await openPage()).readConsent()).toBe("denied");
  });

  it("replaces a no with a yes", async () => {
    const consent = await openPage();
    consent.saveConsent("denied");
    consent.openConsentBanner();
    consent.saveConsent("granted");
    expect(consent.readConsent()).toBe("granted");
    expect((await openPage()).readConsent()).toBe("granted");
  });

  it("lets a visitor whose browser says 'do not track me' still open the banner and choose", async () => {
    setGlobalPrivacyControl(true);
    const consent = await openPage();
    consent.openConsentBanner();
    expect(consent.getConsentSnapshot().bannerOpen).toBe(true);
    consent.saveConsent("granted");
    expect(consent.getConsentSnapshot()).toEqual({ choice: "granted", bannerOpen: false, reopened: false });
  });

  it("follows an answer given in another tab", async () => {
    const consent = await openPage();
    const listener = vi.fn();
    consent.subscribeToConsent(listener);
    expect(consent.getConsentSnapshot().choice).toBeNull();

    window.localStorage.setItem(CONSENT_STORAGE_KEY, "denied");
    window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY, newValue: "denied" }));
    expect(consent.getConsentSnapshot()).toEqual({ choice: "denied", bannerOpen: false, reopened: false });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("goes back to 'not answered' when another tab clears the browser's storage", async () => {
    const consent = await openPage();
    consent.subscribeToConsent(() => {});
    consent.saveConsent("granted");

    window.localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(consent.readConsent()).toBeNull();
  });

  it("pays no attention to other things stored by the site", async () => {
    const consent = await openPage();
    const listener = vi.fn();
    consent.subscribeToConsent(listener);
    consent.getConsentSnapshot();
    window.localStorage.setItem("something-else", "granted");
    window.dispatchEvent(new StorageEvent("storage", { key: "something-else", newValue: "granted" }));
    expect(listener).not.toHaveBeenCalled();
    expect(consent.readConsent()).toBeNull();
  });
});

describe("a browser that refuses to store anything", () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  });

  it("does not crash, does not nag with a banner it cannot remember the answer to, and keeps analytics off", async () => {
    const consent = await openPage();
    expect(consent.getConsentSnapshot()).toEqual({ choice: null, bannerOpen: false, reopened: false });
  });

  it("still lets the visitor choose from 'Privacy choices', for this page only", async () => {
    const consent = await openPage();
    consent.openConsentBanner();
    expect(consent.getConsentSnapshot().bannerOpen).toBe(true);
    consent.saveConsent("granted");
    expect(consent.getConsentSnapshot()).toEqual({ choice: "granted", bannerOpen: false, reopened: false });
    // A new page load starts from "not answered" again.
    expect((await openPage()).readConsent()).toBeNull();
  });
});

describe("what PostHog is allowed to do", () => {
  it("is never downloaded for a visitor who has not answered", async () => {
    const { client, track } = await openPageWithAnalytics("phc_test");
    client.startAnalytics();
    track("contact_submitted", { topic: "show" });
    await settle();
    expect(posthogLoaded).not.toHaveBeenCalled();
    expect(posthog.init).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("is never downloaded for a visitor who said no", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "denied");
    const { client, track } = await openPageWithAnalytics("phc_test");
    client.startAnalytics();
    track("sell_request_submitted", { cards: 12 });
    await settle();
    expect(posthogLoaded).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("does nothing at all without a project token, even after a yes", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    const { client, track } = await openPageWithAnalytics(undefined);
    client.startAnalytics();
    track("contact_submitted", { topic: "show" });
    await settle();
    expect(posthogLoaded).not.toHaveBeenCalled();
    expect(posthog.init).not.toHaveBeenCalled();
  });

  it("starts after a yes, with every extra feature switched off and form fields unreadable", async () => {
    const { consent, client } = await openPageWithAnalytics("phc_test");
    client.startAnalytics();
    consent.saveConsent("granted");
    await settle();

    expect(posthog.init).toHaveBeenCalledTimes(1);
    const [token, options] = posthog.init.mock.calls[0]!;
    expect(token).toBe("phc_test");
    expect(options).toMatchObject({
      api_host: "/ingest",
      opt_out_capturing_by_default: true,
      opt_out_persistence_by_default: true,
      persistence: "localStorage",
      person_profiles: "identified_only",
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      capture_exceptions: false,
      capture_heatmaps: false,
      mask_personal_data_properties: true,
      fetch_options: { credentials: "omit" },
      autocapture: {
        dom_event_allowlist: ["click"],
        element_allowlist: ["a", "button"],
        capture_value_css_selector_allowlist: [],
        capture_copied_text: false,
      },
    });
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
    expect(posthog.opt_out_capturing).not.toHaveBeenCalled();
  });

  it("sends a tracked event after a yes, with only its safe properties", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    const { track } = await openPageWithAnalytics("phc_test");
    track("contact_submitted", { topic: "show", email: "ash@example.com", empty: null });
    await settle();
    expect(posthog.capture).toHaveBeenCalledTimes(1);
    expect(posthog.capture).toHaveBeenCalledWith("contact_submitted", { topic: "show" });
  });

  it("stops and clears PostHog's stored id when a yes is changed to a no", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    const { consent, client, track } = await openPageWithAnalytics("phc_test");
    client.startAnalytics();
    await settle();
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);

    consent.saveConsent("denied");
    await settle();
    expect(posthog.opt_out_capturing).toHaveBeenCalledTimes(1);

    track("contact_submitted", { topic: "show" });
    await settle();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("drops events from the admin area even after a yes", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    const { client } = await openPageWithAnalytics("phc_test");
    client.startAnalytics();
    await settle();
    const beforeSend = posthog.init.mock.calls[0]![1].before_send as (event: unknown) => unknown;

    window.history.pushState({}, "", "/admin/messages");
    expect(beforeSend({ event: "$pageview", properties: {} })).toBeNull();
    window.history.pushState({}, "", "/sell");
    expect(beforeSend({ event: "$pageview", properties: { $input_value: "typed" } })).toEqual({
      event: "$pageview",
      properties: {},
    });
    window.history.pushState({}, "", "/");
  });

  it("never throws into the page it is measuring, even when the browser's storage is broken", async () => {
    const { track } = await openPageWithAnalytics("phc_test");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(() => track("contact_submitted", { topic: "show" })).not.toThrow();
    await settle();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  // Not tested here: if posthog.capture() itself throws, captureEvent() (src/lib/analytics/posthog-client.ts)
  // leaves an unhandled promise rejection, because the `.then()` it runs in has no `.catch()`. Vitest treats
  // an unhandled rejection as a failed run, so it cannot be shown with it.fails; it is reported instead.
});

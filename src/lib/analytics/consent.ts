/**
 * The visitor's analytics choice: asked once, remembered in this browser.
 *
 * Analytics is OFF until someone says yes. This file is the single place that
 * knows the answer; the banner writes it and the PostHog loader reads it.
 *
 * It is a tiny "store" that React reads with useSyncExternalStore (see
 * src/components/consent/use-consent.ts), so the banner, the footer button and
 * the analytics code always agree, including across browser tabs.
 */

export type ConsentChoice = "granted" | "denied";

/** The localStorage key. The value is the plain word "granted" or "denied". */
export const CONSENT_STORAGE_KEY = "pokecap.analytics-consent";

export interface ConsentSnapshot {
  /** The stored answer, or null if the visitor has not answered. */
  choice: ConsentChoice | null;
  /** Whether the banner should be on screen. */
  bannerOpen: boolean;
  /** True when the visitor opened the banner themselves, from "Privacy choices". */
  reopened: boolean;
}

/** Turns whatever is in storage into a known answer. Anything unexpected counts as "not answered". */
export function parseStoredConsent(value: string | null | undefined): ConsentChoice | null {
  return value === "granted" || value === "denied" ? value : null;
}

/**
 * Whether to show the banner without being asked: only when there is no answer
 * yet, the browser can remember one, and the browser is not already sending
 * the "do not track me" signal (Global Privacy Control). In the last two
 * cases analytics simply stays off; "Privacy choices" still opens the banner.
 */
export function shouldAskAutomatically(input: {
  choice: ConsentChoice | null;
  storageWorks: boolean;
  globalPrivacyControl: boolean;
}): boolean {
  return input.choice === null && input.storageWorks && !input.globalPrivacyControl;
}

const SERVER_SNAPSHOT: ConsentSnapshot = { choice: null, bannerOpen: false, reopened: false };

const listeners = new Set<() => void>();
let snapshot: ConsentSnapshot | null = null;
/** Used when the browser refuses to store anything (some private modes): the answer lasts for this page only. */
let memoryChoice: ConsentChoice | null = null;
let storageWorks = true;
let reopened = false;
let listeningToOtherTabs = false;

function readStorage(): ConsentChoice | null {
  try {
    const stored = parseStoredConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    return storageWorks ? stored : (stored ?? memoryChoice);
  } catch {
    storageWorks = false;
    return memoryChoice;
  }
}

function writeStorage(choice: ConsentChoice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    storageWorks = false;
  }
}

function globalPrivacyControl(): boolean {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

function compute(): ConsentSnapshot {
  const choice = readStorage();
  const bannerOpen =
    reopened || shouldAskAutomatically({ choice, storageWorks, globalPrivacyControl: globalPrivacyControl() });
  return { choice, bannerOpen, reopened };
}

function refresh() {
  const next = compute();
  const unchanged =
    snapshot !== null &&
    snapshot.choice === next.choice &&
    snapshot.bannerOpen === next.bannerOpen &&
    snapshot.reopened === next.reopened;
  if (unchanged) return;
  snapshot = next;
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore: call `listener` whenever the answer or the banner changes. */
export function subscribeToConsent(listener: () => void): () => void {
  listeners.add(listener);
  if (!listeningToOtherTabs && typeof window !== "undefined") {
    listeningToOtherTabs = true;
    // Another tab answered the banner: follow it here too.
    window.addEventListener("storage", (event) => {
      if (event.key === null || event.key === CONSENT_STORAGE_KEY) refresh();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

/** For useSyncExternalStore: the current state in the browser. */
export function getConsentSnapshot(): ConsentSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  snapshot ??= compute();
  return snapshot;
}

/** For useSyncExternalStore: the state while the page is rendered on the server (nothing known, nothing shown). */
export function getServerConsentSnapshot(): ConsentSnapshot {
  return SERVER_SNAPSHOT;
}

/** The stored answer, for code outside React. Always null on the server. */
export function readConsent(): ConsentChoice | null {
  return getConsentSnapshot().choice;
}

/** Remembers the answer and closes the banner. */
export function saveConsent(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  writeStorage(choice);
  reopened = false;
  refresh();
}

/** Shows the banner again so the visitor can change their answer. */
export function openConsentBanner() {
  if (typeof window === "undefined") return;
  reopened = true;
  refresh();
}

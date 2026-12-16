/**
 * PostHog in the browser.
 *
 * The rules this file keeps:
 *   1. No project token (demo mode): nothing happens, ever.
 *   2. No "yes" from the visitor: the PostHog library is not even downloaded,
 *      so nothing is stored in the browser and no request is made.
 *   3. After a "yes": page views, clicks on links and buttons, and the events
 *      listed in track.ts. Never the contents of a form field, never a
 *      recording of the screen, and nothing from /admin or /sign-in.
 *   4. A later "no thanks" stops everything and deletes PostHog's stored ID.
 *
 * Visitors have no accounts, so nobody is ever identified: PostHog only sees
 * an anonymous, random ID.
 */
import type { PostHog, PostHogConfig } from "posthog-js";
import { publicEnv } from "@/lib/env";
import { whenIdle } from "@/lib/observability/when-idle";
import { cleanAnalyticsEvent } from "./clean-event";
import { readConsent, subscribeToConsent } from "./consent";
import { ANALYTICS_PROXY_PATH, resolvePosthogHosts } from "./posthog-hosts";

function posthogOptions(): Partial<PostHogConfig> {
  return {
    // Requests go to this site (/ingest) and next.config.ts passes them on to PostHog.
    api_host: ANALYTICS_PROXY_PATH,
    ui_host: resolvePosthogHosts(publicEnv.posthogHost).ui,
    // Pins PostHog's default behaviour to a date, so a library update cannot change it quietly.
    defaults: "2026-08-30",

    // Off until the visitor says yes: nothing is sent and nothing is stored.
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true,
    // After a yes, the anonymous ID lives in localStorage only. No cookies.
    persistence: "localStorage",
    // Nobody is identified, so no "person" records are created. (The one
    // exception is PostHog's own default for localhost: it marks a developer's
    // machine as an "internal or test user" so local testing can be filtered out.)
    person_profiles: "identified_only",

    // Only the features named in this file run. Settings in the PostHog
    // dashboard cannot switch on anything else (for example screen recording),
    // because the library is not allowed to fetch remote settings or extra scripts.
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    capture_exceptions: false, // errors go to Sentry
    capture_performance: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    rageclick: false,

    // Clicks on links and buttons only. Form fields are not on the list, and
    // the empty "value" allowlist means a field's contents can never be read.
    autocapture: {
      dom_event_allowlist: ["click"],
      element_allowlist: ["a", "button"],
      capture_value_css_selector_allowlist: [],
      capture_copied_text: false,
    },
    // Leave cookies off the requests to /ingest. Visitors have none, but a
    // signed-in owner has Clerk's sign-in cookies and the proxy would pass
    // them on to PostHog. PostHog hands these options straight to fetch();
    // its type only lists "cache", hence the cast. next.config.ts refuses to
    // forward a request that still carries a cookie, so this is a courtesy,
    // not the lock.
    fetch_options: { credentials: "omit" } as PostHogConfig["fetch_options"],
    // Hides advertising click IDs (gclid, fbclid and so on) in page addresses.
    mask_personal_data_properties: true,
    before_send: (event) => cleanAnalyticsEvent(event, window.location.pathname),
  };
}

/** The PostHog library, once it has been asked for. Null until a visitor has said yes. */
let loading: Promise<PostHog | null> | null = null;

function loadPosthog(token: string): Promise<PostHog | null> {
  loading ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(token, posthogOptions());
      return posthog;
    })
    .catch(() => {
      // Offline, or blocked by an extension. Try again on the next change of answer.
      loading = null;
      return null;
    });
  return loading;
}

/** The answer PostHog was last told about, so it is never told twice (a second opt-in would count a second page view). */
let applied: "granted" | "denied" | null = null;

/** Brings PostHog in line with the visitor's current answer. Safe to call as often as needed. */
function applyConsent() {
  const token = publicEnv.posthogKey;
  if (!token || typeof window === "undefined") return;
  // Never download PostHog for someone who has not said yes.
  if (readConsent() !== "granted" && !loading) return;

  void loadPosthog(token).then((posthog) => {
    if (!posthog) return;
    // Read the answer again: it may have changed while the library was loading.
    const answer = readConsent() === "granted" ? "granted" : "denied";
    if (answer === applied) return;
    applied = answer;
    if (answer === "granted") {
      // Starts capturing and sends the first page view. PostHog's own "$opt_in" event is not needed.
      posthog.opt_in_capturing({ captureEventName: false });
    } else {
      // Stops capturing and removes PostHog's stored ID from this browser.
      posthog.opt_out_capturing();
    }
  });
}

let started = false;

/** Called once from src/instrumentation-client.ts when the page loads. */
export function startAnalytics() {
  if (started || typeof window === "undefined" || !publicEnv.posthogKey) return;
  started = true;
  // A new answer from the banner is applied at once.
  subscribeToConsent(applyConsent);
  // A "yes" from an earlier visit waits until the page has finished loading:
  // the library is not needed to show the page, so it must not slow it down.
  if (readConsent() === "granted") whenIdle(applyConsent);
}

/** Sends one named event, if analytics is configured and the visitor said yes. Otherwise does nothing. */
export function captureEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined" || !publicEnv.posthogKey || readConsent() !== "granted") return;
  startAnalytics();
  // The visitor did something worth counting before the page went idle: load PostHog now.
  if (!loading) applyConsent();
  void loading?.then((posthog) => {
    if (posthog && readConsent() === "granted") posthog.capture(event, properties);
  });
}

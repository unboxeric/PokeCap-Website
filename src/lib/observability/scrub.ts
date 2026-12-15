/**
 * Takes personal details out of an error report before it leaves the site.
 *
 * Sentry is told not to collect cookies, request bodies, query strings or
 * local variables in the first place (see `dataCollection` in
 * sentry-options.ts). These functions are the second lock on the same door:
 * whatever a future SDK version or integration adds, nothing sent to Sentry
 * (an error report, a timing "span" or a log line) carries an email address,
 * a cookie, a sign-in header, the "?..." part of an address or anything a
 * visitor typed into a form.
 *
 * Pure functions with type-only imports, so they can be unit tested.
 */
import type { Breadcrumb, BrowserOptions, ErrorEvent, Log } from "@sentry/nextjs";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi;
const MAX_TEXT = 2000;
const MAX_DEPTH = 5;
const REMOVED = "[removed]";

/**
 * Keys whose values are dropped from free-form data (breadcrumb data, "extra"
 * and log attributes), whatever they hold. Deliberately broad.
 */
const SENSITIVE_KEY =
  /pass|secret|token|auth|cookie|session|signature|credential|email|phone|address|message|body|form|input|value|query|search|^ip$|[-_.]ip$/i;

/** Request headers that say nothing about who the visitor is. Everything else is dropped. */
const SAFE_HEADERS = new Set([
  "accept",
  "accept-language",
  "content-length",
  "content-type",
  "host",
  "referer",
  "sec-ch-ua",
  "sec-ch-ua-mobile",
  "sec-ch-ua-platform",
  "user-agent",
  "x-vercel-id",
]);

/** Replaces anything that looks like an email address, and caps the length. */
export function redactText(text: string): string {
  const redacted = text.replace(EMAIL, "[email]");
  return redacted.length > MAX_TEXT ? `${redacted.slice(0, MAX_TEXT)}…` : redacted;
}

/** Drops the "?…" and "#…" parts of an address, which can carry what someone searched for or typed. */
export function stripQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** Redacts strings anywhere inside a value. With `dropSensitiveKeys`, also removes values by key name. */
export function scrubValue(value: unknown, dropSensitiveKeys: boolean, depth = 0): unknown {
  if (typeof value === "string") return redactText(value);
  if (value === null || typeof value !== "object") return value;
  if (depth >= MAX_DEPTH) return REMOVED;
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, dropSensitiveKeys, depth + 1));

  const cleaned: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    cleaned[key] =
      dropSensitiveKeys && SENSITIVE_KEY.test(key) ? REMOVED : scrubValue(inner, dropSensitiveKeys, depth + 1);
  }
  return cleaned;
}

function scrubHeaders(headers: Record<string, string>): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    const key = name.toLowerCase();
    if (!SAFE_HEADERS.has(key)) continue;
    kept[name] = key === "referer" ? stripQuery(value) : redactText(value);
  }
  return kept;
}

const URL_KEYS = ["url", "from", "to"] as const;

/**
 * Runs on every breadcrumb (the trail of "what happened just before the
 * error"). Returning null drops it.
 */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  // Typing into a field: never recorded, not even the name of the field.
  if (breadcrumb.category === "ui.input") return null;

  const cleaned: Breadcrumb = { ...breadcrumb };
  if (cleaned.message) cleaned.message = redactText(cleaned.message);

  if (cleaned.data) {
    const data = scrubValue(cleaned.data, true) as Record<string, unknown>;
    // console.log arguments can be whole objects; the message line is enough.
    delete data.arguments;
    // Page and request addresses: keep the path, drop anything after "?" or "#".
    for (const key of URL_KEYS) {
      const url = data[key];
      if (typeof url === "string") data[key] = stripQuery(url);
    }
    cleaned.data = data;
  }
  return cleaned;
}

/** Runs on every error report, in the browser and on the server, just before it is sent. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  // Visitors have no accounts, so there is no "user" worth attaching (and no IP address).
  delete event.user;

  if (event.request) {
    const { url, method, headers } = event.request;
    // Rebuilt from scratch: no cookies, no query string, no body ("data"), no server environment.
    event.request = {
      ...(url ? { url: stripQuery(url) } : {}),
      ...(method ? { method } : {}),
      ...(headers ? { headers: scrubHeaders(headers) } : {}),
    };
  }

  if (event.message) event.message = redactText(event.message);
  if (event.logentry) {
    event.logentry = {
      ...(event.logentry.message ? { message: redactText(event.logentry.message) } : {}),
    };
  }

  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = redactText(exception.value);
    for (const frame of exception.stacktrace?.frames ?? []) {
      // Local variables at each step of the stack can hold form input. Drop them all.
      delete frame.vars;
      // The lines of our own code around the failure are kept, minus any email address written in them.
      if (frame.context_line) frame.context_line = redactText(frame.context_line);
      if (frame.pre_context) frame.pre_context = frame.pre_context.map(redactText);
      if (frame.post_context) frame.post_context = frame.post_context.map(redactText);
    }
  }

  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.flatMap((breadcrumb) => scrubBreadcrumb(breadcrumb) ?? []);
  }
  if (event.extra) event.extra = scrubValue(event.extra, true) as ErrorEvent["extra"];
  if (event.contexts) event.contexts = scrubValue(event.contexts, false) as ErrorEvent["contexts"];
  if (event.tags) event.tags = scrubValue(event.tags, false) as ErrorEvent["tags"];

  return event;
}

/** Runs on every log line sent to Sentry (for example the server's console.error calls). */
export function scrubLog(log: Log): Log {
  return {
    ...log,
    // String() also flattens a "template + values" message, so the values are redacted too.
    message: redactText(String(log.message)),
    ...(log.attributes ? { attributes: scrubValue(log.attributes, true) as Record<string, unknown> } : {}),
  };
}

/** One timing record ("span"): how long a page load, a request or one step of it took. */
type Span = Parameters<NonNullable<BrowserOptions["beforeSendSpan"]>>[0];

/**
 * Span details that are dropped whatever they hold: cookies and sign-in
 * headers, query strings, request and response bodies, and anything that says
 * who or where the visitor is (their address on the network).
 */
const SPAN_ATTRIBUTE_DROPPED =
  /cookie|authorization|(?:^|\.)query$|fragment$|(?:^|\.)body(?:\.|$)|^client\.|^user\.|peer\.(?:address|ip|port)|sock\.peer|client_ip|ip_address|forwarded/i;

/** A recorded request or response header, for example "http.request.header.referer". */
const SPAN_HEADER = /^http\.(?:request|response)\.header\.(.+)$/i;

/** Addresses ("/sell?x=1", "https://...") lose their "?..." part; every string loses email addresses. */
function scrubSpanText(text: string): string {
  return redactText(/^(?:https?:\/\/|\/)/i.test(text) ? stripQuery(text) : text);
}

function scrubSpanValue(value: unknown): unknown {
  if (typeof value === "string") return scrubSpanText(value);
  if (Array.isArray(value)) return value.map(scrubSpanValue);
  // Sentry also accepts { value, unit } pairs.
  if (value !== null && typeof value === "object" && "value" in value) {
    return { ...value, value: scrubSpanValue(value.value) };
  }
  return value;
}

/** Runs on every timing record just before it is sent, in the browser and on the server. */
export function scrubSpan(span: Span): Span {
  const attributes: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(span.attributes ?? {})) {
    if (SPAN_ATTRIBUTE_DROPPED.test(key)) continue;
    const header = SPAN_HEADER.exec(key)?.[1]?.toLowerCase();
    if (header !== undefined && !SAFE_HEADERS.has(header)) continue;
    attributes[key] = scrubSpanValue(value);
  }
  // A span's name is usually "GET /sell"; make sure it can never carry a query string or an email address.
  return { ...span, name: redactText(stripQuery(span.name)), attributes } as Span;
}

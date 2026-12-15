import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { serverEnv, serverFeatures } from "@/lib/env.server";

/**
 * Rate limiting for everything a visitor can submit.
 *
 * With Upstash Redis configured, limits are shared across every server
 * instance. Without it, a small in-memory limiter still slows down abuse on
 * each instance, so forms are never left completely open.
 *
 * Limits fail OPEN: if Redis is unreachable, the request goes through. A
 * rate-limiter outage should not take the shop down with it.
 */

type Window = `${number} ${"s" | "m" | "h"}`;

const BUCKETS = {
  /** Contact and sell-to-us forms. */
  form: { limit: 5, window: "10 m" },
  newsletter: { limit: 5, window: "10 m" },
  /** Creating a checkout holds stock, so keep it tight. */
  checkout: { limit: 8, window: "10 m" },
  /** Cart price refresh and other light reads. */
  cart: { limit: 60, window: "1 m" },
  wishlist: { limit: 40, window: "1 m" },
  /** Typed searches and filters on the shop page. */
  search: { limit: 60, window: "1 m" },
  /** Saving account settings. */
  account: { limit: 10, window: "10 m" },
  /** Catch-all for /api routes, applied in proxy.ts. */
  api: { limit: 90, window: "1 m" },
  /** Signed-in admin writes. */
  admin: { limit: 120, window: "1 m" },
} as const satisfies Record<string, { limit: number; window: Window }>;

export type RateLimitBucket = keyof typeof BUCKETS;

export interface RateLimitResult {
  success: boolean;
  /** Seconds until the caller may try again (0 when allowed). */
  retryAfter: number;
}

const ALLOWED: RateLimitResult = { success: true, retryAfter: 0 };

const redis = serverFeatures.upstash
  ? new Redis({ url: serverEnv.upstashUrl!, token: serverEnv.upstashToken!, retry: { retries: 1 } })
  : null;

// Module scope, so the limiter's built-in cache of blocked callers survives between requests.
const limiters = new Map<RateLimitBucket, Ratelimit>();

function upstashLimiter(bucket: RateLimitBucket): Ratelimit | null {
  if (!redis) return null;
  let limiter = limiters.get(bucket);
  if (!limiter) {
    const { limit, window } = BUCKETS[bucket];
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, window),
      prefix: `pokecap:rl:${bucket}`,
      timeout: 1000,
      analytics: false,
    });
    limiters.set(bucket, limiter);
  }
  return limiter;
}

/* ----------------------------- in-memory fallback ----------------------------- */

const WINDOW_MS = { s: 1_000, m: 60_000, h: 3_600_000 } as const;
const MAX_TRACKED_KEYS = 5_000;
const hits = new Map<string, number[]>();

function windowMs(window: Window): number {
  const [amount, unit] = window.split(" ") as [string, keyof typeof WINDOW_MS];
  return Number(amount) * WINDOW_MS[unit];
}

function memoryLimit(bucket: RateLimitBucket, identifier: string, now: number): RateLimitResult {
  const { limit, window } = BUCKETS[bucket];
  const span = windowMs(window);
  const key = `${bucket}:${identifier}`;
  const recent = (hits.get(key) ?? []).filter((time) => now - time < span);

  if (recent.length >= limit) {
    hits.set(key, recent);
    return { success: false, retryAfter: Math.max(1, Math.ceil((recent[0]! + span - now) / 1000)) };
  }

  recent.push(now);
  // Re-insert so the Map keeps most recently used keys last, then trim the oldest.
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_TRACKED_KEYS) {
    const oldest = hits.keys().next().value;
    if (oldest !== undefined) hits.delete(oldest);
  }
  return ALLOWED;
}

/* ---------------------------------- public ---------------------------------- */

/**
 * @param bucket     which limit applies
 * @param identifier who is calling: an IP address, or a user ID when signed in
 */
export async function rateLimit(bucket: RateLimitBucket, identifier: string): Promise<RateLimitResult> {
  const limiter = upstashLimiter(bucket);
  if (!limiter) return memoryLimit(bucket, identifier, Date.now());

  try {
    const result = await limiter.limit(identifier);
    if (result.success) return ALLOWED;
    return { success: false, retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)) };
  } catch {
    return ALLOWED;
  }
}

/** Test hook: clears the in-memory limiter. */
export function __resetRateLimitMemory() {
  hits.clear();
}

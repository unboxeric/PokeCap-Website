import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Rate limiting (src/lib/security/rate-limit.ts). Without Upstash the limiter
 * counts in memory; with Upstash it asks Redis, and falls back to counting in
 * memory if Redis cannot be reached.
 */

const upstash = vi.hoisted(() => ({
  limit: vi.fn(),
  created: [] as { prefix: string; limiter: unknown }[],
  redisOptions: [] as unknown[],
}));
vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(options: unknown) {
      upstash.redisOptions.push(options);
    }
  },
}));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow(limit: number, window: string) {
      return { limit, window };
    }
    constructor(options: { prefix: string; limiter: unknown }) {
      upstash.created.push({ prefix: options.prefix, limiter: options.limiter });
    }
    limit(identifier: string) {
      return upstash.limit(identifier);
    }
  },
}));

const UPSTASH_NAMES = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"];

async function loadLimiter(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const name of UPSTASH_NAMES) vi.stubEnv(name, "");
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return import("@/lib/security/rate-limit");
}

const MINUTE = 60_000;
const START = new Date("2026-12-15T15:00:00Z").getTime();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(START);
  upstash.limit.mockReset();
  upstash.created.length = 0;
  upstash.redisOptions.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the in-memory limiter for the public forms (5 tries in 10 minutes)", () => {
  it("lets the first five tries through and refuses the sixth", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect(await rateLimit("form", "203.0.113.7"), `try ${attempt}`).toEqual({ success: true, retryAfter: 0 });
    }
    const sixth = await rateLimit("form", "203.0.113.7");
    expect(sixth.success).toBe(false);
    expect(sixth.retryAfter).toBe(600);
  });

  it("says how many seconds remain until the oldest try drops out of the window", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "a");
    vi.setSystemTime(START + 4 * MINUTE);
    expect((await rateLimit("form", "a")).retryAfter).toBe(360);
    vi.setSystemTime(START + 10 * MINUTE - 500);
    // Rounded up, and never "0 seconds" while still refusing.
    expect(await rateLimit("form", "a")).toEqual({ success: false, retryAfter: 1 });
  });

  it("still refuses one millisecond before the window ends, and allows again exactly when it ends", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "a");
    vi.setSystemTime(START + 10 * MINUTE - 1);
    expect((await rateLimit("form", "a")).success).toBe(false);
    vi.setSystemTime(START + 10 * MINUTE);
    expect((await rateLimit("form", "a")).success).toBe(true);
  });

  it("slides: each try frees up ten minutes after it was made, not all at once", async () => {
    const { rateLimit } = await loadLimiter();
    // One try a minute for five minutes.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      vi.setSystemTime(START + attempt * MINUTE);
      await rateLimit("form", "a");
    }
    // Ten minutes after the first try: exactly one slot is free again.
    vi.setSystemTime(START + 10 * MINUTE);
    expect((await rateLimit("form", "a")).success).toBe(true);
    const next = await rateLimit("form", "a");
    expect(next.success).toBe(false);
    // The next slot frees ten minutes after the SECOND try, one minute from now.
    expect(next.retryAfter).toBe(60);
  });

  it("does not let refused tries push the wait further out", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "a");
    for (let hammer = 1; hammer <= 50; hammer += 1) {
      vi.setSystemTime(START + hammer * 1000);
      expect((await rateLimit("form", "a")).success).toBe(false);
    }
    vi.setSystemTime(START + 10 * MINUTE);
    expect((await rateLimit("form", "a")).success).toBe(true);
  });

  it("counts each visitor separately", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "203.0.113.7");
    expect((await rateLimit("form", "203.0.113.7")).success).toBe(false);
    expect((await rateLimit("form", "203.0.113.8")).success).toBe(true);
  });

  it("counts each kind of limit separately, so a blocked form does not block the admin area", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 6; attempt += 1) await rateLimit("form", "same");
    expect((await rateLimit("form", "same")).success).toBe(false);
    expect((await rateLimit("admin", "same")).success).toBe(true);
    expect((await rateLimit("api", "same")).success).toBe(true);
  });

  it("does not confuse a visitor whose address looks like another bucket's key", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "x");
    // "admin" bucket + identifier "form:x" must not collide with the "form" bucket for "x".
    expect((await rateLimit("form", "form:x")).success).toBe(true);
  });

  it("starts from nothing after the test hook clears it", async () => {
    const { rateLimit, __resetRateLimitMemory } = await loadLimiter();
    for (let attempt = 0; attempt < 6; attempt += 1) await rateLimit("form", "a");
    __resetRateLimitMemory();
    expect((await rateLimit("form", "a")).success).toBe(true);
  });

  it("keeps limiting the most recent visitors when very many different ones arrive", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "first");
    for (let visitor = 0; visitor < 5000; visitor += 1) await rateLimit("form", `visitor-${visitor}`);
    // The newest are still tracked: four more tries, then refused.
    for (let attempt = 0; attempt < 4; attempt += 1) await rateLimit("form", "visitor-4999");
    expect((await rateLimit("form", "visitor-4999")).success).toBe(false);
    // The oldest was forgotten to keep memory bounded; it simply starts counting again.
    expect((await rateLimit("form", "first")).success).toBe(true);
  });
});

describe("the other in-memory limits", () => {
  it("allows a signed-in admin 120 writes a minute, then asks them to wait", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 120; attempt += 1) {
      expect((await rateLimit("admin", "user_1")).success).toBe(true);
    }
    expect(await rateLimit("admin", "user_1")).toEqual({ success: false, retryAfter: 60 });
    vi.setSystemTime(START + MINUTE);
    expect((await rateLimit("admin", "user_1")).success).toBe(true);
  });

  it("allows 90 API calls a minute from one address", async () => {
    const { rateLimit } = await loadLimiter();
    for (let attempt = 0; attempt < 90; attempt += 1) {
      expect((await rateLimit("api", "203.0.113.7")).success).toBe(true);
    }
    expect((await rateLimit("api", "203.0.113.7")).success).toBe(false);
  });

  it("does not use Upstash at all when it is not configured, or only half configured", async () => {
    const none = await loadLimiter();
    await none.rateLimit("form", "a");
    const half = await loadLimiter({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io" });
    await half.rateLimit("form", "a");
    expect(upstash.redisOptions).toEqual([]);
    expect(upstash.limit).not.toHaveBeenCalled();
  });
});

describe("with Upstash Redis configured", () => {
  const ENV = { UPSTASH_REDIS_REST_URL: "https://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "token-value" };

  it("asks Redis, with the same limits as the in-memory limiter and one prefix per bucket", async () => {
    upstash.limit.mockResolvedValue({ success: true, reset: 0 });
    const { rateLimit } = await loadLimiter(ENV);
    expect(await rateLimit("form", "203.0.113.7")).toEqual({ success: true, retryAfter: 0 });
    await rateLimit("admin", "user_1");
    await rateLimit("api", "203.0.113.7");
    expect(upstash.limit).toHaveBeenNthCalledWith(1, "203.0.113.7");
    expect(upstash.created).toEqual([
      { prefix: "pokecap:rl:form", limiter: { limit: 5, window: "10 m" } },
      { prefix: "pokecap:rl:admin", limiter: { limit: 120, window: "1 m" } },
      { prefix: "pokecap:rl:api", limiter: { limit: 90, window: "1 m" } },
    ]);
  });

  it("reuses one limiter per bucket instead of building a new one for every request", async () => {
    upstash.limit.mockResolvedValue({ success: true, reset: 0 });
    const { rateLimit } = await loadLimiter(ENV);
    for (let attempt = 0; attempt < 5; attempt += 1) await rateLimit("form", "a");
    expect(upstash.created).toHaveLength(1);
    expect(upstash.redisOptions).toHaveLength(1);
  });

  it("also accepts the names Vercel's KV integration uses for the same two values", async () => {
    upstash.limit.mockResolvedValue({ success: true, reset: 0 });
    const { rateLimit } = await loadLimiter({ KV_REST_API_URL: "https://kv.upstash.io", KV_REST_API_TOKEN: "kv-token" });
    await rateLimit("form", "a");
    expect(upstash.redisOptions[0]).toMatchObject({ url: "https://kv.upstash.io", token: "kv-token" });
  });

  it("refuses when Redis says the limit is reached, with the seconds until it resets", async () => {
    upstash.limit.mockResolvedValue({ success: false, reset: START + 90_500 });
    const { rateLimit } = await loadLimiter(ENV);
    expect(await rateLimit("form", "a")).toEqual({ success: false, retryAfter: 91 });
  });

  it("never says 'retry in 0 seconds' while refusing", async () => {
    upstash.limit.mockResolvedValue({ success: false, reset: START - 5000 });
    const { rateLimit } = await loadLimiter(ENV);
    expect(await rateLimit("form", "a")).toEqual({ success: false, retryAfter: 1 });
  });

  it("lets the request through when Redis cannot be reached, so an outage does not take the forms down", async () => {
    upstash.limit.mockRejectedValue(new Error("ECONNREFUSED"));
    const { rateLimit } = await loadLimiter(ENV);
    expect(await rateLimit("form", "a")).toEqual({ success: true, retryAfter: 0 });
    expect(await rateLimit("admin", "user_1")).toEqual({ success: true, retryAfter: 0 });
  });

  // Attack: make Redis fail (flood it until the Upstash plan's request quota runs out, or it is simply down)
  // and every limit is gone, so one address can send the forms without end. While Redis is unusable the
  // in-memory limiter must take over, so the forms stay up AND limited.
  it("falls back to the in-memory limit while Redis is failing, instead of lifting every limit", async () => {
    upstash.limit.mockRejectedValue(new Error("ERR max requests limit exceeded"));
    const { rateLimit } = await loadLimiter(ENV);
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect((await rateLimit("form", "203.0.113.7")).success, `try ${attempt}`).toBe(true);
    }
    expect(await rateLimit("form", "203.0.113.7")).toEqual({ success: false, retryAfter: 600 });
  });

  it("falls back to the in-memory limit when Redis answers too slowly (Upstash then allows by default)", async () => {
    upstash.limit.mockResolvedValue({ success: true, reset: 0, reason: "timeout" });
    const { rateLimit } = await loadLimiter(ENV);
    for (let attempt = 1; attempt <= 5; attempt += 1) await rateLimit("form", "203.0.113.7");
    expect((await rateLimit("form", "203.0.113.7")).success).toBe(false);
  });

  it("does not count Redis-approved requests in memory, so the shared limit stays the only one when Redis is fine", async () => {
    upstash.limit.mockResolvedValue({ success: true, reset: 0 });
    const { rateLimit } = await loadLimiter(ENV);
    for (let attempt = 1; attempt <= 5; attempt += 1) await rateLimit("form", "203.0.113.7");
    upstash.limit.mockRejectedValue(new Error("ECONNREFUSED"));
    expect((await rateLimit("form", "203.0.113.7")).success).toBe(true);
  });
});

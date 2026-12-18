import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Environment handling (src/lib/env.ts and src/lib/env.server.ts): where the
 * site lives, which services are switched on, and the local preview switch.
 * Both files read the environment once when they load, so each case loads a
 * fresh copy.
 */

const NAMES = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_VERCEL_ENV",
  "NEXT_PUBLIC_VERCEL_URL",
  "NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN",
  "NEXT_PUBLIC_POSTHOG_KEY",
  "NEXT_PUBLIC_POSTHOG_HOST",
  "NEXT_PUBLIC_SENTRY_DSN",
  "CLERK_SECRET_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "ADMIN_USER_IDS",
  "ADMIN_EMAILS",
  "ADMIN_DEMO_PREVIEW",
] as const;

type Env = Partial<Record<(typeof NAMES)[number] | "NODE_ENV", string>>;

function setEnv(env: Env) {
  vi.resetModules();
  for (const name of NAMES) vi.stubEnv(name, "");
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
}

async function loadPublic(env: Env = {}) {
  setEnv(env);
  return import("@/lib/env");
}

async function loadServer(env: Env = {}) {
  setEnv(env);
  return import("@/lib/env.server");
}

afterEach(() => {
  vi.resetModules();
});

describe("where the site lives", () => {
  it("is localhost when nothing is set", async () => {
    expect((await loadPublic()).publicEnv.siteUrl).toBe("http://localhost:3000");
  });

  it("uses an explicit address above everything else", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_SITE_URL: "https://pokecap.ca",
      NEXT_PUBLIC_VERCEL_ENV: "production",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "pokecap.vercel.app",
      NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app",
    });
    expect(publicEnv.siteUrl).toBe("https://pokecap.ca");
  });

  it("uses an explicit address on a preview deployment too", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_SITE_URL: "https://staging.pokecap.ca",
      NEXT_PUBLIC_VERCEL_ENV: "preview",
      NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app",
    });
    expect(publicEnv.siteUrl).toBe("https://staging.pokecap.ca");
  });

  it("tidies an explicit address: no spaces around it, no slash at the end", async () => {
    expect((await loadPublic({ NEXT_PUBLIC_SITE_URL: "  https://pokecap.ca/  " })).publicEnv.siteUrl).toBe(
      "https://pokecap.ca",
    );
    expect((await loadPublic({ NEXT_PUBLIC_SITE_URL: "https://pokecap.ca///" })).publicEnv.siteUrl).toBe(
      "https://pokecap.ca",
    );
  });

  it("ignores an explicit address made only of spaces", async () => {
    const { publicEnv } = await loadPublic({ NEXT_PUBLIC_SITE_URL: "   ", NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app" });
    expect(publicEnv.siteUrl).toBe("https://pokecap-abc123.vercel.app");
  });

  it("uses the production domain in production, not the one-off deployment address", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_VERCEL_ENV: "production",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "pokecap.ca",
      NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app",
    });
    expect(publicEnv.siteUrl).toBe("https://pokecap.ca");
  });

  it("uses a preview's own address on a preview, so its links stay on the preview", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_VERCEL_ENV: "preview",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "pokecap.ca",
      NEXT_PUBLIC_VERCEL_URL: "pokecap-git-new-page.vercel.app",
    });
    expect(publicEnv.siteUrl).toBe("https://pokecap-git-new-page.vercel.app");
  });

  it("falls back to the deployment address in production when no production domain is known", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_VERCEL_ENV: "production",
      NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app",
    });
    expect(publicEnv.siteUrl).toBe("https://pokecap-abc123.vercel.app");
  });

  it("does not use the production domain outside production", async () => {
    const { publicEnv } = await loadPublic({
      NEXT_PUBLIC_VERCEL_ENV: "development",
      NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "pokecap.ca",
    });
    expect(publicEnv.siteUrl).toBe("http://localhost:3000");
  });

  it("always gives an address that can be parsed and has no slash at the end", async () => {
    const cases: Env[] = [
      {},
      { NEXT_PUBLIC_SITE_URL: "https://pokecap.ca/" },
      { NEXT_PUBLIC_VERCEL_URL: "pokecap-abc123.vercel.app" },
      { NEXT_PUBLIC_VERCEL_ENV: "production", NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "pokecap.ca" },
    ];
    for (const env of cases) {
      const { siteUrl } = (await loadPublic(env)).publicEnv;
      expect(() => new URL(siteUrl)).not.toThrow();
      expect(siteUrl.endsWith("/")).toBe(false);
    }
  });
});

describe("with an empty environment (demo mode)", () => {
  it("loads without throwing and switches every service off", async () => {
    const { features, publicEnv } = await loadPublic();
    expect(features).toEqual({ clerk: false, supabase: false, posthog: false, sentry: false });
    expect(publicEnv).toMatchObject({
      clerkPublishableKey: undefined,
      supabaseUrl: undefined,
      posthogKey: undefined,
      sentryDsn: undefined,
      posthogHost: "https://us.i.posthog.com",
    });
  });

  it("switches every server-side service off too, with nobody listed as an admin", async () => {
    const { serverFeatures, serverEnv } = await loadServer();
    expect(serverFeatures).toEqual({
      clerk: false,
      supabase: false,
      posthog: false,
      sentry: false,
      supabaseAdmin: false,
      upstash: false,
    });
    expect(serverEnv.adminUserIds).toEqual([]);
    expect(serverEnv.adminEmails).toEqual([]);
    expect(serverEnv.supabaseSecretKey).toBeUndefined();
    expect(serverEnv.clerkSecretKey).toBeUndefined();
  });

  it("treats values made only of spaces as not set", async () => {
    const { features } = await loadPublic({
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "  ",
      NEXT_PUBLIC_SUPABASE_URL: "\t",
      NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: " ",
      NEXT_PUBLIC_SENTRY_DSN: "\n",
    });
    expect(features).toEqual({ clerk: false, supabase: false, posthog: false, sentry: false });
  });
});

describe("switching services on", () => {
  it("switches each public feature on by its own key, and no other", async () => {
    expect((await loadPublic({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x" })).features).toEqual({
      clerk: true,
      supabase: false,
      posthog: false,
      sentry: false,
    });
    expect((await loadPublic({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" })).features.supabase).toBe(true);
    expect((await loadPublic({ NEXT_PUBLIC_SENTRY_DSN: "https://k@o1.ingest.sentry.io/1" })).features.sentry).toBe(true);
  });

  it("accepts either name for the PostHog token, preferring the newer one", async () => {
    expect((await loadPublic({ NEXT_PUBLIC_POSTHOG_KEY: "phc_old" })).publicEnv.posthogKey).toBe("phc_old");
    const both = await loadPublic({ NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "phc_new", NEXT_PUBLIC_POSTHOG_KEY: "phc_old" });
    expect(both.publicEnv.posthogKey).toBe("phc_new");
    expect(both.features.posthog).toBe(true);
  });

  it("needs both Clerk keys before sign-in counts as on for the server", async () => {
    expect((await loadServer({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x" })).serverFeatures.clerk).toBe(false);
    expect((await loadServer({ CLERK_SECRET_KEY: "sk_test_x" })).serverFeatures.clerk).toBe(false);
    expect(
      (await loadServer({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x", CLERK_SECRET_KEY: "sk_test_x" })).serverFeatures
        .clerk,
    ).toBe(true);
  });

  it("needs both the project address and the secret key before the database counts as connected", async () => {
    expect((await loadServer({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" })).serverFeatures.supabaseAdmin).toBe(
      false,
    );
    expect((await loadServer({ SUPABASE_SECRET_KEY: "sb_secret_x" })).serverFeatures.supabaseAdmin).toBe(false);
    const both = await loadServer({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x" });
    expect(both.serverFeatures.supabaseAdmin).toBe(true);
  });

  it("accepts the older name for the database secret key, preferring the newer one", async () => {
    const older = await loadServer({ SUPABASE_SERVICE_ROLE_KEY: "old-key" });
    expect(older.serverEnv.supabaseSecretKey).toBe("old-key");
    const both = await loadServer({ SUPABASE_SECRET_KEY: "new-key", SUPABASE_SERVICE_ROLE_KEY: "old-key" });
    expect(both.serverEnv.supabaseSecretKey).toBe("new-key");
  });

  it("needs both the address and the token before rate limiting counts as shared", async () => {
    expect((await loadServer({ UPSTASH_REDIS_REST_URL: "https://x.upstash.io" })).serverFeatures.upstash).toBe(false);
    expect((await loadServer({ UPSTASH_REDIS_REST_TOKEN: "t" })).serverFeatures.upstash).toBe(false);
    expect(
      (await loadServer({ UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" })).serverFeatures
        .upstash,
    ).toBe(true);
    expect((await loadServer({ KV_REST_API_URL: "https://x.upstash.io", KV_REST_API_TOKEN: "t" })).serverFeatures.upstash).toBe(
      true,
    );
  });
});

describe("the list of admins", () => {
  it("reads comma-separated email addresses, trimmed and lower-cased, skipping blanks", async () => {
    const { serverEnv } = await loadServer({ ADMIN_EMAILS: " Owner@PokeCap.ca ,, staff@pokecap.ca ,  " });
    expect(serverEnv.adminEmails).toEqual(["owner@pokecap.ca", "staff@pokecap.ca"]);
  });

  it("reads comma-separated user IDs, trimmed, exactly as written", async () => {
    const { serverEnv } = await loadServer({ ADMIN_USER_IDS: " user_2AbC , user_3DeF,," });
    expect(serverEnv.adminUserIds).toEqual(["user_2AbC", "user_3DeF"]);
  });

  it("lists nobody for a value made only of commas and spaces", async () => {
    const { serverEnv } = await loadServer({ ADMIN_EMAILS: " , , ", ADMIN_USER_IDS: "," });
    expect(serverEnv.adminEmails).toEqual([]);
    expect(serverEnv.adminUserIds).toEqual([]);
  });
});

describe("the local preview with sample data", () => {
  const CLERK = { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x", CLERK_SECRET_KEY: "sk_test_x" } as const;
  const DATABASE = { NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x" } as const;

  it("is on under `next dev` with ADMIN_DEMO_PREVIEW=1, no sign-in and no database key", async () => {
    expect((await loadServer({ NODE_ENV: "development", ADMIN_DEMO_PREVIEW: "1" })).isDevPreview).toBe(true);
  });

  it("can never be on in a production build, whatever else is set", async () => {
    expect((await loadServer({ NODE_ENV: "production", ADMIN_DEMO_PREVIEW: "1" })).isDevPreview).toBe(false);
  });

  it("is off under the test runner", async () => {
    expect((await loadServer({ NODE_ENV: "test", ADMIN_DEMO_PREVIEW: "1" })).isDevPreview).toBe(false);
  });

  it("is off under `next dev` unless it was asked for", async () => {
    expect((await loadServer({ NODE_ENV: "development" })).isDevPreview).toBe(false);
  });

  it.each(["0", "true", "yes", "on", " 1", "1 ", "11", "TRUE"])(
    "is asked for only by exactly \"1\", not by %j",
    async (value) => {
      expect((await loadServer({ NODE_ENV: "development", ADMIN_DEMO_PREVIEW: value })).isDevPreview).toBe(false);
    },
  );

  it("is off as soon as sign-in is configured, so real accounts are never bypassed", async () => {
    expect((await loadServer({ NODE_ENV: "development", ADMIN_DEMO_PREVIEW: "1", ...CLERK })).isDevPreview).toBe(false);
  });

  it("is off as soon as the database key is set, so real data is never opened without sign-in", async () => {
    expect((await loadServer({ NODE_ENV: "development", ADMIN_DEMO_PREVIEW: "1", ...DATABASE })).isDevPreview).toBe(
      false,
    );
    const olderName = await loadServer({
      NODE_ENV: "development",
      ADMIN_DEMO_PREVIEW: "1",
      NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "old-key",
    });
    expect(olderName.isDevPreview).toBe(false);
  });

  it("is off with everything configured, in development and in production", async () => {
    for (const NODE_ENV of ["development", "production"]) {
      const env = await loadServer({ NODE_ENV, ADMIN_DEMO_PREVIEW: "1", ...CLERK, ...DATABASE });
      expect(env.isDevPreview, NODE_ENV).toBe(false);
    }
  });

  it("stays on with only half of a service configured, where there is still nothing real to protect", async () => {
    // A publishable key alone cannot sign anyone in; a project address alone cannot read the database.
    const half = await loadServer({
      NODE_ENV: "development",
      ADMIN_DEMO_PREVIEW: "1",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x",
      NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
    });
    expect(half.isDevPreview).toBe(true);
    expect(half.serverFeatures.supabaseAdmin).toBe(false);
  });
});

describe("the admin session in the local preview", () => {
  it("lets the preview admin in only while the preview is on; otherwise nobody is an admin without sign-in", async () => {
    vi.doMock("@clerk/nextjs/server", () => ({ auth: vi.fn(), currentUser: vi.fn() }));
    vi.doMock("next/navigation", () => ({
      notFound: () => {
        throw new Error("NOT_FOUND");
      },
      redirect: (to: string) => {
        throw new Error(`REDIRECT ${to}`);
      },
    }));

    setEnv({ NODE_ENV: "development", ADMIN_DEMO_PREVIEW: "1" });
    const preview = await import("@/lib/auth/session");
    expect(preview.isAdminPreview()).toBe(true);
    expect(await preview.getAdminSession()).toMatchObject({ isAdmin: true, userId: "preview_admin" });
    expect(await preview.requireAdmin("/admin")).toMatchObject({ isAdmin: true });

    setEnv({ NODE_ENV: "production", ADMIN_DEMO_PREVIEW: "1" });
    const production = await import("@/lib/auth/session");
    expect(production.isAdminPreview()).toBe(false);
    expect(await production.getAdminSession()).toBeNull();
    await expect(production.requireAdmin("/admin")).rejects.toThrow("NOT_FOUND");

    vi.doUnmock("@clerk/nextjs/server");
    vi.doUnmock("next/navigation");
  });
});

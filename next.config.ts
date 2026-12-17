import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { withSentryConfig } from "@sentry/nextjs/config";
import { posthogProxyRewrites } from "./src/lib/analytics/posthog-hosts";
import { pictureCacheHeaderRules } from "./src/lib/observability/picture-cache-headers";
import { securityHeaderRules } from "./src/lib/observability/security-headers";

/** An environment variable, or undefined when it is missing or blank. */
const env = (name: string) => process.env[name]?.trim() || undefined;

const sentryDsn = env("NEXT_PUBLIC_SENTRY_DSN");
const posthogToken = env("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN") ?? env("NEXT_PUBLIC_POSTHOG_KEY");
/** Source maps (readable error locations) are only uploaded when all three are set, normally on Vercel. */
const canUploadSourceMaps = Boolean(env("SENTRY_AUTH_TOKEN") && env("SENTRY_ORG") && env("SENTRY_PROJECT"));

function createConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    cacheComponents: true,
    partialPrefetching: true,
    reactCompiler: true,
    // Do not advertise the framework in an "X-Powered-By" header.
    poweredByHeader: false,
    images: {
      // Modern formats first: AVIF is smallest, WebP is the fallback; browsers that take neither get the original.
      formats: ["image/avif", "image/webp"],
      // Screen widths to make copies at, up to 4K (3840), so the large photos stay sharp on big screens.
      // 480 is the width card photos are fetched at (see CARD_IMAGE_SIZES in card-art.tsx). Phones are never sent 3840:
      // MediaImage needs a `sizes` value, and a phone's 100vw is under 1200 pixels even on a 3x screen.
      deviceSizes: [480, 640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3840],
      // Small images (icons, logos, card photos) are made at these widths.
      imageSizes: [32, 48, 64, 96, 128, 256, 384, 480],
      // Optimised copies are kept for 30 days (the default is 4 hours); the files never change under the same name.
      // On pokecap.ca this alone still told browsers max-age=0: see picture-cache-headers.ts for what they are told.
      minimumCacheTTL: 60 * 60 * 24 * 30,
    },
    // PostHog's addresses end in a slash (/ingest/e/). Without this, Next.js would redirect them and lose the data.
    skipTrailingSlashRedirect: true,
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },

    /**
     * Security headers, including the Content-Security-Policy, then how long
     * browsers may keep the pictures in public/. The rules and the reasons
     * behind them are in src/lib/observability/security-headers.ts and
     * src/lib/observability/picture-cache-headers.ts.
     */
    async headers() {
      return [
        ...securityHeaderRules({
          isDev,
          clerkPublishableKey: env("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"),
          upgradeInsecureRequests: !isDev && Boolean(process.env.VERCEL),
        }),
        ...pictureCacheHeaderRules({ isDev }),
      ];
    },

    /**
     * Analytics goes through this site's own address (/ingest) and is passed
     * on to PostHog from here. With no PostHog token there is nothing to pass
     * on, so the path does not exist.
     */
    async rewrites() {
      return posthogToken ? posthogProxyRewrites(env("NEXT_PUBLIC_POSTHOG_HOST")) : [];
    },
  };
}

/**
 * Sentry's build step (it names the release and uploads source maps) is only
 * added when error monitoring is switched on. Without NEXT_PUBLIC_SENTRY_DSN
 * the site builds exactly as if Sentry were not installed, and the build never
 * needs SENTRY_AUTH_TOKEN.
 */
const nextConfig = sentryDsn
  ? withSentryConfig(createConfig, {
      org: env("SENTRY_ORG"),
      project: env("SENTRY_PROJECT"),
      authToken: env("SENTRY_AUTH_TOKEN"),
      silent: !process.env.CI,
      telemetry: false,
      // Never leave source maps in the public build output: upload them and delete them, or do not make them.
      sourcemaps: canUploadSourceMaps ? { delete: true } : { upload: false, injectDebugIds: false },
      // A Sentry outage must not stop a deploy.
      errorHandler: (error) => {
        console.warn(`[sentry] Could not upload source maps; the build continues. ${error.message}`);
      },
    })
  : createConfig;

export default nextConfig;

import "server-only";
import { features, publicEnv } from "./env";

/**
 * Secrets. Importing this file from a Client Component is a build error
 * (enforced by the "server-only" import above).
 */
const clean = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export const serverEnv = {
  clerkSecretKey: clean(process.env.CLERK_SECRET_KEY),
  clerkWebhookSecret: clean(process.env.CLERK_WEBHOOK_SIGNING_SECRET),
  supabaseSecretKey: clean(process.env.SUPABASE_SECRET_KEY) ?? clean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  stripeSecretKey: clean(process.env.STRIPE_SECRET_KEY),
  stripeWebhookSecret: clean(process.env.STRIPE_WEBHOOK_SECRET),
  upstashUrl: clean(process.env.UPSTASH_REDIS_REST_URL) ?? clean(process.env.KV_REST_API_URL),
  upstashToken: clean(process.env.UPSTASH_REDIS_REST_TOKEN) ?? clean(process.env.KV_REST_API_TOKEN),
  /** Shared secret for scheduled jobs (Vercel Cron sends it as a bearer token). */
  cronSecret: clean(process.env.CRON_SECRET),
  /** Comma-separated Clerk user IDs that may open /admin (in addition to role metadata). */
  adminUserIds: (clean(process.env.ADMIN_USER_IDS) ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
} as const;

export const serverFeatures = {
  ...features,
  clerk: features.clerk && Boolean(serverEnv.clerkSecretKey),
  /** Privileged database access (order writes, admin). */
  supabaseAdmin: features.supabase && Boolean(serverEnv.supabaseSecretKey),
  stripe: Boolean(serverEnv.stripeSecretKey),
  stripeWebhook: Boolean(serverEnv.stripeSecretKey && serverEnv.stripeWebhookSecret),
  upstash: Boolean(serverEnv.upstashUrl && serverEnv.upstashToken),
} as const;

export { publicEnv };

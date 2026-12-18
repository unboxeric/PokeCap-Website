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
  supabaseSecretKey: clean(process.env.SUPABASE_SECRET_KEY) ?? clean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  upstashUrl: clean(process.env.UPSTASH_REDIS_REST_URL) ?? clean(process.env.KV_REST_API_URL),
  upstashToken: clean(process.env.UPSTASH_REDIS_REST_TOKEN) ?? clean(process.env.KV_REST_API_TOKEN),
  /** Comma-separated Clerk user IDs that may open /admin (in addition to the "admin" role in Clerk). */
  adminUserIds: (clean(process.env.ADMIN_USER_IDS) ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
  /**
   * Comma-separated email addresses that may open /admin. The easy way to name
   * the owner: no ID to look up. The address must be the account's primary
   * email in Clerk and must have been verified there.
   */
  adminEmails: (clean(process.env.ADMIN_EMAILS) ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  /**
   * Email notices to the owner when a form is sent (src/lib/notify). Both
   * RESEND_API_KEY and NOTIFY_EMAIL must be set, or no email is sent.
   */
  resendApiKey: clean(process.env.RESEND_API_KEY),
  /** The one address that receives the notices. */
  notifyEmail: clean(process.env.NOTIFY_EMAIL),
  /** Optional sender, for example "PokeCap <notices@pokecap.ca>" once the domain is verified in Resend. */
  notifyFrom: clean(process.env.NOTIFY_FROM_EMAIL),
} as const;

export const serverFeatures = {
  ...features,
  clerk: features.clerk && Boolean(serverEnv.clerkSecretKey),
  /** Database access with the secret key: saving form submissions and the admin area. */
  supabaseAdmin: features.supabase && Boolean(serverEnv.supabaseSecretKey),
  upstash: Boolean(serverEnv.upstashUrl && serverEnv.upstashToken),
} as const;

/**
 * Local preview with sample data, for development only.
 *
 * It is on only when ALL of these hold: the app runs under `next dev`,
 * ADMIN_DEMO_PREVIEW=1 is set, Clerk is not configured and no database secret
 * key is configured. In that state there are no real accounts and no real
 * data to protect: the admin area opens and shows sample rows, and the public
 * schedule shows sample dates. It can never be on in a production build
 * (Vercel always builds with NODE_ENV=production).
 */
export const isDevPreview =
  process.env.NODE_ENV === "development" &&
  process.env.ADMIN_DEMO_PREVIEW === "1" &&
  !serverFeatures.clerk &&
  !serverFeatures.supabaseAdmin;

export { publicEnv };

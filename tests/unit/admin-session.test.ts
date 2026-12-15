import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Who counts as an admin. Clerk itself is mocked; what is under test is the
 * rule in src/lib/auth/session.ts.
 */
const auth = vi.fn();
const currentUser = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({ auth: () => auth(), currentUser: () => currentUser() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

async function loadSession(env: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_ZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk");
  vi.stubEnv("CLERK_SECRET_KEY", "sk_test_example");
  vi.stubEnv("ADMIN_USER_IDS", "");
  vi.stubEnv("ADMIN_EMAILS", "");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("@/lib/auth/session");
}

const signedIn = (userId = "user_visitor", role?: string) => ({
  isAuthenticated: true,
  userId,
  sessionClaims: role ? { metadata: { role } } : {},
});
const userWithEmail = (emailAddress: string, status: string) => ({
  primaryEmailAddress: { emailAddress, verification: { status } },
});

beforeEach(() => {
  auth.mockReset();
  currentUser.mockReset();
});

describe("getSession", () => {
  it("treats a signed-out visitor as nobody", async () => {
    const { getSession } = await loadSession({});
    auth.mockResolvedValue({ isAuthenticated: false, userId: null });
    await expect(getSession()).resolves.toMatchObject({ isAuthenticated: false, isAdmin: false });
  });

  it("does not make a signed-in stranger an admin", async () => {
    const { getSession } = await loadSession({ ADMIN_EMAILS: "owner@example.com", ADMIN_USER_IDS: "user_owner" });
    auth.mockResolvedValue(signedIn("user_stranger"));
    currentUser.mockResolvedValue(userWithEmail("stranger@example.com", "verified"));
    await expect(getSession()).resolves.toMatchObject({ isAuthenticated: true, isAdmin: false });
  });

  it("accepts a user ID on the list", async () => {
    const { getSession } = await loadSession({ ADMIN_USER_IDS: "user_a, user_owner" });
    auth.mockResolvedValue(signedIn("user_owner"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: true });
  });

  it("accepts the admin role from Clerk", async () => {
    const { getSession } = await loadSession({});
    auth.mockResolvedValue(signedIn("user_x", "admin"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: true, role: "admin" });
  });

  it("does not treat the staff role as admin", async () => {
    const { getSession } = await loadSession({});
    auth.mockResolvedValue(signedIn("user_x", "staff"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: false, role: "staff" });
  });

  it("accepts a verified primary email on the list, whatever its letter case", async () => {
    const { getSession } = await loadSession({ ADMIN_EMAILS: " Owner@Example.com " });
    auth.mockResolvedValue(signedIn());
    currentUser.mockResolvedValue(userWithEmail("owner@example.COM", "verified"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: true });
  });

  it("refuses a listed email that has not been verified", async () => {
    const { getSession } = await loadSession({ ADMIN_EMAILS: "owner@example.com" });
    auth.mockResolvedValue(signedIn());
    currentUser.mockResolvedValue(userWithEmail("owner@example.com", "unverified"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: false });
  });

  it("refuses when Clerk cannot be asked for the email", async () => {
    const { getSession } = await loadSession({ ADMIN_EMAILS: "owner@example.com" });
    auth.mockResolvedValue(signedIn());
    currentUser.mockRejectedValue(new Error("network"));
    await expect(getSession()).resolves.toMatchObject({ isAdmin: false });
  });

  it("does not ask Clerk for the email when no emails are listed", async () => {
    const { getSession } = await loadSession({});
    auth.mockResolvedValue(signedIn());
    await getSession();
    expect(currentUser).not.toHaveBeenCalled();
  });
});

describe("requireAdmin and getAdminSession", () => {
  it("sends a signed-out visitor to sign in and back", async () => {
    const { requireAdmin } = await loadSession({});
    auth.mockResolvedValue({ isAuthenticated: false, userId: null });
    await expect(requireAdmin("/admin/schedule")).rejects.toThrow("REDIRECT /sign-in?redirect_url=%2Fadmin%2Fschedule");
  });

  it("shows a signed-in stranger a 404, not a refusal", async () => {
    const { requireAdmin, getAdminSession } = await loadSession({});
    auth.mockResolvedValue(signedIn());
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
    await expect(getAdminSession()).resolves.toBeNull();
  });

  it("is a 404 for everyone when sign-in is not configured", async () => {
    const { requireAdmin, getAdminSession } = await loadSession({ CLERK_SECRET_KEY: "" });
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
    await expect(getAdminSession()).resolves.toBeNull();
    expect(auth).not.toHaveBeenCalled();
  });
});

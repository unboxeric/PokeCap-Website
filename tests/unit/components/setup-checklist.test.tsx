import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SetupPage from "@/app/admin/setup/page";
import type { OwnerCheck, OwnerTodo } from "@/lib/admin/owner-todos";
import type { SetupItem } from "@/lib/admin/setup";

/*
 * The Setup page is a Server Component: it waits for the admin check, then
 * draws. The check and the list of services need a server, so the test plays
 * them. Everything on screen is the page's own.
 */
const { setup } = vi.hoisted(() => ({
  setup: {
    items: [] as SetupItem[],
    todos: [] as OwnerTodo[],
    checks: [] as OwnerCheck[],
    adminPage: vi.fn<(returnTo: string) => Promise<{ preview: boolean }>>(async () => ({ preview: false })),
  },
}));
vi.mock("@/lib/admin/guard", () => ({ adminPage: (returnTo: string) => setup.adminPage(returnTo) }));
vi.mock("@/lib/admin/setup", () => ({ setupItems: () => setup.items }));
vi.mock("@/lib/admin/owner-todos", () => ({ ownerTodos: () => setup.todos, ownerChecks: () => setup.checks }));

const database: SetupItem = {
  key: "database",
  name: "Database (Supabase)",
  purpose: "Keeps the sell requests, the contact messages and the vending schedule.",
  ready: true,
  status: "Connected. The forms save what people send.",
  settings: ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY"],
};
const signIn: SetupItem = {
  key: "sign-in",
  name: "Sign-in (Clerk)",
  purpose: "Lets you open this admin area.",
  ready: false,
  status: "Not switched on. Add both Clerk keys.",
  settings: ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"],
};
const analytics: SetupItem = {
  key: "analytics",
  name: "Visitor statistics (PostHog)",
  purpose: "Shows which pages people read.",
  ready: false,
  status: "Not connected. The site works the same.",
  settings: ["NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"],
};

async function renderPage() {
  // React warns that an async component is being drawn in a browser; that is exactly what this test does on purpose.
  vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => {
    render(<SetupPage />);
  });
}

/** The list item for one service, found by its heading. */
function service(name: string) {
  const item = screen.getByRole("heading", { level: 3, name: new RegExp(`^${name.replace(/[()]/g, "\\$&")}`) }).closest("li");
  if (!item) throw new Error(`no list item for ${name}`);
  return item;
}

beforeEach(() => {
  setup.items = [database, signIn, analytics];
  setup.todos = [
    { path: "selling.offerTime", label: "How long an offer usually takes you", meanwhile: "The site does not promise a time." },
  ] as OwnerTodo[];
  setup.checks = [{ path: "contact.email", label: "Email address", value: "hello@example.com" }] as OwnerCheck[];
  setup.adminPage.mockClear();
});

describe("the setup checklist", () => {
  it("checks that the visitor is an admin before showing anything", async () => {
    await renderPage();
    expect(setup.adminPage).toHaveBeenCalledWith("/admin/setup");
    expect(screen.getByRole("heading", { level: 1, name: "Setup" })).toBeInTheDocument();
  });

  it("says how many services are set up, and marks each one in words", async () => {
    await renderPage();

    const services = screen.getByRole("region", { name: "Services" });
    expect(services).toHaveTextContent("1 of 3 are set up.");
    expect(within(services).getAllByRole("listitem")).toHaveLength(3);

    const ready = service("Database (Supabase)");
    expect(within(ready).getByRole("heading", { level: 3 })).toHaveTextContent(/Set up$/);
    expect(ready).toHaveTextContent("Connected. The forms save what people send.");
    expect(ready).not.toHaveTextContent("To do");

    const missing = service("Sign-in (Clerk)");
    expect(within(missing).getByRole("heading", { level: 3 })).toHaveTextContent(/To do$/);
    expect(missing).toHaveTextContent("Not switched on. Add both Clerk keys.");
    expect(missing).not.toHaveTextContent("Set up");
  });

  it("names the settings a service needs, and never anything that looks like a value", async () => {
    await renderPage();

    const missing = service("Sign-in (Clerk)");
    expect(missing).toHaveTextContent("2 Settings: NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY");
    expect(service("Visitor statistics (PostHog)")).toHaveTextContent("1 Setting: NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN");
    expect(screen.getByText(/it never shows a key or a password/)).toBeInTheDocument();
  });

  it("lists the business details that are still empty in a table, with what the site does meanwhile", async () => {
    await renderPage();

    expect(screen.getByText(/^1 detail in the file src\/config\/site\.ts is still empty\./)).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Business details that are still empty" });
    expect(within(table).getByRole("rowheader", { name: "How long an offer usually takes you" })).toBeInTheDocument();
    expect(within(table).getByRole("cell", { name: "The site does not promise a time." })).toBeInTheDocument();
    expect(within(table).getByRole("cell", { name: "selling.offerTime" })).toBeInTheDocument();
  });

  it("says so, and shows no empty table, once every business detail is filled in", async () => {
    setup.todos = [];
    await renderPage();

    expect(screen.getByText("Every detail in src/config/site.ts is filled in.")).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Business details that are still empty" })).not.toBeInTheDocument();
  });

  it("lists the details worth reading over with what the site says today", async () => {
    await renderPage();

    const table = screen.getByRole("table", { name: "Details that are filled in and should be confirmed" });
    expect(within(table).getByRole("rowheader", { name: "Email address" })).toBeInTheDocument();
    expect(within(table).getByRole("cell", { name: "hello@example.com" })).toBeInTheDocument();
  });

  it("when everything is connected, every service says 'Set up'", async () => {
    setup.items = [database, { ...signIn, ready: true, status: "Switched on." }];
    await renderPage();

    expect(screen.getByRole("region", { name: "Services" })).toHaveTextContent("2 of 2 are set up.");
    expect(screen.queryByText("To do")).not.toBeInTheDocument();
    expect(screen.getAllByText("Set up")).toHaveLength(2);
  });
});

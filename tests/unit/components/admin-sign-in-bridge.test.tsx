import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignInBridge } from "@/components/admin/sign-in-bridge";
import { returnPathFrom } from "@/lib/auth/paths";

/*
 * What a signed-out visitor sees instead of an admin page: a hop to the
 * sign-in page that remembers where they were going, filters included, so
 * signing in brings them back to the same view.
 */

const { address, replace } = vi.hoisted(() => ({
  address: { pathname: "/admin/sell-requests", search: "status=new" },
  replace: vi.fn<(href: string) => void>(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => address.pathname,
  useSearchParams: () => new URLSearchParams(address.search),
  useRouter: () => ({ replace }),
}));

/** Where the sign-in page will send them afterwards, read the way src/app/sign-in reads it. */
function returnAddress(href: string): string {
  return returnPathFrom(new URL(href, "https://pokecap.ca").searchParams.get("redirect_url") ?? undefined);
}

beforeEach(() => {
  replace.mockClear();
});

describe("the sign-in hop in front of the admin area", () => {
  it("keeps a filter such as ?status=new in the address to come back to", () => {
    address.pathname = "/admin/sell-requests";
    address.search = "status=new";
    render(<SignInBridge />);

    const link = screen.getByRole("link", { name: "Go to sign in" });
    expect(link).toHaveAttribute("href", "/sign-in?redirect_url=%2Fadmin%2Fsell-requests%3Fstatus%3Dnew");
    expect(replace).toHaveBeenCalledWith("/sign-in?redirect_url=%2Fadmin%2Fsell-requests%3Fstatus%3Dnew");
    expect(returnAddress(link.getAttribute("href") ?? "")).toBe("/admin/sell-requests?status=new");
  });

  it("keeps every part of the query, such as a filter and a page number", () => {
    address.pathname = "/admin/messages";
    address.search = "status=new&page=2";
    render(<SignInBridge />);

    const href = screen.getByRole("link", { name: "Go to sign in" }).getAttribute("href") ?? "";
    expect(returnAddress(href)).toBe("/admin/messages?status=new&page=2");
  });

  it("adds no question mark when there is no query", () => {
    address.pathname = "/admin/schedule";
    address.search = "";
    render(<SignInBridge />);

    const link = screen.getByRole("link", { name: "Go to sign in" });
    expect(link).toHaveAttribute("href", "/sign-in?redirect_url=%2Fadmin%2Fschedule");
    expect(replace).toHaveBeenCalledWith("/sign-in?redirect_url=%2Fadmin%2Fschedule");
    expect(returnAddress(link.getAttribute("href") ?? "")).toBe("/admin/schedule");
  });
});

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminNav } from "@/components/admin/admin-nav";

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/admin/media" } }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

afterEach(() => {
  pathname.current = "/admin/media";
});

describe("the Media link in the admin navigation", () => {
  it("leads to /admin/media and is marked as the current page there", () => {
    render(<AdminNav />);
    const link = screen.getByRole("link", { name: "Media" });
    expect(link).toHaveAttribute("href", "/admin/media");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("is not marked on other pages", () => {
    pathname.current = "/admin/data";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Media" })).not.toHaveAttribute("aria-current");
  });
});

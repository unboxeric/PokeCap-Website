import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLinks, NavLinksStatic } from "@/components/layout/nav-links";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { siteConfig } from "@/config/site";

// Where the visitor "is". NavLinks reads it from the router, which only exists inside Next.js.
const { address } = vi.hoisted(() => ({ address: { pathname: "/", search: "" } }));
vi.mock("next/navigation", () => ({
  usePathname: () => address.pathname,
  useSearchParams: () => new URLSearchParams(address.search),
}));
// The footer's year is cached with a Next.js-only call; outside Next.js it only needs to do nothing.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

// Next.js turns an imported picture into { src, width, height }; outside Next.js the test supplies that.
vi.mock("../../../public/brand/pokecap-wordmark.webp", () => ({
  default: { src: "/brand/pokecap-wordmark.webp", width: 600, height: 200 },
}));

const primary = siteConfig.nav.primary;

/*
 * jsdom cannot load another page, so following a link is cancelled here the
 * way the real router would cancel it. Only links: the menu button must keep
 * its own click (a dialog trigger ignores a click that was cancelled).
 */
const cancelLinkClicks = (event: Event) => {
  if (event.target instanceof Element && event.target.closest("a")) event.preventDefault();
};
beforeEach(() => {
  address.pathname = "/";
  address.search = "";
  window.addEventListener("click", cancelLinkClicks, { capture: true });
});
afterEach(() => {
  window.removeEventListener("click", cancelLinkClicks, { capture: true });
});

describe("NavLinks", () => {
  it("lists every item it is given as a link, in order", () => {
    render(<NavLinks items={primary} />);

    const links = within(screen.getByRole("list")).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
      primary.map((item) => [item.label, item.href]),
    );
  });

  it("marks none as current on a page that is not in the list", () => {
    address.pathname = "/privacy";
    render(<NavLinks items={primary} />);
    for (const link of screen.getAllByRole("link")) expect(link).not.toHaveAttribute("aria-current");
  });

  it.each(primary.map((item) => item.href))("on %s marks that link, and only that link, as the current page", (href) => {
    address.pathname = href;
    render(<NavLinks items={primary} />);

    const current = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAttribute("href", href);
  });

  it("does not mark a link whose address only starts the same", () => {
    address.pathname = "/sell-something-else";
    render(<NavLinks items={primary} />);
    for (const link of screen.getAllByRole("link")) expect(link).not.toHaveAttribute("aria-current");
  });

  it("still marks the page when the address carries a query the link does not ask for", () => {
    address.pathname = "/contact";
    address.search = "topic=show";
    render(<NavLinks items={primary} />);
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
  });

  it("a link with a query of its own is current only when that query matches", () => {
    const items = [
      { href: "/guides", label: "All guides" },
      { href: "/guides?kind=selling", label: "Selling guides" },
    ];
    address.pathname = "/guides";
    address.search = "kind=selling";
    const { rerender } = render(<NavLinks items={items} />);
    expect(screen.getByRole("link", { name: "Selling guides" })).toHaveAttribute("aria-current", "page");

    address.search = "kind=buying";
    rerender(<NavLinks items={items} />);
    expect(screen.getByRole("link", { name: "Selling guides" })).not.toHaveAttribute("aria-current");
  });

  it("tells the menu when a link is followed, so it can close", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<NavLinks items={primary} onNavigate={onNavigate} />);

    await user.click(screen.getByRole("link", { name: "Contact" }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("the prerendered version has the same links and marks none", () => {
    address.pathname = "/sell";
    render(<NavLinksStatic items={primary} />);

    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(primary.map((item) => item.href));
    for (const link of links) expect(link).not.toHaveAttribute("aria-current");
  });
});

describe("MobileNav", () => {
  const openMenu = () => screen.getByRole("button", { name: "Open menu" });

  it("starts closed, as one button that says what it does", () => {
    render(<MobileNav />);

    expect(openMenu()).toHaveAttribute("aria-expanded", "false");
    expect(openMenu()).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a dialog named 'Menu' with the main links, the extra links and a way home", async () => {
    const user = userEvent.setup();
    address.pathname = "/schedule";
    render(<MobileNav />);

    await user.click(openMenu());

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(dialog).toHaveAccessibleDescription("Site navigation");
    const main = within(dialog).getByRole("navigation", { name: "Main" });
    expect(within(main).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
      primary.map((item) => item.href),
    );
    expect(within(main).getByRole("link", { name: "Show schedule" })).toHaveAttribute("aria-current", "page");
    const moreLinks = within(within(dialog).getByRole("navigation", { name: "More" })).getAllByRole("link");
    expect(moreLinks.map((link) => link.getAttribute("href"))).toEqual(["/faq", "/privacy", "/terms"]);
    expect(within(dialog).getByRole("link", { name: "PokeCap home" })).toHaveAttribute("href", "/");
    expect(within(dialog).getByRole("button", { name: "Close menu" })).toBeInTheDocument();
  });

  it("gives Instagram a button of its own straight after the main links, not with the small print", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    // jsdom's name calculation drops the space before the hidden "(opens in a new tab)", hence \s*.
    const instagram = within(dialog).getByRole("link", { name: /^Follow us on Instagram\s*\(opens in a new tab\)$/ });
    expect(instagram).toHaveAttribute("href", siteConfig.social.instagram);
    expect(instagram).toHaveAttribute("target", "_blank");
    expect(instagram).toHaveAttribute("rel", "noopener noreferrer");
    // A cap button (at least 44px tall), in neither list of links.
    expect(instagram).toHaveClass("cap");
    expect(within(dialog).getByRole("navigation", { name: "Main" })).not.toContainElement(instagram);
    expect(within(dialog).getByRole("navigation", { name: "More" })).not.toContainElement(instagram);
    // Main links first, then Instagram, then the small print.
    const main = within(dialog).getByRole("navigation", { name: "Main" });
    const more = within(dialog).getByRole("navigation", { name: "More" });
    expect(main.compareDocumentPosition(instagram) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(instagram.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("gives every menu link a 44px tall target", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    for (const name of ["Main", "More"]) {
      for (const link of within(within(dialog).getByRole("navigation", { name })).getAllByRole("link")) {
        expect(link).toHaveClass("min-h-11");
      }
    }
  });

  it("takes the keyboard into the menu and keeps it there", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));

    // Tabbing through everything comes back round inside the menu, never out to the page behind.
    const stops = within(dialog).getAllByRole("link").length + 1;
    for (let step = 0; step < stops + 2; step += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("stops the page behind from scrolling while it is open, and lets it go again", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());
    expect(document.documentElement.style.overflow).toBe("hidden");
    // The scrolling panel inside the drawer opts out of smooth scrolling.
    expect(screen.getByRole("dialog").querySelector("[data-lenis-prevent]")).not.toBeNull();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.documentElement.style.overflow).toBe(""));
  });

  it("Escape closes it and focus returns to the button that opened it", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(openMenu()).toHaveFocus();
    expect(openMenu()).toHaveAttribute("aria-expanded", "false");
  });

  it("the close button closes it and returns focus", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());
    await user.click(screen.getByRole("button", { name: "Close menu" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(openMenu()).toHaveFocus();
  });

  it("can be opened and closed with the keyboard alone", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.tab();
    expect(openMenu()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each([
    ["a main link", "Contact"],
    ["one of the extra links", "Privacy"],
    ["the logo", "PokeCap home"],
  ])("following %s closes the menu", async (_what, name) => {
    const user = userEvent.setup();
    render(<MobileNav />);

    await user.click(openMenu());
    await user.click(within(screen.getByRole("dialog")).getByRole("link", { name }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("SiteHeader", () => {
  it("is the page's banner, with the logo as the way home", () => {
    render(<SiteHeader />);

    const header = screen.getByRole("banner");
    const home = within(header).getByRole("link", { name: "PokeCap home" });
    expect(home).toHaveAttribute("href", "/");
    expect(within(home).getByRole("img", { name: "PokeCap" })).toBeInTheDocument();
  });

  it("has the main navigation with every primary link and the current page marked", () => {
    address.pathname = "/about";
    render(<SiteHeader />);

    const nav = within(screen.getByRole("banner")).getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
      primary.map((item) => [item.label, item.href]),
    );
    expect(within(nav).getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
  });

  it("gives every main navigation link a 44px tall target", () => {
    render(<SiteHeader />);
    const nav = within(screen.getByRole("banner")).getByRole("navigation", { name: "Main" });
    for (const link of within(nav).getAllByRole("link")) expect(link).toHaveClass("min-h-11");
  });

  it("offers the shortcut to the sell form and the menu button", () => {
    render(<SiteHeader />);

    const header = screen.getByRole("banner");
    expect(within(header).getByRole("link", { name: "Sell cards" })).toHaveAttribute("href", "/sell");
    expect(within(header).getByRole("button", { name: "Open menu" })).toBeInTheDocument();
  });

  it("opens the menu from the header", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    await user.click(screen.getByRole("button", { name: "Open menu" }));

    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();
  });
});

describe("SiteFooter", () => {
  it("is the page's footer landmark", async () => {
    render(await SiteFooter());
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("has every group of links from the config as a named navigation, with every link", async () => {
    render(await SiteFooter());
    const footer = screen.getByRole("contentinfo");

    expect(siteConfig.nav.footer.length).toBeGreaterThan(0);
    for (const group of siteConfig.nav.footer) {
      const nav = within(footer).getByRole("navigation", { name: group.heading });
      expect(within(nav).getByRole("heading", { level: 2, name: group.heading })).toBeInTheDocument();
      expect(within(nav).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
        group.links.map((link) => [link.label, link.href]),
      );
    }
  });

  it("keeps every footer link at least 44px tall at every screen width", async () => {
    render(await SiteFooter());
    const footer = screen.getByRole("contentinfo");

    // jsdom cannot measure, so this checks the classes: min-h-11 (44px), never undone by a breakpoint.
    for (const group of siteConfig.nav.footer) {
      for (const link of within(within(footer).getByRole("navigation", { name: group.heading })).getAllByRole("link")) {
        expect(link).toHaveClass("min-h-11");
        expect(link.className).not.toMatch(/\b\w+:min-h-0\b/);
      }
    }
  });

  it("links to the privacy policy and the terms", async () => {
    render(await SiteFooter());
    const footer = screen.getByRole("contentinfo");

    expect(within(footer).getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(within(footer).getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
  });

  it("gives the email address as a mail link, with a 44px tall target", async () => {
    render(await SiteFooter());
    const email = screen.getByRole("link", { name: siteConfig.contact.email });
    expect(email).toHaveAttribute("href", `mailto:${siteConfig.contact.email}`);
    expect(email).toHaveClass("min-h-11");
  });

  it("keeps the notice that the site is not affiliated with the Pokémon companies, and names the year", async () => {
    render(await SiteFooter());
    const footer = screen.getByRole("contentinfo");

    expect(siteConfig.legalNotice.length).toBeGreaterThan(20);
    expect(footer).toHaveTextContent(siteConfig.legalNotice);
    expect(footer).toHaveTextContent(`© ${new Date().getFullYear()} ${siteConfig.legalName}`);
  });

  it("shows a social link only for a network that has an address, opening safely in a new tab", async () => {
    render(await SiteFooter());

    const filled = Object.values(siteConfig.social).filter(Boolean);
    const external = screen.queryAllByRole("link", { name: /opens in a new tab/ });
    expect(external.map((link) => link.getAttribute("href"))).toEqual(filled);
    for (const link of external) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("has no link without words and no link to an empty address", async () => {
    render(await SiteFooter());
    for (const link of within(screen.getByRole("contentinfo")).getAllByRole("link")) {
      expect(link).toHaveAccessibleName();
      // "#main" is the footer's "Back to top" jump; anything else must be a real address.
      expect(link.getAttribute("href")).toMatch(/^(\/|mailto:|https:\/\/|#main$)/);
    }
  });
});

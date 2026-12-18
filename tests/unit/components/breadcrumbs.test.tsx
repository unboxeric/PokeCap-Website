import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";

const trail = [
  { label: "Guides", path: "/guides" },
  { label: "Graded cards", path: "/guides/graded-pokemon-cards" },
];

/** The structured data the component wrote, as the text inside the <script> and as data. */
function structuredData(container: HTMLElement) {
  const script = container.querySelector('script[type="application/ld+json"]');
  if (!script) throw new Error("no JSON-LD script");
  return { text: script.textContent ?? "", data: JSON.parse(script.textContent ?? "null") };
}

describe("Breadcrumbs", () => {
  it("is a navigation landmark named 'Breadcrumb' holding one ordered list that starts at Home", () => {
    render(<Breadcrumbs trail={trail} />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Home",
      "Guides",
      "Graded cards",
    ]);
  });

  it("links every step back, in order", () => {
    render(<Breadcrumbs trail={trail} />);

    const links = within(screen.getByRole("navigation", { name: "Breadcrumb" })).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Home", "/"],
      ["Guides", "/guides"],
    ]);
  });

  it("marks the last step as the current page, and it is text rather than a link", () => {
    render(<Breadcrumbs trail={trail} />);

    const current = screen.getByText("Graded cards");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.closest("a")).toBeNull();
    expect(screen.queryByRole("link", { name: "Graded cards" })).not.toBeInTheDocument();
    // Only one thing is the current page.
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("hides the arrows between steps from screen readers", () => {
    const { container } = render(<Breadcrumbs trail={trail} />);
    const arrows = container.querySelectorAll("nav svg");
    expect(arrows).toHaveLength(2);
    for (const arrow of arrows) expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("with a one-step trail, Home is the only link", () => {
    render(<Breadcrumbs trail={[{ label: "Contact", path: "/contact" }]} />);

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Contact")).toHaveAttribute("aria-current", "page");
  });

  it("writes the same trail as structured data, with full addresses and positions from 1", () => {
    const { container } = render(<Breadcrumbs trail={trail} />);
    const { data } = structuredData(container);

    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement.map((item: { position: number; name: string }) => [item.position, item.name])).toEqual([
      [1, "Home"],
      [2, "Guides"],
      [3, "Graded cards"],
    ]);
    for (const item of data.itemListElement) {
      expect(item["@type"]).toBe("ListItem");
      expect(item.item).toMatch(/^https?:\/\/[^/]+\//);
    }
    expect(new URL(data.itemListElement[2].item).pathname).toBe("/guides/graded-pokemon-cards");
    expect(new URL(data.itemListElement[0].item).pathname).toBe("/");
  });

  it("escapes the structured data, so a label can never close the script tag or start an entity", () => {
    const nasty = `</script><script>alert("x")</script> & Sons`;
    const { container } = render(<Breadcrumbs trail={[{ label: nasty, path: "/guides/x" }]} />);
    const { text, data } = structuredData(container);

    expect(text).not.toContain("<");
    expect(text).not.toContain(">");
    expect(text).not.toContain("&");
    expect(text).toContain("\\u003c/script\\u003e");
    // It still reads back as exactly what was written.
    expect(data.itemListElement[1].name).toBe(nasty);
    // Only the one script exists, and the label is shown on the page as plain text.
    expect(container.querySelectorAll("script")).toHaveLength(1);
    expect(screen.getByText(nasty)).toHaveAttribute("aria-current", "page");
  });
});

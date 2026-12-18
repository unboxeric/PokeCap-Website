import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { SourceNotice } from "@/components/admin/source-notice";

/*
 * Some admin text sits straight on the colour wash behind the admin pages
 * (AdminShell's glass-stage-cool), outside any panel: page descriptions, the
 * "1 to 20 of 30" line under a list, the "Sample data" label. It has to stay
 * readable (4.5:1) where the wash is darkest, its lagoon blob. jsdom draws
 * nothing, so this reads the colour tokens from globals.css and checks the
 * text colour each line uses against lagoon itself, which is darker than any
 * spot of the real, half-transparent wash.
 */

const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");

/** The hex value of a colour token, for example "ink" for --color-ink. */
function token(name: string): string | null {
  return new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(css)?.[1] ?? null;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** The colour token behind an element's text: its own text-<token> class, or the nearest one above it. */
function textToken(element: HTMLElement): string {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    for (const name of node.classList) {
      const match = /^text-([a-z-]+)$/.exec(name);
      if (match && token(match[1]!)) return match[1]!;
    }
  }
  throw new Error("no text colour class found");
}

const LAGOON = token("lagoon");

function expectReadableOnTheWash(element: HTMLElement) {
  const name = textToken(element);
  expect(contrast(token(name)!, LAGOON!), `text-${name} on lagoon`).toBeGreaterThanOrEqual(4.5);
}

describe("admin text that sits straight on the colour wash", () => {
  it("can read the colours it is checked against", () => {
    expect(LAGOON).toMatch(/^#[0-9a-f]{6}$/i);
    expect(token("ink")).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("the page description under the main heading", () => {
    render(<PageHeader title="Sell requests" description="What people have sent through the sell form." />);
    expectReadableOnTheWash(screen.getByText("What people have sent through the sell form."));
  });

  it("the count under a list, on one page and on several", () => {
    const hrefFor = (page: number) => `/admin/sell-requests?page=${page}`;
    const { unmount } = render(<Pagination page={1} pageCount={1} total={7} noun="sell request" hrefFor={hrefFor} />);
    expectReadableOnTheWash(screen.getByText("7 sell requests"));
    unmount();

    render(<Pagination page={1} pageCount={2} total={30} noun="sell request" hrefFor={hrefFor} />);
    expectReadableOnTheWash(screen.getByText(/^1 to 20 of 30 sell requests/));
  });

  it("the label over sample rows in the preview", () => {
    render(<SourceNotice source="sample" what="sell requests" />);
    expectReadableOnTheWash(screen.getByText(/Made-up sell requests\./));
  });
});

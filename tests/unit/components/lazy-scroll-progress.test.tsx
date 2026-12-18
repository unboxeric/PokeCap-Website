import { readFileSync } from "node:fs";
import path from "node:path";
import { render, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LazyScrollProgress } from "@/components/motion/lazy-scroll-progress";

const layoutSource = readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");

describe("the reading bar under the header", () => {
  it("is mounted in the root layout through the lazy loader, so its Motion code is not in every page's first load", () => {
    expect(layoutSource).toMatch(/from "@\/components\/motion\/lazy-scroll-progress"/);
    expect(layoutSource).toContain("<LazyScrollProgress />");
    // A direct import would put the bar, and Motion with it, back into the first load of every page.
    expect(layoutSource).not.toMatch(/from "@\/components\/motion\/scroll-progress"/);
  });

  it("the lazy loader draws the real bar once its code has arrived, hidden from screen readers", async () => {
    const { container } = render(<LazyScrollProgress />);

    await waitFor(() => expect(container.firstElementChild).not.toBeNull());
    const bar = container.firstElementChild as HTMLElement;
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(bar).toHaveClass("pointer-events-none", "fixed", "motion-reduce:hidden");
  });
});

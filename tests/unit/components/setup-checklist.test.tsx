import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SetupPage from "@/app/admin/setup/page";
import type { SetupItem } from "@/lib/admin/setup";

it("probe", async () => {
  await act(async () => {
    render(<SetupPage />);
  });
  expect(document.body.textContent).toBe("x");
});
const { items } = vi.hoisted(() => ({ items: { current: [] as SetupItem[] } }));
vi.mock("@/lib/admin/guard", () => ({ adminPage: async () => ({ preview: false }) }));
vi.mock("@/lib/admin/setup", () => ({ setupItems: () => items.current }));

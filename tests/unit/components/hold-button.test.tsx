import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HoldButton } from "@/components/ui/hold-button";

describe("probe", () => {
  it("fires", async () => {
    const done = vi.fn();
    render(<HoldButton holdDuration={120} onHoldComplete={done}>Hold to delete</HoldButton>);
    const button = screen.getByRole("button", { name: /hold to delete/i });
    const t = performance.now();
    fireEvent.pointerDown(button, { button: 0, pointerId: 1 });
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
    console.log(performance.now() - t, screen.getByRole("status").textContent, button.textContent);
    await act(async () => { await new Promise((r) => setTimeout(r, 300)); });
    console.log(button.textContent, screen.getAllByRole("button").map(b=>b.outerHTML.slice(0,200)));
  });
});

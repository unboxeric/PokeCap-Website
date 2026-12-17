import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminError from "@/app/admin/error";

/*
 * The admin area's "this page could not load" screen (src/app/admin/error.tsx).
 * Next.js hands an error screen two functions: `retry` asks the server for the
 * page again, while `reset` only redraws what the browser already has, which
 * is the same failure. "Try again" must use `retry`.
 */

const failure = () =>
  Object.assign(new Error('relation "sell_submissions" does not exist at 10.0.0.5'), { digest: "1234567890" });

/** Both functions, as Next.js passes them, so the test can tell which one the button uses. */
function renderScreen(error: unknown = failure()) {
  const retry = vi.fn();
  const reset = vi.fn();
  const props = { error, retry, reset } as unknown as Parameters<typeof AdminError>[0];
  render(<AdminError {...props} />);
  return { retry, reset };
}

let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the admin error screen", () => {
  it("is announced, and says what happened under one heading", () => {
    renderScreen();
    expect(screen.getByRole("alert")).toHaveTextContent("This page could not load");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("asks the server for the page again when 'Try again' is pressed, once per press", async () => {
    const user = userEvent.setup();
    const { retry, reset } = renderScreen();

    const button = screen.getByRole("button", { name: "Try again" });
    await user.click(button);
    expect(retry).toHaveBeenCalledTimes(1);
    // Called plainly, without the click event leaking in as an argument.
    expect(retry).toHaveBeenCalledWith();
    // `reset` would only redraw the same failure without asking the server.
    expect(reset).not.toHaveBeenCalled();

    button.focus();
    await user.keyboard("{Enter}");
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("never shows the error's own message", () => {
    renderScreen();
    expect(document.body).not.toHaveTextContent("sell_submissions");
    expect(document.body).not.toHaveTextContent("10.0.0.5");
  });

  it("logs only the reference code that matches the server log, never the message", () => {
    renderScreen();
    expect(logged).toHaveBeenCalledWith("[admin] page failed to load", "1234567890");
    expect(JSON.stringify(logged.mock.calls)).not.toContain("10.0.0.5");
  });

  it("copes with an error that has no reference code, or with something thrown that is not an Error", () => {
    renderScreen(new Error("boom"));
    expect(logged).toHaveBeenLastCalledWith("[admin] page failed to load", "");

    renderScreen("a plain string");
    expect(logged).toHaveBeenLastCalledWith("[admin] page failed to load", "");
    expect(document.body).not.toHaveTextContent("a plain string");
  });
});

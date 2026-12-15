import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RouteError from "@/app/error";
import { AuthLoading } from "@/components/auth/auth-screen";
import { SignInOffNotice } from "@/components/auth/sign-in-off-notice";
import { siteConfig } from "@/config/site";

// Reporting goes to Sentry in real life; here it is only counted. The digest helper stays the real one.
const { reportError } = vi.hoisted(() => ({ reportError: vi.fn() }));
vi.mock("@/lib/observability/report", async (original) => ({
  ...(await original<typeof import("@/lib/observability/report")>()),
  reportError,
}));
// Clerk's status components need Clerk's provider, which is not what is under test.
vi.mock("@clerk/nextjs", () => ({ ClerkLoading: () => null, ClerkFailed: () => null }));

beforeEach(() => {
  reportError.mockReset();
});

describe("the sign-in page while sign-in is switched off", () => {
  it("says so under the page's one main heading", () => {
    render(<SignInOffNotice />);

    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Sign-in is not switched on yet" })).toBeInTheDocument();
  });

  it("tells a visitor who landed here by accident that they do not need an account", () => {
    render(<SignInOffNotice />);
    expect(
      screen.getByText(/This page is for the people who run PokeCap\. You do not need an account to sell us your cards or send a message\./),
    ).toBeInTheDocument();
  });

  it("offers the way home and the contact page, and nothing that looks like a sign-in form", () => {
    render(<SignInOffNotice />);

    expect(screen.getByRole("link", { name: "Back to the home page" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });
});

describe("the sign-in form's placeholder", () => {
  it("is announced while the form loads", () => {
    render(<AuthLoading />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the sign-in form…");
  });
});

describe("the error screen for a page that failed", () => {
  const failure = () => Object.assign(new Error("relation \"vending_events\" does not exist at 10.0.0.5"), { digest: "1234567890" });

  it("says what happened under one main heading, which takes focus so the change is read out", () => {
    render(<RouteError error={failure()} retry={() => {}} />);

    expect(screen.getAllByRole("heading")).toHaveLength(1);
    const heading = screen.getByRole("heading", { level: 1, name: "Something went wrong on our side" });
    expect(heading).toHaveFocus();
  });

  it("never shows the error's own message to the visitor", () => {
    render(<RouteError error={failure()} retry={() => {}} />);

    expect(document.body).not.toHaveTextContent("vending_events");
    expect(document.body).not.toHaveTextContent("10.0.0.5");
  });

  it("has a 'Try again' button that asks Next.js to load the page again, once per press", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(<RouteError error={failure()} retry={retry} />);

    const button = screen.getByRole("button", { name: "Try again" });
    expect(retry).not.toHaveBeenCalled();
    await user.click(button);
    expect(retry).toHaveBeenCalledTimes(1);
    // Called plainly, without the click event leaking in as an argument.
    expect(retry).toHaveBeenCalledWith();

    button.focus();
    await user.keyboard("{Enter}");
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("offers a full page load back to the home page, and the email address", () => {
    render(<RouteError error={failure()} retry={() => {}} />);

    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: siteConfig.contact.email })).toHaveAttribute(
      "href",
      `mailto:${siteConfig.contact.email}`,
    );
  });

  it("quotes the server's reference code when there is one, and says nothing about it when there is not", () => {
    const { unmount } = render(<RouteError error={failure()} retry={() => {}} />);
    expect(screen.getByText("1234567890")).toBeInTheDocument();
    expect(document.body).toHaveTextContent("Quoting this reference helps us find it");
    unmount();

    render(<RouteError error={new Error("boom")} retry={() => {}} />);
    expect(document.body).not.toHaveTextContent("Quoting this reference");
  });

  it("copes with something thrown that is not an Error", () => {
    render(<RouteError error="a plain string" retry={() => {}} />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("a plain string");
  });

  it("reports the error once, labelled as a page failure, however often the screen redraws", () => {
    const error = failure();
    const retry = () => {};
    const { rerender } = render(<RouteError error={error} retry={retry} />);

    rerender(<RouteError error={error} retry={retry} />);
    rerender(<RouteError error={error} retry={() => {}} />);

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(error, { boundary: "route", digest: "1234567890" });
  });

  it("does not report again when 'Try again' is pressed", async () => {
    const user = userEvent.setup();
    render(<RouteError error={failure()} retry={() => {}} />);

    await user.click(screen.getByRole("button", { name: "Try again" }));
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it("reports a different error when a new one arrives", () => {
    const { rerender } = render(<RouteError error={new Error("first")} retry={() => {}} />);
    rerender(<RouteError error={new Error("second")} retry={() => {}} />);
    expect(reportError).toHaveBeenCalledTimes(2);
  });

  it("names the problem in the browser tab", async () => {
    render(<RouteError error={failure()} retry={() => {}} />);
    await waitFor(() => expect(document.title).toBe(`Something went wrong | ${siteConfig.name}`));
  });

  it("does not claim a report was sent when error reporting is not connected", () => {
    render(<RouteError error={failure()} retry={() => {}} />);
    expect(document.body).not.toHaveTextContent("A report of the error has been sent to us.");
    expect(within(document.body).getByText(/Trying again often fixes it\./)).toBeInTheDocument();
  });
});

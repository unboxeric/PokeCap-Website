import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { stubResizeObserver } from "./helpers";

/*
 * Analytics is "configured" when a PostHog project token is set. The token is
 * read once, when the code is first loaded, so it is set here before anything
 * is imported and removed again when this file is done.
 */
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN = "phc_test_token";
});
afterAll(() => {
  delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
});

import { PrivacyChoicesButton } from "@/components/consent/privacy-choices-button";
import { AnalyticsProvider } from "@/components/providers/analytics-provider";
import { CONSENT_STORAGE_KEY, saveConsent, subscribeToConsent } from "@/lib/analytics/consent";

/**
 * The visitor's answer is kept in one place for the whole page, so it has to
 * be put back to "a first visit" (or to a stored answer) before each test.
 * The storage event is what another browser tab would send.
 */
function visitWith(stored: string | null) {
  subscribeToConsent(() => {})();
  saveConsent("denied"); // closes a banner a previous test left open
  window.localStorage.clear();
  if (stored !== null) window.localStorage.setItem(CONSENT_STORAGE_KEY, stored);
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}

/** A page with some content, the footer's "Privacy choices" control, and the banner the provider adds. */
function Page() {
  return (
    <AnalyticsProvider>
      <main>
        <a href="/sell">Sell us your cards</a>
      </main>
      <footer>
        <PrivacyChoicesButton />
      </footer>
    </AnalyticsProvider>
  );
}

const banner = () => screen.queryByRole("region", { name: "Allow extra analytics?" });
const stored = () => window.localStorage.getItem(CONSENT_STORAGE_KEY);

/** What `element.focus()` was last given, read from a spy on every element's focus(). */
function lastFocusOptions(focusCalls: MockInstance<HTMLElement["focus"]>, element: HTMLElement) {
  const index = focusCalls.mock.contexts.lastIndexOf(element);
  return index === -1 ? "never focused" : focusCalls.mock.calls[index][0];
}

beforeEach(() => {
  stubResizeObserver();
  visitWith(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
});

describe("the analytics banner on a first visit", () => {
  it("appears, says what is asked and links to the privacy policy", () => {
    render(<Page />);

    const region = banner();
    expect(region).toBeInTheDocument();
    // It does not pretend the answer stops all counting: Vercel's cookie-free count runs either way.
    expect(region).toHaveTextContent("A simple page-view count without cookies runs either way.");
    // It names what a yes adds, including clicks, and who records it.
    expect(region).toHaveTextContent(
      "If you say yes, PostHog also records which pages you read and which links and buttons you click",
    );
    expect(region).toHaveTextContent("It never sees what you type into a form.");
    expect(within(region!).getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy");
  });

  it("offers 'Accept' and 'No thanks' as two real buttons that look the same, so neither is pushed", () => {
    render(<Page />);

    const accept = within(banner()!).getByRole("button", { name: "Accept" });
    const decline = within(banner()!).getByRole("button", { name: "No thanks" });
    expect(accept.tagName).toBe("BUTTON");
    expect(decline.tagName).toBe("BUTTON");
    expect(accept).toHaveAttribute("type", "button");
    expect(decline).toHaveAttribute("type", "button");
    expect(accept.className).toBe(decline.className);
    // Declining comes first, so it is never the harder one to reach.
    expect(decline.compareDocumentPosition(accept) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("is a banner, not a dialog: the page stays usable and focus is left where it was", () => {
    render(<Page />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("link", { name: "Sell us your cards" })).toBeVisible();
    // It comes after the page's own content, so it is not the first stop for the keyboard.
    const link = screen.getByRole("link", { name: "Sell us your cards" });
    expect(link.compareDocumentPosition(banner()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("stores nothing until an answer is given", () => {
    render(<Page />);
    expect(stored()).toBeNull();
  });

  it("'Accept' is remembered, closes the banner and is announced", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Page />);

    await user.click(screen.getByRole("button", { name: "Accept" }));

    expect(banner()).not.toBeInTheDocument();
    expect(stored()).toBe("granted");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Analytics is on. You can change this at any time with Privacy choices at the bottom of the page.",
    );

    // The next page (or the next visit) does not ask again.
    unmount();
    render(<Page />);
    expect(banner()).not.toBeInTheDocument();
  });

  it("'No thanks' is remembered just the same", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Page />);

    await user.click(screen.getByRole("button", { name: "No thanks" }));

    expect(banner()).not.toBeInTheDocument();
    expect(stored()).toBe("denied");
    expect(screen.getByRole("status")).toHaveTextContent(/^Analytics is off\. You can change this at any time/);

    unmount();
    render(<Page />);
    expect(banner()).not.toBeInTheDocument();
  });

  it("can be answered with the keyboard alone", async () => {
    const user = userEvent.setup();
    render(<Page />);

    screen.getByRole("button", { name: "No thanks" }).focus();
    await user.keyboard("{Enter}");

    expect(stored()).toBe("denied");
    expect(banner()).not.toBeInTheDocument();
  });

  it("answered with the keyboard, hands focus to 'Privacy choices' and scrolls to it, rather than dropping it", async () => {
    const user = userEvent.setup();
    render(<Page />);
    const focusCalls = vi.spyOn(HTMLElement.prototype, "focus");

    screen.getByRole("button", { name: "No thanks" }).focus();
    await user.keyboard("{Enter}");

    expect(banner()).not.toBeInTheDocument();
    const privacyChoices = screen.getByRole("button", { name: "Privacy choices" });
    expect(privacyChoices).toHaveFocus();
    // Brought into view, so someone using the keyboard can see where focus went.
    expect(lastFocusOptions(focusCalls, privacyChoices)).toEqual({ preventScroll: false });
  });

  it("answered with a click, also hands focus to 'Privacy choices', but leaves the page where it is", async () => {
    const user = userEvent.setup();
    render(<Page />);
    const focusCalls = vi.spyOn(HTMLElement.prototype, "focus");

    await user.click(screen.getByRole("button", { name: "Accept" }));

    expect(banner()).not.toBeInTheDocument();
    const privacyChoices = screen.getByRole("button", { name: "Privacy choices" });
    expect(privacyChoices).toHaveFocus();
    expect(lastFocusOptions(focusCalls, privacyChoices)).toEqual({ preventScroll: true });
  });

  it("leaves focus where it was when it was not in the banner (a click that does not move focus, as in Safari)", () => {
    render(<Page />);
    const link = screen.getByRole("link", { name: "Sell us your cards" });
    link.focus();

    // A mouse click counts as 1; fireEvent does not move focus the way userEvent does.
    fireEvent.click(screen.getByRole("button", { name: "No thanks" }), { detail: 1 });

    expect(stored()).toBe("denied");
    expect(banner()).not.toBeInTheDocument();
    expect(link).toHaveFocus();
  });

  it("leaves room for itself at the bottom of the page while it is up, and gives it back afterwards", async () => {
    const user = userEvent.setup();
    render(<Page />);
    const root = document.documentElement;

    expect(root.style.getPropertyValue("--consent-banner-height")).toMatch(/^\d+px$/);
    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(root.style.getPropertyValue("--consent-banner-height")).toBe("");
  });
});

describe("the analytics banner when an answer is already stored", () => {
  it.each(["granted", "denied"])("does not ask again after '%s'", (answer) => {
    visitWith(answer);
    render(<Page />);
    expect(banner()).not.toBeInTheDocument();
  });

  it("asks again when what is stored is not an answer it knows", () => {
    visitWith("maybe");
    render(<Page />);
    expect(banner()).toBeInTheDocument();
  });

  it("follows an answer given in another tab", () => {
    render(<Page />);
    expect(banner()).toBeInTheDocument();

    act(() => {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, "denied");
      window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY }));
    });

    expect(banner()).not.toBeInTheDocument();
  });

  it("does not ask a browser that already sends the 'do not track me' signal, and stores nothing", () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    visitWith(null);
    render(<Page />);

    expect(banner()).not.toBeInTheDocument();
    expect(stored()).toBeNull();
  });
});

describe("'Privacy choices'", () => {
  it("is a button that reopens the banner, moves the keyboard to it and says what the answer is now", async () => {
    const user = userEvent.setup();
    visitWith("denied");
    render(<Page />);
    expect(banner()).not.toBeInTheDocument();

    const opener = screen.getByRole("button", { name: "Privacy choices" });
    expect(opener).toHaveAttribute("type", "button");
    await user.click(opener);

    const region = banner();
    expect(region).toBeInTheDocument();
    expect(region).toHaveTextContent("Analytics is off at the moment.");
    expect(region).toContainElement(document.activeElement as HTMLElement);
    expect(within(region!).getByRole("button", { name: "Accept" })).toBeInTheDocument();
    expect(within(region!).getByRole("button", { name: "No thanks" })).toBeInTheDocument();
  });

  it("lets a visitor change a 'no' into a 'yes', and hands the keyboard back to where they were", async () => {
    const user = userEvent.setup();
    visitWith("denied");
    render(<Page />);
    const opener = screen.getByRole("button", { name: "Privacy choices" });

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Accept" }));

    expect(stored()).toBe("granted");
    expect(banner()).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(/^Analytics is on\./);

    await user.click(opener);
    expect(banner()).toHaveTextContent("Analytics is on at the moment.");
  });

  it("lets a visitor change a 'yes' into a 'no'", async () => {
    const user = userEvent.setup();
    visitWith("granted");
    render(<Page />);

    await user.click(screen.getByRole("button", { name: "Privacy choices" }));
    expect(banner()).toHaveTextContent("Analytics is on at the moment.");
    await user.click(screen.getByRole("button", { name: "No thanks" }));

    expect(stored()).toBe("denied");
    expect(banner()).not.toBeInTheDocument();
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    visitWith("granted");
    render(<Page />);

    screen.getByRole("button", { name: "Privacy choices" }).focus();
    await user.keyboard("{Enter}");

    expect(banner()).toBeInTheDocument();
  });

  it("still opens the banner for a browser that sends the 'do not track me' signal", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    visitWith(null);
    render(<Page />);

    await user.click(screen.getByRole("button", { name: "Privacy choices" }));

    expect(banner()).toBeInTheDocument();
    // No answer yet, so it does not claim one.
    expect(banner()).not.toHaveTextContent(/at the moment/);
  });

  it("takes the words it is given", () => {
    render(<PrivacyChoicesButton label="Change analytics choice" />);
    expect(screen.getByRole("button", { name: "Change analytics choice" })).toBeInTheDocument();
  });
});

describe("keeping focus in sight while the banner is up", () => {
  // jsdom has no layout and no scrollIntoView. These stand in for both: an element is put far down a long
  // page (well below the banner) and every scrollIntoView call is recorded.
  const scrollIntoView = vi.fn();
  const farDownThePage = (element: HTMLElement) =>
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 5000, 120, 44));

  beforeEach(() => {
    scrollIntoView.mockClear();
    Object.defineProperty(Element.prototype, "scrollIntoView", { value: scrollIntoView, configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("brings a link that would sit behind the banner into view when someone tabs to it", () => {
    render(<Page />);
    const link = screen.getByRole("link", { name: "Sell us your cards" });
    farDownThePage(link);

    link.focus();

    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("does not pull the page down to the footer when a click answer hands focus to 'Privacy choices'", async () => {
    const user = userEvent.setup();
    render(<Page />);
    const privacyChoices = screen.getByRole("button", { name: "Privacy choices" });
    farDownThePage(privacyChoices);

    await user.click(screen.getByRole("button", { name: "No thanks" }));

    expect(privacyChoices).toHaveFocus();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

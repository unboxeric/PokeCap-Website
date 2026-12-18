import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { JumpLink } from "@/components/forms/jump-link";

function Page({ withTarget = true }: { withTarget?: boolean }) {
  return (
    <>
      <JumpLink targetId="sell-form" focusId="sell-form-heading">
        Start the form
      </JumpLink>
      {withTarget ? (
        <section id="sell-form">
          <h2 id="sell-form-heading" tabIndex={-1}>
            Tell us about your cards
          </h2>
        </section>
      ) : null}
    </>
  );
}

describe("JumpLink", () => {
  it("is an ordinary link to the form further down the page, so it works without JavaScript", () => {
    render(<Page />);
    expect(screen.getByRole("link", { name: "Start the form" })).toHaveAttribute("href", "#sell-form");
  });

  it("takes the keyboard to the form's heading when followed, with a click or with Enter", async () => {
    const user = userEvent.setup();
    render(<Page />);
    const link = screen.getByRole("link", { name: "Start the form" });
    const heading = screen.getByRole("heading", { name: "Tell us about your cards" });

    await user.click(link);
    expect(heading).toHaveFocus();

    link.focus();
    await user.keyboard("{Enter}");
    expect(heading).toHaveFocus();
  });

  it("does nothing harmful when the heading is not on the page", async () => {
    const user = userEvent.setup();
    render(<Page withTarget={false} />);

    await user.click(screen.getByRole("link", { name: "Start the form" }));

    expect(screen.getByRole("link", { name: "Start the form" })).toBeInTheDocument();
  });
});

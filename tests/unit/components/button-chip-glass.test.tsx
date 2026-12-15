import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, ButtonLink, capClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Glass, LiquidGlassDefs } from "@/components/ui/glass";

describe("Button", () => {
  it("does not send the form it sits in unless it is asked to", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Add a photo</Button>
        <Button type="submit">Send</Button>
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Add a photo" }));
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("runs its action on a click and from the keyboard", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Open all answers</Button>);

    await user.click(screen.getByRole("button", { name: "Open all answers" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");

    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("takes its name from aria-label when it only holds an icon", () => {
    render(
      <Button iconOnly aria-label="Close menu">
        <svg aria-hidden="true" />
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Close menu" })).toHaveClass("cap", "cap-icon");
  });

  it("does nothing when it is disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("wears the cap look in the tone and size asked for", () => {
    render(
      <>
        <Button>Plain</Button>
        <Button tone="caramel" size="lg" className="w-full">
          Big caramel
        </Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Plain" })).toHaveClass("cap");
    expect(screen.getByRole("button", { name: "Big caramel" })).toHaveClass("cap", "cap-caramel", "cap-lg", "w-full");
  });
});

describe("ButtonLink", () => {
  it("is a link, not a button, and goes where it says", () => {
    render(
      <ButtonLink href="/sell" tone="caramel">
        Sell us your cards
      </ButtonLink>,
    );

    const link = screen.getByRole("link", { name: "Sell us your cards" });
    expect(link).toHaveAttribute("href", "/sell");
    expect(link).toHaveClass("cap", "cap-caramel");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("capClass", () => {
  it("lets a class given by the page win over the cap's own", () => {
    // Used where a plain <a> or <button> needs the cap look (the event link, the menu button).
    expect(capClass({ tone: "paper", size: "sm" }, "lg:hidden")).toBe("cap cap-paper cap-sm lg:hidden");
    expect(capClass()).toBe("cap");
  });
});

describe("Chip", () => {
  it("shows its text as a small label in the tone asked for", () => {
    render(
      <>
        <Chip>Finished</Chip>
        <Chip tone="butter">Today</Chip>
      </>,
    );

    expect(screen.getByText("Finished")).toHaveClass("chip");
    expect(screen.getByText("Today")).toHaveClass("chip", "chip-butter");
  });

  it("passes other attributes through", () => {
    render(
      <Chip tone="aqua" title="Starts this Saturday" className="shrink-0">
        This weekend
      </Chip>,
    );

    expect(screen.getByTitle("Starts this Saturday")).toHaveClass("chip", "chip-aqua", "shrink-0");
  });
});

describe("Glass", () => {
  it("is a plain div with the sticker and glass look unless told otherwise", () => {
    render(<Glass data-testid="pane">Content</Glass>);

    const pane = screen.getByTestId("pane");
    expect(pane.tagName).toBe("DIV");
    expect(pane).toHaveClass("sticker", "glass", "text-ink");
    expect(pane).not.toHaveClass("glass-clear", "glass-refract");
    expect(pane).toHaveTextContent("Content");
  });

  it("renders the element it is asked for, with that element's attributes", () => {
    render(
      <>
        <h3 id="event-title">Sample card show</h3>
        <Glass as="article" aria-labelledby="event-title" className="p-4">
          Details
        </Glass>
        <Glass as="a" href="/schedule">
          See the schedule
        </Glass>
      </>,
    );

    const article = screen.getByRole("article", { name: "Sample card show" });
    expect(article).toHaveClass("sticker", "glass", "p-4");

    const link = screen.getByRole("link", { name: "See the schedule" });
    expect(link).toHaveAttribute("href", "/schedule");
    expect(link).toHaveClass("sticker", "glass");
  });

  it("adds the clearer pane and the refraction only when asked", () => {
    render(
      <Glass clear refract data-testid="pane">
        Badge
      </Glass>,
    );

    expect(screen.getByTestId("pane")).toHaveClass("sticker", "glass", "glass-clear", "glass-refract");
  });
});

describe("LiquidGlassDefs", () => {
  it("is hidden from assistive technology and cannot take focus", () => {
    const { container } = render(<LiquidGlassDefs />);

    // An <svg> with no role or name: there is nothing to query by, so look at the element itself.
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("defines the filter that the glass styles point at", () => {
    const { container } = render(<LiquidGlassDefs />);

    // globals.css refers to this id: backdrop-filter: url("#pokecap-liquid-glass").
    expect(container.querySelector("filter")).toHaveAttribute("id", "pokecap-liquid-glass");
  });
});

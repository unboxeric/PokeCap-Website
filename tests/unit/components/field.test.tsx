import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";

/** The three field kinds share one contract, so each promise is checked for all of them. */
const kinds: {
  kind: string;
  role: "textbox" | "combobox";
  field: (props: { label: string; hint?: string; error?: string | null; optional?: boolean; id?: string }) => ReactElement;
}[] = [
  { kind: "InputField", role: "textbox", field: (props) => <InputField name="thing" {...props} /> },
  { kind: "TextareaField", role: "textbox", field: (props) => <TextareaField name="thing" {...props} /> },
  {
    kind: "SelectField",
    role: "combobox",
    field: (props) => (
      <SelectField name="thing" {...props}>
        <option value="a">First choice</option>
        <option value="b">Second choice</option>
      </SelectField>
    ),
  },
];

describe.each(kinds)("$kind", ({ role, field }) => {
  it("ties its visible label to the control", async () => {
    const user = userEvent.setup();
    render(field({ label: "Your name" }));

    const control = screen.getByRole(role, { name: "Your name" });
    expect(screen.getByLabelText("Your name")).toBe(control);

    // Clicking the words puts the visitor in the control, as a real label does.
    await user.click(screen.getByText("Your name"));
    expect(control).toHaveFocus();
  });

  it("uses the ink focus ring, which keeps 3:1 contrast on paper and glass", () => {
    render(field({ label: "Your name" }));
    expect(screen.getByRole(role, { name: "Your name" })).toHaveClass("input", "focus-visible:outline-ink");
  });

  it("keeps the label tied when the page gives the control its own id", () => {
    render(field({ label: "Your name", id: "my-field" }));

    expect(screen.getByRole(role, { name: "Your name" })).toHaveAttribute("id", "my-field");
  });

  it("is required unless it is marked optional, and says so in the label", () => {
    const { unmount } = render(field({ label: "Your name" }));
    expect(screen.getByRole(role, { name: "Your name" })).toBeRequired();
    unmount();

    render(field({ label: "Link to photos", optional: true }));
    // The name is matched loosely: the test library drops the space before "(optional)" that browsers keep.
    const optional = screen.getByRole(role, { name: /^Link to photos\s*\(optional\)$/ });
    expect(optional).not.toBeRequired();
    expect(screen.getByText(/^Link to photos/)).toHaveTextContent("Link to photos (optional)");
  });

  it("has no description and is not marked invalid when there is no hint and no error", () => {
    render(field({ label: "Your name" }));

    const control = screen.getByRole(role, { name: "Your name" });
    expect(control).not.toHaveAttribute("aria-describedby");
    expect(control).not.toHaveAttribute("aria-invalid");
  });

  it("reads the hint out with the control", () => {
    render(field({ label: "Your name", hint: "As you would like us to address you." }));

    const control = screen.getByRole(role, { name: "Your name" });
    expect(control).toHaveAccessibleDescription("As you would like us to address you.");
    expect(screen.getByText("As you would like us to address you.")).toBeVisible();
    expect(control).not.toHaveAttribute("aria-invalid");
  });

  it("marks the control invalid and reads the error out with it", () => {
    render(field({ label: "Your name", error: "Enter your name." }));

    const control = screen.getByRole(role, { name: "Your name" });
    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAccessibleDescription("Enter your name.");
    expect(screen.getByText("Enter your name.")).toBeVisible();
  });

  it("reads the hint first and the error after it when it has both", () => {
    render(field({ label: "Your name", hint: "As you would like us to address you.", error: "Enter your name." }));

    expect(screen.getByRole(role, { name: "Your name" })).toHaveAccessibleDescription(
      "As you would like us to address you. Enter your name.",
    );
  });

  it("drops the error again once the problem is fixed", () => {
    const { rerender } = render(field({ label: "Your name", hint: "A hint.", error: "Enter your name." }));
    rerender(field({ label: "Your name", hint: "A hint.", error: null }));

    const control = screen.getByRole(role, { name: "Your name" });
    expect(control).not.toHaveAttribute("aria-invalid");
    expect(control).toHaveAccessibleDescription("A hint.");
    expect(screen.queryByText("Enter your name.")).not.toBeInTheDocument();
  });

  it("gives two fields with the same label their own ids", () => {
    render(
      <>
        {field({ label: "Your name", hint: "First hint." })}
        {field({ label: "Your name", hint: "Second hint." })}
      </>,
    );

    const [first, second] = screen.getAllByRole(role, { name: "Your name" });
    expect(first.id).not.toBe(second.id);
    expect(first).toHaveAccessibleDescription("First hint.");
    expect(second).toHaveAccessibleDescription("Second hint.");
  });
});

describe("what the fields pass on to the control", () => {
  it("passes input settings through and takes what is typed", async () => {
    const user = userEvent.setup();
    render(<InputField label="Email address" name="email" type="email" autoComplete="email" maxLength={10} />);

    const input = screen.getByRole("textbox", { name: "Email address" });
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("autocomplete", "email");

    await user.type(input, "ash@example.com");
    // maxLength is honoured, so the browser stops a visitor before the server has to.
    expect(input).toHaveValue("ash@exampl");
  });

  it("starts a textarea with the value it is given", () => {
    render(<TextareaField label="Your message" name="message" defaultValue="Hello there" rows={6} />);

    expect(screen.getByRole("textbox", { name: "Your message" })).toHaveValue("Hello there");
  });

  it("offers the options of a select and starts on the one asked for", async () => {
    const user = userEvent.setup();
    render(
      <SelectField label="What is it about?" name="topic" defaultValue="show">
        <option value="general">A general question</option>
        <option value="show">An upcoming show</option>
      </SelectField>,
    );

    const select = screen.getByRole("combobox", { name: "What is it about?" });
    expect(select).toHaveValue("show");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "A general question",
      "An upcoming show",
    ]);

    await user.selectOptions(select, "A general question");
    expect(select).toHaveValue("general");
  });

  it("lets a form reach the control through a ref, to move focus to it", () => {
    let input: HTMLInputElement | null = null;
    render(
      <InputField
        label="Your name"
        name="name"
        ref={(element) => {
          input = element;
        }}
      />,
    );

    expect(input).toBe(screen.getByRole("textbox", { name: "Your name" }));
  });
});

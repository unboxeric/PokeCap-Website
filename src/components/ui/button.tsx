import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonTone = "aqua" | "lagoon" | "teal" | "caramel" | "paper" | "berry";
export type ButtonSize = "sm" | "md" | "lg";

const tones: Record<ButtonTone, string> = {
  aqua: "",
  lagoon: "cap-lagoon",
  teal: "cap-teal",
  caramel: "cap-caramel",
  paper: "cap-paper",
  berry: "cap-berry",
};

const sizes: Record<ButtonSize, string> = { sm: "cap-sm", md: "", lg: "cap-lg" };

interface CapStyle {
  tone?: ButtonTone;
  size?: ButtonSize;
  /** Square, icon-only button. Always pass an aria-label with this. */
  iconOnly?: boolean;
}

export function capClass({ tone = "aqua", size = "md", iconOnly = false }: CapStyle = {}, className?: string) {
  return cn("cap", tones[tone], sizes[size], iconOnly && "cap-icon", className);
}

type ButtonProps = ComponentProps<"button"> & CapStyle & { children: ReactNode };

/** The PokeCap "cap" button. Defaults to type="button" so it never submits a form by accident. */
export function Button({ tone, size, iconOnly, className, type = "button", children, ...props }: ButtonProps) {
  return (
    <button type={type} className={capClass({ tone, size, iconOnly }, className)} {...props}>
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & CapStyle & { children: ReactNode };

/** A link that looks like a cap button. Use for navigation; use Button for actions. */
export function ButtonLink({ tone, size, iconOnly, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={capClass({ tone, size, iconOnly }, className)} {...props}>
      {children}
    </Link>
  );
}

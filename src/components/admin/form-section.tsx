import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FormSectionProps {
  title: string;
  /** A line under the title. */
  description?: ReactNode;
  /** Heading level of the title. Defaults to 2. */
  headingLevel?: 2 | 3;
  /** "danger" gives the section a berry outline, for things that cannot be undone. */
  tone?: "plain" | "danger";
  className?: string;
  children: ReactNode;
}

/**
 * A titled panel: one group of fields in a form, or one block of facts on a
 * detail page. A calm Liquid Glass panel: no offset shadow, a thinner outline.
 */
export function FormSection({
  title,
  description,
  headingLevel = 2,
  tone = "plain",
  className,
  children,
}: FormSectionProps) {
  const Heading = `h${headingLevel}` as const;
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "glass glass-panel rounded-[1.125rem] border-2 p-4 text-ink sm:p-5",
        tone === "danger" ? "border-berry/60" : "border-pine/25",
        className,
      )}
    >
      <Heading id={headingId} className="font-display text-[1.12rem] leading-tight font-semibold">
        {title}
      </Heading>
      {description ? <p className="mt-1 text-[0.95rem] text-ink-soft">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

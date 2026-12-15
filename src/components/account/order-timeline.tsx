import { CheckCircleIcon, CircleDashedIcon, CircleIcon } from "@phosphor-icons/react/dist/ssr";
import { dateAttribute, formatDate, timelineStateLabel, type TimelineStep } from "@/lib/account/status";
import { cn } from "@/lib/utils";

/**
 * An order's progress as a short list of steps, oldest first.
 *
 * Each step says in words whether it is done, next or later (never by colour
 * or icon alone), and shows its date when the order has one on record.
 */
export function OrderTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        const Icon = step.state === "done" ? CheckCircleIcon : step.state === "next" ? CircleIcon : CircleDashedIcon;
        const date = formatDate(step.at);
        return (
          <li key={`${step.key}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
            {/* The line joining this step to the next one. Decoration only. */}
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-7 bottom-0 left-[0.8125rem] w-0.5 -translate-x-1/2",
                  step.state === "done" ? "bg-teal-deep" : "bg-pine/25",
                )}
              />
            )}
            <Icon
              aria-hidden="true"
              weight={step.state === "done" ? "fill" : "bold"}
              className={cn("size-[1.625rem] shrink-0", step.state === "done" ? "text-teal-deep" : "text-ink-soft")}
            />
            <div className="min-w-0 pt-0.5">
              <p className={cn("leading-tight", step.state === "later" ? "text-ink-soft" : "font-bold")}>{step.label}</p>
              <p className="mt-0.5 text-[0.95rem] text-ink-soft">
                {timelineStateLabel[step.state]}
                {date ? (
                  <>
                    {", "}
                    <time dateTime={dateAttribute(step.at)}>{date}</time>
                  </>
                ) : null}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

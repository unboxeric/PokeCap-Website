"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Accordion } from "radix-ui";
import { CaretDownIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { cn } from "@/lib/utils";
import styles from "./faq-accordion.module.css";

export interface FaqAccordionItem {
  /** Unique on the page. Also the address of the question: /faq#id */
  id: string;
  question: string;
  /** Rendered on the server and passed in ready to show. */
  answer: ReactNode;
}

export interface FaqAccordionGroup {
  id: string;
  title: string;
  /** Optional decorative sticker shown beside the group's heading (hidden from screen readers). */
  icon?: ReactNode;
  items: readonly FaqAccordionItem[];
}

/** A different wash of colour behind each group's glass panel, so the groups read apart. */
const STAGES = ["glass-stage", "glass-stage glass-stage-cool", "glass-stage glass-stage-warm"] as const;

/** Without JavaScript the questions cannot be opened, so show every answer and drop the "open all" button. */
const NO_SCRIPT_CSS =
  "[data-faq-answer]{grid-template-rows:1fr!important;visibility:visible!important}[data-faq-toggle-all]{display:none!important}";

/**
 * The questions on /faq, grouped under headings, each answer folding away.
 *
 * Radix Accordion supplies the keyboard behaviour (Enter or Space to open,
 * arrow keys to move between questions in a group, Home and End) and the
 * aria-expanded / aria-controls wiring. Each question is a real <h3>
 * containing a real <button>, under its group's <h2>.
 *
 * One list of open questions is shared by every group so the "open all"
 * button works across the page, and a link to /faq#some-question opens that
 * question on arrival.
 *
 * Every answer is kept in the page (`forceMount`) and folded away with CSS
 * when closed, so the text is in the HTML the server sends: search engines
 * see the same answers as the FAQ structured data, and with JavaScript
 * switched off the answers are simply all shown.
 */
export function FaqAccordion({ groups }: { groups: readonly FaqAccordionGroup[] }) {
  const allIds = groups.flatMap((group) => group.items.map((item) => item.id));
  // A plain string, so the effect below only re-runs if the questions themselves change.
  const idList = allIds.join(" ");
  const [open, setOpen] = useState<string[]>([]);
  const allOpen = open.length === allIds.length;

  useEffect(() => {
    const known = idList.split(" ");
    function openFromAddress() {
      let id = window.location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        return; // a malformed address is simply ignored
      }
      if (!known.includes(id)) return;
      setOpen((current) => (current.includes(id) ? current : [...current, id]));
    }

    // Wait a frame so the first paint matches what the server sent.
    const frame = requestAnimationFrame(openFromAddress);
    window.addEventListener("hashchange", openFromAddress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openFromAddress);
    };
  }, [idList]);

  return (
    <div className="flex flex-col gap-12">
      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>
      <p data-faq-toggle-all className="-mb-6 flex justify-start">
        <Button tone="paper" size="sm" className="cap-glass" onClick={() => setOpen(allOpen ? [] : allIds)}>
          {allOpen ? "Close all answers" : "Open all answers"}
        </Button>
      </p>

      {groups.map((group, groupIndex) => {
        const groupIds = group.items.map((item) => item.id);
        return (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-heading`}
            className="prose-measure scroll-mt-28"
          >
            <h2 id={`${group.id}-heading`} className="faq-group-heading group display-md flex items-center gap-3">
              {group.icon}
              {group.title}
            </h2>
            <div className={cn("mt-5", STAGES[groupIndex % STAGES.length])}>
              <Accordion.Root
                type="multiple"
                value={open.filter((id) => groupIds.includes(id))}
                // Keep the other groups' open questions as they are; replace only this group's.
                onValueChange={(next) =>
                  setOpen((current) => [...current.filter((id) => !groupIds.includes(id)), ...next])
                }
                className={cn("divide-y-2 divide-pine/20 overflow-hidden", glassClass("panel"))}
              >
                {group.items.map((item) => (
                  <Accordion.Item key={item.id} value={item.id} id={item.id} className="faq-row scroll-mt-28">
                    <Accordion.Header asChild>
                      <h3 className="font-sans text-[1.06rem] leading-snug font-bold tracking-normal">
                        <Accordion.Trigger className="group flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-white/50 focus-visible:-outline-offset-4">
                          {item.question}
                          <CaretDownIcon
                            size={20}
                            weight="bold"
                            aria-hidden="true"
                            className="shrink-0 text-teal-deep transition-transform duration-200 group-data-[state=open]:rotate-180"
                          />
                        </Accordion.Trigger>
                      </h3>
                    </Accordion.Header>
                    <Accordion.Content forceMount className={styles.answer}>
                      <div data-faq-answer className={styles.reveal}>
                        <div className={styles.clip}>
                          <div className="px-5 pt-3 pb-5">{item.answer}</div>
                        </div>
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </div>
          </section>
        );
      })}
    </div>
  );
}

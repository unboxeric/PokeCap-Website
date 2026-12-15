"use client";

import type { ReactNode } from "react";
import { Accordion } from "radix-ui";
import { CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import styles from "./info-accordion.module.css";

export interface InfoAccordionItem {
  id: string;
  title: string;
  content: ReactNode;
}

interface InfoAccordionProps {
  items: readonly InfoAccordionItem[];
  /** Heading level for the titles, so they fit the page outline. */
  headingLevel?: 2 | 3;
  className?: string;
}

/**
 * Fold-away answers ("What does Near Mint mean?"). Radix Accordion supplies
 * the keyboard behaviour and the aria-expanded / aria-controls wiring; each
 * title is a real heading containing a real button.
 */
export function InfoAccordion({ items, headingLevel = 2, className }: InfoAccordionProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Accordion.Root type="multiple" className={cn("sticker divide-y-2 divide-pine/20 overflow-hidden", className)}>
      {items.map((item) => (
        <Accordion.Item key={item.id} value={item.id}>
          <Accordion.Header asChild>
            <Heading className="font-sans text-[1.02rem] leading-snug font-bold tracking-normal">
              <Accordion.Trigger className="group flex min-h-12 w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-foam focus-visible:-outline-offset-4">
                {item.title}
                <CaretDownIcon
                  size={18}
                  weight="bold"
                  aria-hidden="true"
                  className="shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
                />
              </Accordion.Trigger>
            </Heading>
          </Accordion.Header>
          <Accordion.Content className={styles.content}>
            <div className="px-5 pt-1 pb-5">{item.content}</div>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

import Link from "next/link";
import { Fragment } from "react";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/ssr";
import { isInternalHref, isLink, isStrong, type Block, type Line } from "@/content/rich-text";
import { cn } from "@/lib/utils";

/**
 * Turns the plain-data text in src/content/ into HTML. Everything is rendered
 * as React text nodes, so nothing in the content can ever inject markup.
 */

/** One run of text with its links and bold words. */
export function RichLine({ line }: { line: Line }) {
  return (
    <>
      {line.map((span, index) => {
        if (typeof span === "string") return <Fragment key={index}>{span}</Fragment>;
        if (isStrong(span)) return <strong key={index}>{span.text}</strong>;
        if (isLink(span)) {
          return isInternalHref(span.href) ? (
            <Link key={index} href={span.href} className="link">
              {span.text}
            </Link>
          ) : (
            // Email addresses have no spaces, so let them wrap on narrow screens instead of overflowing.
            <a key={index} href={span.href} className="link [overflow-wrap:anywhere]">
              {span.text}
            </a>
          );
        }
        return null;
      })}
    </>
  );
}

/** A value the owner has not confirmed yet: clearly marked, so it is never mistaken for a promise. */
export function PendingNote({ line, className }: { line: Line; className?: string }) {
  return (
    <p
      className={cn("flex gap-3 rounded-2xl border-2 border-dashed border-caramel-deep bg-cream px-4 py-3", className)}
    >
      <HourglassMediumIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
      <span>
        <strong>Still to be confirmed: </strong>
        <RichLine line={line} />
      </span>
    </p>
  );
}

interface ProseProps {
  blocks: readonly Block[];
  className?: string;
}

/** Paragraphs, lists and "still to be confirmed" notes, spaced for comfortable reading. */
export function Prose({ blocks, className }: ProseProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {blocks.map((block, index) => {
        if (block.type === "paragraph") {
          return (
            <p key={index}>
              <RichLine line={block.line} />
            </p>
          );
        }
        if (block.type === "pending") return <PendingNote key={index} line={block.line} />;

        const List = block.ordered ? "ol" : "ul";
        return (
          <List
            key={index}
            className={cn(
              "flex flex-col gap-2.5 pl-6 marker:font-bold marker:text-teal-deep",
              block.ordered ? "list-decimal" : "list-disc",
            )}
          >
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="pl-1">
                <RichLine line={item} />
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

/**
 * A very small "rich text" format for the content pages.
 *
 * The words on /faq, /privacy, /terms and /shipping-returns are plain data
 * (see the other files in this folder), so they can be read, edited and tested
 * without touching page code, and so the same answer can be shown on the page
 * AND turned into plain text for search engines.
 *
 * Text is built from a few pieces:
 *   "plain words"                       a string
 *   link("label", "/somewhere")         a link
 *   strong("words")                     bold words
 * and those are grouped into blocks:
 *   p("One ", link("paragraph", "/x"), ".")
 *   list(["first item"], ["second ", strong("item")])
 *   pending("What still has to be decided.")
 *
 * No "server-only" import and no React here: this file is pure data helpers.
 */

export interface LinkSpan {
  text: string;
  /** Site path ("/faq"), mailto: address or full https:// address. */
  href: string;
}

export interface StrongSpan {
  text: string;
  strong: true;
}

export type Span = string | LinkSpan | StrongSpan;

/** One run of text: a paragraph, or one item in a list. */
export type Line = readonly Span[];

export type Block =
  | { type: "paragraph"; line: Line }
  | { type: "list"; ordered: boolean; items: readonly Line[] }
  /** Something the owner has not confirmed yet. Shown as a clearly marked note, never as a fact. */
  | { type: "pending"; line: Line };

/** A titled part of a page. `id` is used for "on this page" links, so keep it short, lowercase and stable. */
export interface ContentSection {
  id: string;
  title: string;
  blocks: readonly Block[];
}

export function link(text: string, href: string): LinkSpan {
  return { text, href };
}

export function strong(text: string): StrongSpan {
  return { text, strong: true };
}

export function p(...line: Span[]): Block {
  return { type: "paragraph", line };
}

export function list(...items: Line[]): Block {
  return { type: "list", ordered: false, items };
}

export function steps(...items: Line[]): Block {
  return { type: "list", ordered: true, items };
}

export function pending(...line: Span[]): Block {
  return { type: "pending", line };
}

export function isLink(span: Span): span is LinkSpan {
  return typeof span !== "string" && "href" in span;
}

export function isStrong(span: Span): span is StrongSpan {
  return typeof span !== "string" && "strong" in span;
}

/** True for links that stay on this site, such as "/faq" or "/faq#returns". */
export function isInternalHref(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/** The words of a line with links and bold removed. */
export function lineToPlainText(line: Line): string {
  return line.map((span) => (typeof span === "string" ? span : span.text)).join("");
}

/**
 * The words of some blocks as one plain string, for structured data.
 * Lists become sentences ("First; second; third."), and "pending" notes are
 * left out, because search engines should only be told confirmed facts.
 */
export function blocksToPlainText(blocks: readonly Block[]): string {
  return blocks
    .map((block) => {
      if (block.type === "pending") return "";
      if (block.type === "paragraph") return lineToPlainText(block.line).trim();
      return block.items
        .map((item) => lineToPlainText(item).trim().replace(/[.;]$/, ""))
        .filter(Boolean)
        .join("; ")
        .concat(".");
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

import { conditionLabels, type Product } from "./types";

type Describable = Pick<Product, "setName" | "cardNumber" | "condition" | "gradingCompany" | "grade" | "available">;

/** "Obsidian Flames #223/197", or null when the listing has neither. */
export function setLine(product: Pick<Product, "setName" | "cardNumber">): string | null {
  const parts = [product.setName, product.cardNumber ? `#${product.cardNumber}` : null].filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}

/** "PSA 10" for slabs, the condition code for raw cards, otherwise null. */
export function gradeLabel(product: Pick<Product, "condition" | "gradingCompany" | "grade">): string | null {
  if (product.gradingCompany && product.grade !== null) return `${product.gradingCompany} ${product.grade}`;
  return product.condition;
}

/** Spoken version of gradeLabel: "Near Mint" rather than "NM". */
export function gradeDescription(product: Pick<Product, "condition" | "gradingCompany" | "grade">): string | null {
  if (product.gradingCompany && product.grade !== null) return `Graded ${product.gradingCompany} ${product.grade}`;
  return product.condition ? conditionLabels[product.condition] : null;
}

export type StockLevel = "sold-out" | "last-one" | "low" | "in-stock";

export function stockLevel(available: number): StockLevel {
  if (available <= 0) return "sold-out";
  if (available === 1) return "last-one";
  if (available <= 3) return "low";
  return "in-stock";
}

export function stockLabel(product: Pick<Describable, "available">): string {
  switch (stockLevel(product.available)) {
    case "sold-out":
      return "Sold out";
    case "last-one":
      return "Last one";
    case "low":
      return `Only ${product.available} left`;
    default:
      return "In stock";
  }
}

export type StockTone = "leaf" | "butter" | "berry";

/** Chip colour for a stock level. The label text always says the same thing in words. */
export function stockTone(available: number): StockTone {
  const level = stockLevel(available);
  if (level === "sold-out") return "berry";
  return level === "in-stock" ? "leaf" : "butter";
}

/** Slugs are lowercase words joined by hyphens (the database enforces the same pattern). */
export function isProductSlug(value: string): boolean {
  return value.length <= 96 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}

/** One or two plain sentences for search results and link previews, cut at a word. */
export function metaDescription(
  product: Pick<Product, "name" | "description" | "setName" | "cardNumber">,
  limit = 160,
): string {
  const text =
    product.description.replace(/\s+/g, " ").trim() || [product.name, setLine(product)].filter(Boolean).join(", ");
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), limit - 40)).trimEnd()}…`;
}

import {
  CARD_ELEMENTS,
  PRODUCT_CATEGORIES,
  type CardCondition,
  type CardElement,
  type Product,
  type ProductCategory,
} from "@/lib/catalog/types";
import { siteConfig } from "@/config/site";
import { MAX_QUANTITY_PER_LINE } from "./limits";

/** One listing in the cart, with a snapshot of how it looked when it was added. */
export interface CartLine {
  productId: string;
  quantity: number;
  /** Snapshot for rendering the cart without a round trip. */
  slug: string;
  name: string;
  category: ProductCategory;
  element: CardElement;
  setName: string | null;
  cardNumber: string | null;
  condition: CardCondition | null;
  gradingCompany: string | null;
  grade: number | null;
  imageUrl: string | null;
  priceCents: number;
  currency: string;
  /** Units that were available when the line was added or last refreshed. */
  maxQuantity: number;
}

export function lineFromProduct(product: Product, quantity: number): CartLine {
  return {
    productId: product.id,
    quantity,
    slug: product.slug,
    name: product.name,
    category: product.category,
    element: product.element,
    setName: product.setName,
    cardNumber: product.cardNumber,
    condition: product.condition,
    gradingCompany: product.gradingCompany,
    grade: product.grade,
    imageUrl: product.imageUrls[0] ?? null,
    priceCents: product.priceCents,
    currency: product.currency,
    maxQuantity: product.available,
  };
}

const text = (value: unknown, max: number): string | null =>
  typeof value === "string" && value.length > 0 ? value.slice(0, max) : null;

/**
 * Reads one saved cart line back from localStorage. Anything in storage can
 * be stale or hand-edited, so every field is checked and given a safe default.
 * Returns null for entries that cannot be shown at all.
 */
export function parseStoredLine(value: unknown): CartLine | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Record<string, unknown>;

  const productId = text(raw.productId, 64);
  const slug = text(raw.slug, 96);
  const name = text(raw.name, 160);
  if (!productId || !slug || !name) return null;
  if (typeof raw.priceCents !== "number" || !Number.isInteger(raw.priceCents) || raw.priceCents < 0) return null;
  if (typeof raw.quantity !== "number" || !Number.isInteger(raw.quantity) || raw.quantity < 1) return null;

  const maxQuantity =
    typeof raw.maxQuantity === "number" && Number.isInteger(raw.maxQuantity) && raw.maxQuantity > 0
      ? raw.maxQuantity
      : MAX_QUANTITY_PER_LINE;

  return {
    productId,
    slug,
    name,
    quantity: Math.min(raw.quantity, MAX_QUANTITY_PER_LINE),
    category: (PRODUCT_CATEGORIES as readonly unknown[]).includes(raw.category)
      ? (raw.category as ProductCategory)
      : "singles",
    element: (CARD_ELEMENTS as readonly unknown[]).includes(raw.element) ? (raw.element as CardElement) : "colorless",
    setName: text(raw.setName, 120),
    cardNumber: text(raw.cardNumber, 24),
    condition: ["NM", "LP", "MP", "HP", "DMG"].includes(raw.condition as string)
      ? (raw.condition as CardCondition)
      : null,
    gradingCompany: text(raw.gradingCompany, 12),
    grade: typeof raw.grade === "number" && Number.isFinite(raw.grade) ? raw.grade : null,
    // Only web addresses: this value ends up in an <img src>.
    imageUrl:
      typeof raw.imageUrl === "string" && /^https?:\/\//.test(raw.imageUrl) ? raw.imageUrl.slice(0, 1000) : null,
    priceCents: raw.priceCents,
    currency:
      typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : siteConfig.commerce.currency,
    maxQuantity,
  };
}

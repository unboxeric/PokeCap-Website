import { siteConfig } from "@/config/site";
import type { CardCondition, CardElement, Product, ProductCategory } from "./types";
import { CARD_ELEMENTS } from "./types";

/** Columns the storefront reads. Keep in sync with supabase/migrations. */
export const PRODUCT_COLUMNS =
  "id, slug, name, category, description, set_name, card_number, rarity, condition, finish, language, grading_company, grade, cert_number, element, price_cents, compare_at_cents, currency, available, image_urls, featured, created_at";

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string | null;
  set_name: string | null;
  card_number: string | null;
  rarity: string | null;
  condition: CardCondition | null;
  finish: string | null;
  language: string | null;
  grading_company: string | null;
  grade: number | string | null;
  cert_number?: string | null;
  element: string | null;
  price_cents: number;
  compare_at_cents: number | null;
  currency: string | null;
  available: number;
  image_urls: string[] | null;
  featured: boolean | null;
  created_at: string;
}

const isElement = (value: string | null): value is CardElement =>
  value !== null && (CARD_ELEMENTS as readonly string[]).includes(value);

export function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description ?? "",
    setName: row.set_name,
    cardNumber: row.card_number,
    rarity: row.rarity,
    condition: row.condition,
    finish: row.finish,
    language: row.language ?? "English",
    gradingCompany: row.grading_company,
    grade: row.grade === null ? null : Number(row.grade),
    certNumber: row.cert_number ?? null,
    element: isElement(row.element) ? row.element : "colorless",
    priceCents: row.price_cents,
    compareAtCents: row.compare_at_cents,
    currency: (row.currency ?? siteConfig.commerce.currency).toUpperCase(),
    available: Math.max(0, row.available),
    imageUrls: row.image_urls ?? [],
    featured: Boolean(row.featured),
    createdAt: row.created_at,
  };
}

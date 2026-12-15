/** Shared catalogue types. The database schema in supabase/migrations mirrors these. */

export const PRODUCT_CATEGORIES = ["singles", "sealed", "graded", "accessories"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CARD_CONDITIONS = ["NM", "LP", "MP", "HP", "DMG"] as const;
export type CardCondition = (typeof CARD_CONDITIONS)[number];

export const CARD_ELEMENTS = [
  "fire",
  "water",
  "grass",
  "lightning",
  "psychic",
  "fighting",
  "darkness",
  "metal",
  "dragon",
  "colorless",
] as const;
export type CardElement = (typeof CARD_ELEMENTS)[number];

export const SORT_OPTIONS = ["newest", "price-asc", "price-desc", "name"] as const;
export type ProductSort = (typeof SORT_OPTIONS)[number];

export const categoryLabels: Record<ProductCategory, string> = {
  singles: "Singles",
  sealed: "Sealed product",
  graded: "Graded slabs",
  accessories: "Sleeves and supplies",
};

export const conditionLabels: Record<CardCondition, string> = {
  NM: "Near Mint",
  LP: "Lightly Played",
  MP: "Moderately Played",
  HP: "Heavily Played",
  DMG: "Damaged",
};

export const sortLabels: Record<ProductSort, string> = {
  newest: "Newest first",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Name: A to Z",
};

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  setName: string | null;
  cardNumber: string | null;
  rarity: string | null;
  condition: CardCondition | null;
  finish: string | null;
  language: string;
  gradingCompany: string | null;
  grade: number | null;
  /** Certification number printed on a graded slab, when the listing has one. */
  certNumber?: string | null;
  /** Drives the generated placeholder artwork when a listing has no photos yet. */
  element: CardElement;
  /** Price in minor units (cents). */
  priceCents: number;
  /** Optional "was" price in minor units. */
  compareAtCents: number | null;
  currency: string;
  /** Units a shopper can buy right now (stock minus units held in open checkouts). */
  available: number;
  imageUrls: string[];
  featured: boolean;
  createdAt: string;
}

export interface ProductFilters {
  category?: ProductCategory;
  q?: string;
  set?: string;
  condition?: CardCondition;
  /** Inclusive bounds, minor units. */
  minPriceCents?: number;
  maxPriceCents?: number;
  inStock?: boolean;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/** Where the catalogue shown on the site is coming from. */
export type CatalogSource = "database" | "sample";

export const DEFAULT_PAGE_SIZE = 12;

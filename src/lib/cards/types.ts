/** Shared card vocabulary used by the forms, the condition guide and the decorative card art. */

export const CARD_CONDITIONS = ["NM", "LP", "MP", "HP", "DMG"] as const;
export type CardCondition = (typeof CARD_CONDITIONS)[number];

export const conditionLabels: Record<CardCondition, string> = {
  NM: "Near Mint",
  LP: "Lightly Played",
  MP: "Moderately Played",
  HP: "Heavily Played",
  DMG: "Damaged",
};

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

/** The four shapes the generated artwork can draw. */
export const CARD_KINDS = ["singles", "sealed", "graded", "accessories"] as const;
export type CardKind = (typeof CARD_KINDS)[number];

/** What <CardArt> needs to draw one decorative card. */
export interface CardArtData {
  name: string;
  category: CardKind;
  element: CardElement;
  setName?: string | null;
  cardNumber?: string | null;
  gradingCompany?: string | null;
  grade?: number | null;
  /** A real photo of the card (path under public/). When present it is shown instead of the drawing. */
  photo?: string | null;
}

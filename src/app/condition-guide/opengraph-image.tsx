import { SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE, shareImage } from "@/lib/seo/share-image";
import { SHARE_PAGES } from "@/lib/seo/share-pages";

/** This page's share image: its title on the brand background. Words in src/lib/seo/share-pages.ts. */
const page = SHARE_PAGES["/condition-guide"];

export const alt = page.alt;
export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export default function Image() {
  return shareImage({ title: page.title });
}

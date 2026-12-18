import { SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE, shareImage } from "@/lib/seo/share-image";
import { guideSharePage } from "@/lib/seo/share-pages";

/** This guide's share image: its heading (from the guides registry) on the brand background. */
const page = guideSharePage("store-and-ship-pokemon-cards");

export const alt = page.alt;
export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export default function Image() {
  return shareImage({ title: page.title });
}

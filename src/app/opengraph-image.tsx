import { siteConfig } from "@/config/site";
import { SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE, shareImage } from "@/lib/seo/share-image";

/** The site's share image: the wordmark and what PokeCap does. Drawn in src/lib/seo/share-image.tsx. */
export const alt = siteConfig.shareImageAlt;
export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export default function Image() {
  return shareImage();
}

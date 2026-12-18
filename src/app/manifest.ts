import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/**
 * /manifest.webmanifest: what a phone or browser shows when someone adds the
 * site to their home screen.
 *
 * A manifest cannot read CSS variables, so the two colours are copied from
 * the design tokens in src/app/globals.css. If a token changes, change it
 * here too.
 */
const COLOR_MIST = "#e1f4e9"; // --color-mist: the page background
const COLOR_SKY = "#e6f1fa"; // --color-sky: also the browser theme colour in src/app/layout.tsx

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name}: ${siteConfig.tagline}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: siteConfig.locale,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: COLOR_MIST,
    theme_color: COLOR_SKY,
    icons: [
      // All three files live in public/brand/.
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // "Maskable" has extra padding, so a phone can crop it to a circle or rounded square without cutting the logo.
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

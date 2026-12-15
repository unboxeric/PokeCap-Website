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
const COLOR_MIST = "#e6f7f1"; // --color-mist: the page background
const COLOR_SKY = "#d4eefb"; // --color-sky: also the browser theme colour in src/app/layout.tsx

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
    categories: ["shopping"],
    icons: [
      // public/brand/
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // src/app/apple-icon.png and src/app/icon.png, which Next.js serves at these addresses
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "64x64", type: "image/png", purpose: "any" },
    ],
  };
}

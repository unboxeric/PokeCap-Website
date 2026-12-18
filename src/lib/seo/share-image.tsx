import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

/**
 * The picture shown when someone shares a link to the site (Facebook,
 * Messenger, Discord, X, iMessage and so on): 1200 by 630 pixels, drawn from
 * code with next/og so it always matches the brand and the page's title.
 *
 * Each `opengraph-image.tsx` file under src/app is one line that calls
 * shareImage() below. Without a title you get the site's own card (the
 * wordmark and what PokeCap does); with a title you get the page's card.
 * Next.js draws them once, during the build, and serves them as plain PNGs.
 *
 * The two fonts in ./fonts are the site's own (DynaPuff and Atkinson
 * Hyperlegible Next), from Google Fonts under the SIL Open Font License 1.1.
 * ImageResponse cannot use the fonts next/font loads for the pages, so it
 * reads its own copies.
 */

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;
export const SHARE_IMAGE_TYPE = "image/png";

/**
 * Brand colours, copied from the design tokens in src/app/globals.css (an
 * image cannot read CSS variables). If a token changes there, change it here.
 */
const COLOR = {
  sky: "#e6f1fa",
  mist: "#e1f4e9",
  butter: "#eff3cc",
  paper: "#f8fcff",
  pine: "#0b3a62",
  ink: "#042847",
  inkSoft: "#2d4a67",
  // --color-teal-deep (a denim blue now; the name is historical): 6.6:1 on paper.
  teal: "#275e90",
} as const;

/*
 * The fonts and the wordmark are read once, when this file is first loaded
 * (top-level await, as in the Next.js docs). Reading them inside shareImage()
 * instead would make the build treat each image as "needs a server", rather
 * than drawing it once. The paths are written out in full so the build copies
 * only these three files to the server, not the whole project.
 */
const [displayFont, bodyFont, wordmarkFile] = await Promise.all([
  readFile(join(process.cwd(), "src/lib/seo/fonts/DynaPuff-SemiBold.ttf")),
  readFile(join(process.cwd(), "src/lib/seo/fonts/AtkinsonHyperlegibleNext-Medium.ttf")),
  readFile(join(process.cwd(), "public/brand/pokecap-wordmark.png")),
]);
const wordmark = `data:image/png;base64,${wordmarkFile.toString("base64")}`;

export interface ShareImageInput {
  /** The page's title, drawn large. Leave out for the site's own card. */
  title?: string;
  /** A short line under the title. Defaults to what PokeCap does and where. */
  subtitle?: string;
}

export function shareImage({ title, subtitle }: ShareImageInput = {}): ImageResponse {
  const line = subtitle ?? siteConfig.shareImageTagline;
  // The wordmark file is 889 by 276; keep that shape at whatever width we draw it.
  const wordmarkWidth = title ? 330 : 760;
  const wordmarkHeight = Math.round((wordmarkWidth * 276) / 889);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 48,
          // The site's sky-to-butter background.
          background: `linear-gradient(135deg, ${COLOR.sky} 0%, ${COLOR.mist} 50%, ${COLOR.butter} 100%)`,
          fontFamily: "Atkinson",
          color: COLOR.ink,
        }}
      >
        {/* The "sticker": thick pine outline and a hard offset shadow, like the cards on the site. */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: title ? "space-between" : "center",
            alignItems: title ? "flex-start" : "center",
            padding: title ? "44px 56px" : 56,
            background: COLOR.paper,
            border: `6px solid ${COLOR.pine}`,
            borderRadius: 40,
            boxShadow: `12px 14px 0 0 ${COLOR.pine}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws plain <img>, not next/image. */}
          <img src={wordmark} width={wordmarkWidth} height={wordmarkHeight} alt="" />
          {title ? (
            <div
              style={{
                display: "flex",
                fontFamily: "DynaPuff",
                fontSize: title.length > 40 ? 58 : 68,
                lineHeight: 1.12,
                color: COLOR.ink,
                maxWidth: 980,
              }}
            >
              {title}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: title ? "space-between" : "center",
              alignItems: "flex-end",
              gap: 24,
              marginTop: title ? 0 : 36,
              fontSize: title ? 30 : 42,
              color: title ? COLOR.inkSoft : COLOR.ink,
            }}
          >
            <span>{line}</span>
            {title ? <span style={{ color: COLOR.teal, fontFamily: "DynaPuff" }}>{siteConfig.domain}</span> : null}
          </div>
        </div>
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      fonts: [
        { name: "DynaPuff", data: displayFont, weight: 600, style: "normal" },
        { name: "Atkinson", data: bodyFont, weight: 500, style: "normal" },
      ],
    },
  );
}

import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, DynaPuff } from "next/font/google";
import { siteConfig } from "@/config/site";
import { publicEnv } from "@/lib/env";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AmbientLight } from "@/components/motion/ambient-light";
import { LazyScrollProgress } from "@/components/motion/lazy-scroll-progress";
import "./globals.css";

const display = DynaPuff({
  subsets: ["latin"],
  variable: "--font-dynapuff",
  display: "swap",
});

const body = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: `${siteConfig.name}: ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // No title or description here: a page that sets none of its own would
  // inherit them and share as if it were the home page. Pages build theirs
  // with pageMetadata() (src/lib/seo/page-metadata.ts).
  openGraph: { type: "website", siteName: siteConfig.name, locale: "en_CA" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  verification: searchVerification(),
};

/**
 * The ownership codes for Google Search Console and Bing Webmaster Tools,
 * from siteConfig.searchVerification. A code left as null adds no tag.
 */
function searchVerification(): Metadata["verification"] {
  const { google, bing } = siteConfig.searchVerification;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#e6f1fa", // --color-sky (Frost)
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-CA" className={`${display.variable} ${body.variable}`}>
      {/* `isolate` keeps the backdrop (body::before) and the sunlight, both at negative z-index, behind the page but inside <body>. */}
      <body className="isolate flex min-h-dvh flex-col">
        <AppProviders>
          <a href="#main" className="skip-link cap cap-paper">
            Skip to main content
          </a>
          <SiteHeader />
          {/* Loaded after the page: the bar is invisible until the visitor scrolls. */}
          <LazyScrollProgress />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
          <AmbientLight />
        </AppProviders>
        {/* Vercel Web Analytics: page-view counts without cookies or personal data (see the privacy page). */}
        {/* Only on the real site: NEXT_PUBLIC_SITE_URL is set for production on Vercel. Elsewhere (next dev,
            local builds) there is nothing to count, and the debug script would load from a third-party host.
            (Vercel's own VERCEL variable is not exposed to this project's build, so it cannot be used here.) */}
        {process.env.NEXT_PUBLIC_SITE_URL === "https://pokecap.ca" ? <Analytics /> : null}
      </body>
    </html>
  );
}

"use client";

import { Atkinson_Hyperlegible_Next, DynaPuff } from "next/font/google";
import { PuffText } from "@/components/brand/puff-text";
import { siteConfig } from "@/config/site";
import { ErrorScreen } from "@/lib/observability/error-screen";
// This screen replaces the root layout, so it has to bring the styles itself.
import "./globals.css";

// Same fonts and variable names as src/app/layout.tsx.
const display = DynaPuff({ subsets: ["latin"], variable: "--font-dynapuff", display: "swap" });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap" });

/**
 * The last line of defence: shown when the root layout itself (header, footer,
 * providers) throws. It draws its own <html> and <body> and leans on as little
 * of the app as possible, so that whatever broke the layout cannot break this
 * screen too.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <header className="shell pt-6">
          {/* A plain link on purpose: a full page load gives the layout a fresh start. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="inline-block text-4xl no-underline">
            <PuffText text={siteConfig.name} />
            <span className="visually-hidden">: go to the home page</span>
          </a>
        </header>
        <main className="flex-1">
          <ErrorScreen error={error} retry={retry} boundary="root-layout" />
        </main>
      </body>
    </html>
  );
}

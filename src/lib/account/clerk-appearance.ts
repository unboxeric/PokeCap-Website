import type { ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/nextjs";

type ClerkAppearance = NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

/**
 * Makes Clerk's sign-in, sign-up and profile screens look like the rest of
 * PokeCap: paper cards with a thick pine outline and a hard offset shadow,
 * pill buttons in deep teal, and the site's two fonts.
 *
 * Every value points at a design token from src/app/globals.css through a CSS
 * variable, so a colour or font changed there changes here too. Nothing below
 * is a function, because this object is sent from the server to the browser.
 */

const outline = "var(--outline-width) solid var(--color-pine)";

export const clerkAppearance: ClerkAppearance = {
  variables: {
    // Deep teal carries white text at a readable contrast (the lighter teal does not).
    colorPrimary: "var(--color-teal-deep)",
    colorPrimaryForeground: "white",
    colorForeground: "var(--color-ink)",
    colorMutedForeground: "var(--color-ink-soft)",
    colorBackground: "var(--color-paper)",
    colorInput: "var(--color-paper)",
    colorInputForeground: "var(--color-ink)",
    colorNeutral: "var(--color-pine)",
    colorBorder: "var(--color-pine)",
    colorRing: "var(--color-lagoon)",
    colorDanger: "var(--color-berry)",
    colorSuccess: "var(--color-leaf)",
    fontFamily: "var(--font-sans)",
    fontFamilyButtons: "var(--font-display)",
    // 16px text: comfortable to read, and iOS does not zoom the page when an input is tapped.
    fontSize: "1rem",
    borderRadius: "0.95rem",
  },
  elements: {
    cardBox: {
      border: outline,
      borderRadius: "var(--radius-sticker)",
      boxShadow: "var(--shadow-sticker)",
    },
    headerTitle: {
      fontFamily: "var(--font-display)",
      fontWeight: 600,
      fontSize: "1.5rem",
    },
    formFieldLabel: {
      fontWeight: 700,
    },
    formFieldInput: {
      minHeight: "3rem",
      border: outline,
      borderRadius: "0.95rem",
      boxShadow: "none",
    },
    formButtonPrimary: {
      minHeight: "2.875rem",
      border: outline,
      borderRadius: "var(--radius-cap)",
      boxShadow: "0 4px 0 0 var(--color-pine)",
      fontWeight: 600,
      fontSize: "1.02rem",
      textTransform: "none",
    },
    socialButtonsBlockButton: {
      minHeight: "2.875rem",
      border: outline,
      borderRadius: "var(--radius-cap)",
      boxShadow: "none",
    },
    footerActionLink: {
      fontWeight: 700,
      textDecoration: "underline",
    },
  },
};

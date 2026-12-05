import type { Metadata } from "next";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import { LOCALE_META } from "@/i18n/config";
import { env } from "@/lib/env";
import "./globals.css";

// Fonts are self-hosted (app/fonts) instead of fetched from Google at build/dev time:
// - no network dependency, and no local() fallback faces (adjustFontFallback: false), so rendering
//   never depends on which fonts are installed on the device;
// - Next serves them from /_next/static/media with a long-lived immutable cache header in production,
//   so each font is downloaded once per version, not on every visit.
// next/font evaluates these options at build time, so values must be written literally (no constants).
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  preload: true,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }],
});

const readexArabic = localFont({
  src: "./fonts/readex-pro-arabic-wght-normal.woff2",
  weight: "160 700",
  variable: "--font-arabic",
  display: "swap",
  preload: true,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC" }],
});

export const instant = false;

const FONT_STACK =
  "var(--font-inter), var(--font-arabic), Arial, Helvetica, sans-serif";

const DEFAULT_THEME = "device" as const;

const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }],
});

// Runs before first paint so there is never a wrong-theme flash.
// Keep the logic in sync with components/theme-provider.tsx.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var key = "versatile-theme";
    var fallback = ${JSON.stringify(DEFAULT_THEME)};
    var saved = null;
    try { saved = localStorage.getItem(key); } catch (e) {}
    var pref = (saved === "dark" || saved === "light" || saved === "device") ? saved : fallback;
    var systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var resolved = pref === "device" ? (systemDark ? "dark" : "light") : pref;
    var root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(resolved);
    root.dataset.theme = resolved;
    root.dataset.themePreference = pref;
    root.style.colorScheme = resolved;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", resolved === "dark" ? "#171717" : "#ffffff");
  } catch (e) {}
  try {
    var size = null;
    try { size = localStorage.getItem("versatile-text-size"); } catch (e) {}
    if (size === "small" || size === "large" || size === "xlarge") {
      document.documentElement.dataset.textSize = size;
    }
  } catch (e) {}
})();
`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    // Absolute links in share previews (Open Graph images) are built from the public address of the app.
    metadataBase: new URL(env().BETTER_AUTH_URL ?? "http://localhost:3000"),
    title: {
      default: t("siteTitle"),
      template: `${t("siteTitle")} (%s)`,
    },
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      dir={LOCALE_META[locale].dir}
      className={`${inter.variable} ${geistMono.variable} ${readexArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        style={{ fontFamily: FONT_STACK }}
        className={`font-sans bg-neutral-900 light:bg-white text-[1.5rem] leading-snug tracking-[-0.012em] text-neutral-100 light:text-neutral-900 antialiased`}
      >
        <NextIntlClientProvider>
          <ThemeProvider defaultTheme={DEFAULT_THEME}>{children}</ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
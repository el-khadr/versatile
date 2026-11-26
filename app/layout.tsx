import type { Metadata } from "next";
import { Geist_Mono, Inter, Readex_Pro } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import { LOCALE_META } from "@/i18n/config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  adjustFontFallback: false,
});

const readexArabic = Readex_Pro({
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
  preload: false,
});

export const instant = false;

const FONT_STACK =
  "var(--font-inter), var(--font-arabic), Arial, Helvetica, sans-serif";

const DEFAULT_THEME = "device" as const;

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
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
import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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

export const metadata: Metadata = {
  title: {
    default: "Versatile",
    template: "Versatile (%s)",
  },
  description: "Discover and share talent on Versatile.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className={`${inter.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${inter.className} bg-neutral-900 light:bg-white text-[1.5rem] leading-snug tracking-[-0.012em] text-neutral-100 light:text-neutral-900 antialiased`}
      >
        <ThemeProvider defaultTheme={DEFAULT_THEME}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
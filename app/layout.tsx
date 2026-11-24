import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html lang="en" dir="ltr" className={inter.variable}>
      <body
        className={`${inter.className} bg-neutral-950 text-[24px] leading-snug tracking-[-0.012em] text-neutral-100 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
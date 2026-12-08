import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { asset } from "@/lib/asset";

export const metadata: Metadata = {
  title: { default: "BidBro — Imagine it. Price it. Build it.", template: "%s · BidBro" },
  description: "See your room redesigned with AI, get a real materials price list, and find local Bay Area pros.",
  referrer: "strict-origin-when-cross-origin",
  icons: { icon: asset("/brand/app-icon.svg"), apple: asset("/brand/app-icon.svg") },
};

export const viewport: Viewport = { themeColor: "#344F68" };

const THEME_SCRIPT = `try{var t=localStorage.getItem("bidbro-theme");if(t&&/^(terracotta|forest|midnight|blueprint)$/.test(t))document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply a theme picked in the Design lab before paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
      </body>
    </html>
  );
}

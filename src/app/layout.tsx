import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { asset } from "@/lib/asset";

export const metadata: Metadata = {
  title: { default: "BidBro — Imagine it. Price it. Build it.", template: "%s · BidBro" },
  description: "Renovation design, location-aware estimates, contractor bids and construction operations in one place.",
  icons: { icon: asset("/brand/app-icon.svg"), apple: asset("/brand/app-icon.svg") },
};

export const viewport: Viewport = { themeColor: "#344F68" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
      </body>
    </html>
  );
}

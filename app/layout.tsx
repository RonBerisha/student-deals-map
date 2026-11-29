import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import { resolveSiteUrl } from "@/lib/env";
import { sq } from "@/lib/i18n/sq";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  // latin-ext covers Albanian ë and ç.
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(process.env),
  title: {
    default: sq.meta.title,
    template: `%s · ${sq.meta.siteName}`,
  },
  description: sq.meta.description,
  applicationName: sq.meta.siteName,
  openGraph: {
    type: "website",
    locale: "sq_AL",
    siteName: sq.meta.siteName,
    title: sq.meta.title,
    description: sq.meta.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

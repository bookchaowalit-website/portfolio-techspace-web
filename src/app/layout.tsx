import type { Metadata } from "next";
import { jetbrainsMono, plexSans, preloadFonts, spaceMono } from "./fonts";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import "./globals.css";

const DESCRIPTION = "A catalogue of the tools Bookchaowalit uses, each with a short MDX write-up, plus an MCP endpoint over the catalogue.";

export const metadata: Metadata = {
  title: "Tech Space | Tools I use, and why | Bookchaowalit",
  description: DESCRIPTION,
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", url: "/", title: "Tech Space | Tools I use, and why", description: DESCRIPTION, siteName: "Tech Space", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: "Tech Space | Tools I use, and why", description: DESCRIPTION, images: ["/og-image.svg"] },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Tech Space",
  url: SITE_URL,
  description: DESCRIPTION,
  author: { "@type": "Person", name: "Bookchaowalit", url: "https://bookchaowalit.com" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  preloadFonts(spaceMono, plexSans, jetbrainsMono);
  return (
    <html lang="en" className={`${spaceMono.variable} ${plexSans.variable} ${jetbrainsMono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}

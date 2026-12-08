import type { Metadata, Viewport } from "next";
import { Archivo, Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { SiteBar } from "@/components/SiteBar";
import { SiteFoot } from "@/components/SiteFoot";

// Archivo with its width axis: wide, heavy caps for ballot headings.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Public Sans: the civic workhorse, built for government forms.
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public", display: "swap" });
// Mono for serials, amounts and hashes only.
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-face", display: "swap" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://charity-swap.vercel.app";
const DESC =
  "Swap any token on any network SODAX routes, stocks included. 0.1% of every swap goes to a public charity wallet, and the people who swap vote on where it goes.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#15203f",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Swaps without Borders · every swap casts 0.1% for charity", template: "%s · Swaps without Borders" },
  description: DESC,
  openGraph: { title: "Swaps without Borders", description: DESC, siteName: "Swaps without Borders", type: "website", url: SITE },
  twitter: { card: "summary_large_image", title: "Swaps without Borders", description: DESC },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${publicSans.variable} ${mono.variable}`}>
      <body>
        <Providers>
          <SiteBar />
          <main style={{ flex: 1 }}>{children}</main>
          <SiteFoot />
        </Providers>
      </body>
    </html>
  );
}

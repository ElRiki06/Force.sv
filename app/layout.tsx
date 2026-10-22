import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";
import { SiteFooter } from "@/components/layout/site-footer";
import "@/components/layout/navigation.css";

const display = localFont({
  src: [
    {
      path: "../public/fonts/bodoni-moda-latin.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/bodoni-moda-italic-latin.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-bodoni",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const body = localFont({
  src: "../public/fonts/source-serif-4-latin.woff2",
  variable: "--font-source-serif",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: { default: "FORCÉ — Pasos del alma", template: "%s | FORCÉ" },
  description:
    "Calzado femenino que acompaña tu esencia. Descubre el universo de FORCÉ: alma en movimiento, belleza en cada paso.",
};

export const viewport: Viewport = {
  themeColor: "#fbf8f4",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${display.variable} ${body.variable} antialiased`}
    >
      <body suppressHydrationWarning>
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}

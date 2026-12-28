import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { Providers } from "@/components/providers";
import { PRODUCT } from "@/lib/config";
import { dirOf, isLocale, LOCALE_COOKIE } from "@/lib/i18n/core";
import { resolvePublicConfig } from "@/lib/mode";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(PRODUCT.siteUrl),
  title: {
    default: `${PRODUCT.name} — ${PRODUCT.tagline.en}`,
    template: `%s · ${PRODUCT.name}`,
  },
  description: PRODUCT.description.en,
  applicationName: PRODUCT.name,
  keywords: ["recycling", "Pakistan", "kabari", "scrap", "waste collection", "Nawabshah", "circular economy", "rewards"],
  openGraph: {
    type: "website",
    siteName: PRODUCT.name,
    title: `${PRODUCT.name} — ${PRODUCT.tagline.en}`,
    description: PRODUCT.description.en,
    locale: "en_PK",
    alternateLocale: ["ur_PK"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PRODUCT.name} — ${PRODUCT.tagline.en}`,
    description: PRODUCT.description.en,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4EFE6" },
    { media: "(prefers-color-scheme: dark)", color: "#15142B" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(stored) ? stored : "en";
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${fraunces.variable} ${jakarta.variable} ${nastaliq.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <Providers locale={locale} config={resolvePublicConfig()}>
          {children}
        </Providers>
      </body>
    </html>
  );
}

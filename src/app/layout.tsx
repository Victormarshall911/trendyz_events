import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import { en } from "@/i18n/en";
import { getLiveStoreDataSafe } from "@/lib/store-status";
import { buildRestaurantJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { MotionProvider } from "@/components/layout/MotionProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileCartBar } from "@/components/layout/MobileCartBar";
import { CartDrawer } from "@/components/layout/CartDrawer";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    default: `${en.brand.fullName} — West African Food in Palma de Mallorca`,
    template: `%s · ${en.brand.fullName}`,
  },
  description:
    "Order Nigerian & West African food directly from TRENDYZ EVENTS N KITCHEN in Palma de Mallorca. Smoky Jollof, Egusi, Pepper Soup & Plantain for pickup or delivery.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: `${en.brand.fullName} — Order Direct in Palma`,
    description:
      "Smoky Jollof, soups that hug back, and crisp fried plantain in Palma de Mallorca. Open daily 11:00 to midnight.",
    type: "website",
    locale: "en_US",
  },
  other: {
    "color-scheme": "light only",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF6E9",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { status, settings, zones } = await getLiveStoreDataSafe();
  const primaryZone = zones[0];
  const jsonLd = buildRestaurantJsonLd(siteUrl);

  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body className="flex min-h-dvh flex-col bg-canvas text-ink font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MotionProvider>
          <SiteHeader status={status} />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <MobileCartBar />
          <CartDrawer
            status={status}
            deliveryEnabled={settings.deliveryEnabled}
            defaultFeeCents={primaryZone?.feeCents ?? 250}
            defaultMinOrderCents={primaryZone?.minOrderCents ?? 1500}
          />
        </MotionProvider>
      </body>
    </html>
  );
}


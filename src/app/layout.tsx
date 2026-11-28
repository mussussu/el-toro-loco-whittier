import type { Metadata } from "next";
import { business } from "@/data/business";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MobileActionBar } from "@/components/mobile-action-bar";
import { pageMetadata } from "@/lib/metadata";
import { restaurantSchema, serializeJsonLd } from "@/lib/structured-data";
import "./globals.css";

// Change only after the privacy review and GA4 stream configuration are approved.
const analyticsPrivacyApproved = false;

const homeTitle = `${business.name} | ${business.address.city}, ${business.address.state}`;

export const metadata: Metadata = {
  ...pageMetadata(homeTitle, business.description, "/"),
  metadataBase: new URL(business.domain),
  title: { default: homeTitle, template: `%s | ${business.name}` },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const isProduction = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const analyticsId = isProduction && analyticsPrivacyApproved && gaId && /^G-[A-Z0-9]+$/.test(gaId) ? gaId : undefined;

  return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a><Header /><main id="main-content">{children}</main><Footer showAnalyticsPreferences={isProduction} analyticsId={analyticsId} /><MobileActionBar /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(restaurantSchema) }} /></body></html>;
}

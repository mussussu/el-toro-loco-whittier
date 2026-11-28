import type { Metadata } from "next";
import { business } from "@/data/business";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { MobileActionBar } from "@/components/mobile-action-bar";
import { pageMetadata } from "@/lib/metadata";
import { restaurantSchema, serializeJsonLd } from "@/lib/structured-data";
import "./globals.css";

const homeTitle = `${business.name} | ${business.address.city}, ${business.address.state}`;

export const metadata: Metadata = {
  ...pageMetadata(homeTitle, business.description, "/"),
  metadataBase: new URL(business.domain),
  title: { default: homeTitle, template: `%s | ${business.name}` },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a><Header /><main id="main-content">{children}</main><Footer /><MobileActionBar /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(restaurantSchema) }} /></body></html>;
}

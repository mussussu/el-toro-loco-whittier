import type { Metadata } from "next";
import { business, siteUrl } from "@/data/business";

export const socialImage = {
  url: "/images/storefront.png",
  width: 1448,
  height: 1086,
  alt: `${business.name} storefront in ${business.address.city}`,
};

export function pageMetadata(title: string, description: string, path: string): Metadata {
  const canonical = siteUrl(path);
  const socialTitle = path === "/" ? title : `${title} | ${business.name}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      siteName: business.name,
      type: "website",
      locale: "en_US",
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [{ url: socialImage.url, alt: socialImage.alt }],
    },
  };
}

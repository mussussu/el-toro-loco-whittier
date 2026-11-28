import type { MetadataRoute } from "next";
import { navItems, siteUrl } from "@/data/business";

export default function sitemap(): MetadataRoute.Sitemap {
  return navItems.map(({ href }) => ({ url: siteUrl(href) }));
}

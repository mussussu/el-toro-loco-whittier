import type { MetadataRoute } from "next";
import { business, siteUrl } from "@/data/business";

export default function robots(): MetadataRoute.Robots {
  // The wildcard permits search crawlers, user-triggered retrieval, and training crawlers.
  // Any training-specific opt-out should be an explicit policy decision.
  return { rules: { userAgent: "*", allow: "/" }, sitemap: siteUrl("/sitemap.xml"), host: business.domain };
}

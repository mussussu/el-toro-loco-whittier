import { business, siteUrl } from "@/data/business";
import { menuCategories, menuCurrency, menuItems, menuSectionId, partyCategory, type MenuItem } from "@/data/menu";
import { socialImage } from "@/lib/metadata";

const schemaContext = "https://schema.org";
const menuUrl = siteUrl("/menu");
const menuId = `${menuUrl}#menu`;
const socialUrls = Object.values(business.social).filter(Boolean);

export const restaurantSchema = {
  "@context": schemaContext,
  "@type": "Restaurant",
  "@id": siteUrl("/#restaurant"),
  name: business.name,
  description: business.description,
  url: siteUrl("/"),
  image: siteUrl(socialImage.url),
  email: business.email,
  telephone: business.phones[0].href.slice("tel:".length),
  contactPoint: business.phones.slice(1).map((phone) => ({
    "@type": "ContactPoint",
    name: phone.label,
    telephone: phone.href.slice("tel:".length),
  })),
  servesCuisine: business.cuisine,
  hasMenu: { "@type": "Menu", "@id": menuId, url: menuUrl },
  openingHoursSpecification: business.hours.map(({ days, opens, closes }) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: days.map((day) => `${schemaContext}/${day}`),
    opens,
    closes,
  })),
  address: {
    "@type": "PostalAddress",
    streetAddress: business.address.street,
    addressLocality: business.address.city,
    addressRegion: business.address.state,
    postalCode: business.address.zip,
    addressCountry: business.address.country,
  },
  sameAs: socialUrls.length ? socialUrls : undefined,
};

function menuItemSchema(item: MenuItem) {
  const options = item.formats.length ? item.formats : [{ name: item.name, price: item.price }];
  const offers = options
    .filter(({ price }) => price !== null)
    .map(({ name, price }) => ({
      "@type": "Offer",
      name,
      price,
      priceCurrency: menuCurrency,
    }));

  return {
    "@type": "MenuItem",
    name: item.name,
    alternateName: item.englishName,
    description: item.description,
    offers: offers.length ? offers : undefined,
  };
}

export const menuSchema = {
  "@context": schemaContext,
  "@type": "Menu",
  "@id": menuId,
  name: `${business.name} Menu`,
  url: menuUrl,
  hasMenuSection: [...menuCategories, partyCategory].map((category) => ({
    "@type": "MenuSection",
    name: category,
    url: `${menuUrl}#${encodeURIComponent(menuSectionId(category))}`,
    hasMenuItem: menuItems.filter((item) => item.category === category).map(menuItemSchema),
  })),
};

export function serializeJsonLd(schema: object) {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

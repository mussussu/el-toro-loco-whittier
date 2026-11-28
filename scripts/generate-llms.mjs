import { readFile, writeFile } from "node:fs/promises";
import { business, navItems, siteUrl } from "../src/data/business.ts";
import {
  cateringOptions,
  formatPrice,
  menuCategories,
  menuCurrency,
  menuExtrasNote,
  menuItems,
  menuPricingNote,
  partyOrderNote,
  partyPlanningNote,
} from "../src/data/menu.ts";

const opening = `# ${business.name}

> ${business.description}`;

const routeNotes = {
  "/": "Restaurant overview and featured dishes.",
  "/menu": "Menu categories, dishes, serving formats, and posted prices.",
  "/catering": "Advance party orders, trays, family packages, and taquizas.",
  "/contact": "Address, directions, business hours, and contact details.",
  "/about": "Restaurant background and food specialties.",
  "/gallery": "Photos of the restaurant, food, and signage.",
};

const link = (label, url) => `[${label}](${siteUrl(url)})`;
const pageLink = ({ href, label }) => `- ${link(label, href)}: ${routeNotes[href]}`;
const instagram = `- ${link("Instagram", business.social.instagram)}`;
const optionalPages = new Set(["/about", "/gallery"]);

const index = `${opening}

## Restaurant Information

- ${link("Full restaurant reference", "/llms-full.txt")}: Menu items and prices, party orders, business hours, and contact details in plain text.
${navItems.filter(({ href }) => !optionalPages.has(href)).map(pageLink).join("\n")}

## Optional

${navItems.filter(({ href }) => optionalPages.has(href)).map(pageLink).join("\n")}
${instagram}
`;

const postedPrice = (price) => price === null ? "Ask for price" : formatPrice(price);
const menu = menuCategories.map((category) => {
  const items = menuItems.filter((item) => item.category === category).map((item) => {
    const name = item.englishName ? `${item.name} (${item.englishName})` : item.name;
    const prices = item.formats.length
      ? item.formats.map(({ name, price }) => `${name} — ${postedPrice(price)}`).join("; ")
      : postedPrice(item.price);
    const description = item.description ? ` ${item.description}` : "";
    return `- ${name}: ${prices}.${description}`;
  });

  return `### ${category}\n\n${items.join("\n")}`;
}).join("\n\n");

const full = `${opening}

## Location and Contact

- Address: ${business.address.singleLine}, ${business.address.country}
- Cuisine: ${business.cuisine}
${business.phones.map(({ label, display }) => `- ${label} phone: ${display}`).join("\n")}
- Email: ${business.email}
- ${link("Official website", "/")}
- ${link("Location and contact", "/contact")}
- ${link("Driving directions", business.directionsUrl)}
${instagram}

## Business Hours

Hours are local to Whittier, California.

${business.hours.map(({ label, display }) => `- ${label}: ${display}`).join("\n")}

## Restaurant Menu

See the ${link("restaurant menu", "/menu")}. Posted prices are in ${menuCurrency}. ${menuPricingNote} ${menuExtrasNote}

${menu}

## Para Fiestas (Catering and Party Orders)

See ${link("Comida Para Tus Fiestas", "/catering")}. ${partyOrderNote} ${partyPlanningNote}

${cateringOptions.map(({ name, note }) => `- ${name} — ${note}`).join("\n")}

Call ${business.phones[0].display} for party orders.
`;

const files = { "llms.txt": index, "llms-full.txt": full };
const check = process.argv.includes("--check");

await Promise.all(Object.entries(files).map(async ([name, content]) => {
  const file = new URL(`../public/${name}`, import.meta.url);
  if (check) {
    if (await readFile(file, "utf8") !== content) {
      throw new Error(`public/${name} is stale. Run npm run generate:llms.`);
    }
    return;
  }

  await writeFile(file, content);
}));

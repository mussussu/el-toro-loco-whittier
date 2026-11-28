const address = {
  street: "14223 Leffingwell Rd",
  city: "Whittier",
  state: "CA",
  zip: "90604",
  country: "US",
} as const;

const singleLine = `${address.street}, ${address.city}, ${address.state} ${address.zip}`;
const mapDestination = encodeURIComponent(singleLine);

function displayTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

const hours = [
  {
    label: "Monday–Saturday",
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "07:00",
    closes: "19:00",
  },
  {
    label: "Sunday",
    days: ["Sunday"],
    opens: "07:00",
    closes: "18:00",
  },
].map((entry) => ({
  ...entry,
  display: `${displayTime(entry.opens)} – ${displayTime(entry.closes)}`,
}));

export const business = {
  name: "El Toro Loco Family Restaurant",
  tagline: "Authentic Mexican Food in Whittier",
  description:
    "El Toro Loco Family Restaurant is a Mexican restaurant in Whittier serving traditional Mexican favorites including carnitas, menudo, barbacoa, birria de chivo, carne asada, chicharrón, tamales, and handmade tortillas. The restaurant also offers food for parties and special gatherings.",
  domain: "https://eltorolocowhittier.com",
  email: "eltoroloco.restaurant1@gmail.com",
  address: { ...address, singleLine },
  phones: [
    { label: "Primary", display: "(562) 941-0588", href: "tel:+15629410588" },
    { label: "Mobile", display: "(562) 416-8390", href: "tel:+15624168390" },
  ],
  hoursStatus: "Confirmed",
  hours,
  hoursPublic: hours.map(({ label, display }) => `${label}: ${display}`).join("; "),
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${mapDestination}`,
  mapEmbedUrl: `https://www.google.com/maps?q=${mapDestination}&output=embed`,
  cuisine: "Mexican",
  social: {
    instagram: "https://www.instagram.com/eltoroloco.whittier/",
    facebook: null,
    tiktok: null,
  },
} as const;

export const navItems = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/catering", label: "Para Fiestas" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function siteUrl(path: string) {
  return path === "/" ? business.domain : new URL(path, business.domain).href;
}

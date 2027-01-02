/**
 * JSON-LD (schema.org) builders. Everything here comes from the real business data in
 * `@/data/*` — never add ratings, reviews or prices that are not shown on the page.
 */
import { pick, type Hotel } from "@/data/hotels";
import { PLACEHOLDERS } from "@/data/placeholders";
import type { KhajurProduct } from "@/lib/khajur";
import type { Branch, Species } from "@/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://anfishworld.com").replace(/\/$/, "");
const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;
const FOUNDER_ID = `${SITE_URL}/#founder`;
const tel = PLACEHOLDERS.CONTACT_PHONE.replace(/\s/g, "");
const LOGO = `${SITE_URL}/brand/an-fish-logo-badge.webp`;

type Json = Record<string, unknown>;
const inLang = (locale: string) => (locale === "en" ? "en-IN" : locale === "hi" ? "hi-IN" : "mr-IN");

/** The brand itself — one entity that every page points to. */
export function organizationSchema(): Json {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "AN Fish World",
    alternateName: ["ए एन फिश वर्ल्ड", "AN Fish", "एएन फिश वर्ल्ड"],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: LOGO },
    slogan: "मासे खावा आणि खुश राहा!",
    description:
      "AN Fish World is a fresh fish and seafood retail brand from Karad, Maharashtra, with stores across Satara, Sangli, Kolhapur, Pune and Solapur districts. Sea fish is sourced from Ratnagiri and Malvan harbours and kept at 0–2°C.",
    foundingDate: PLACEHOLDERS.FOUNDING_YEAR,
    foundingLocation: { "@type": "Place", name: "Karad, Maharashtra, India" },
    founder: { "@id": FOUNDER_ID },
    telephone: tel,
    email: PLACEHOLDERS.STORE_EMAIL,
    areaServed: ["Karad", "Satara", "Sangli", "Islampur", "Kolhapur", "Pune", "Solapur", "Maharashtra"],
    sameAs: [PLACEHOLDERS.INSTAGRAM_URL, PLACEHOLDERS.YOUTUBE_URL],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: tel,
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["Marathi", "Hindi", "English"],
    },
  };
}

export function founderSchema(): Json {
  return {
    "@type": "Person",
    "@id": FOUNDER_ID,
    name: PLACEHOLDERS.FOUNDER_NAME,
    jobTitle: "Founder & Owner, AN Fish World",
    worksFor: { "@id": ORG_ID },
    image: `${SITE_URL}/media/founder-owner.jpg`,
    homeLocation: { "@type": "Place", name: "Karad, Maharashtra, India" },
  };
}

export function websiteSchema(): Json {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE_URL,
    name: "AN Fish World",
    alternateName: "ए एन फिश वर्ल्ड",
    publisher: { "@id": ORG_ID },
    inLanguage: ["mr-IN", "en-IN", "hi-IN"],
  };
}

/** "6:00 AM - 2:00 PM | 4:30 PM - 9:00 PM" → opening hours for every day of the week. */
export function openingHours(text: string): Json[] {
  const to24 = (h: string, m: string, ap: string) => {
    let n = Number(h) % 12;
    if (ap.toUpperCase() === "PM") n += 12;
    return `${String(n).padStart(2, "0")}:${m}`;
  };
  const out: Json[] = [];
  const re = /(\d{1,2}):(\d{2})\s*(AM|PM)\s*[-–]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/gi;
  for (const m of text.matchAll(re)) {
    out.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: to24(m[1], m[2], m[3]),
      closes: to24(m[4], m[5], m[6]),
    });
  }
  return out;
}

/** Town of each store (addressLocality). Keyed by Branch.slug. */
const LOCALITY: Record<string, string> = {
  "karad-hq": "Karad", "karad-kolhapur-naka": "Karad", undale: "Undale", "patan-mhavashi": "Patan",
  "satara-bombay-rest": "Satara", "satara-guruwar-peth": "Satara", vaduj: "Vaduj", wai: "Wai", shirwal: "Shirwal",
  koregaon: "Koregaon", dahiwadi: "Dahiwadi", "ishwarpur-islampur": "Islampur", "sangli-vishrambag": "Sangli",
  miraj: "Miraj", vita: "Vita", palus: "Palus", tasgaon: "Tasgaon", "kolhapur-kawala-naka": "Kolhapur",
  ichalkaranji: "Ichalkaranji", "pune-moshi": "Pune", "pune-kharadi": "Pune", "pune-hadapsar": "Pune",
  "solapur-employment-chowk": "Solapur",
};
const town = (b: Branch) => ({ pin: /(\d{6})/.exec(b.addressEn)?.[1], loc: LOCALITY[b.slug] });

/** One real shop (LocalBusiness → Store). Sourcing harbours ("port") are not shops and are skipped. */
export function storeSchema(b: Branch, locale: string): Json | null {
  if (b.type === "port") return null;
  const { pin, loc } = town(b);
  const mr = locale !== "en";
  return {
    "@type": "Store",
    "@id": `${SITE_URL}/en/branches/${b.slug}#store`,
    additionalType: "https://en.wikipedia.org/wiki/Fishmonger",
    name: b.nameEn,
    alternateName: b.nameMr,
    description: (mr ? b.taglineMr : b.taglineEn) ?? undefined,
    url: `${SITE_URL}/${locale}/branches/${b.slug}`,
    image: b.image ? `${SITE_URL}${b.image}` : LOGO,
    telephone: b.phone.replace(/\s/g, ""),
    parentOrganization: { "@id": ORG_ID },
    address: {
      "@type": "PostalAddress",
      streetAddress: b.addressEn || undefined,
      addressLocality: loc || undefined,
      addressRegion: "Maharashtra",
      ...(pin ? { postalCode: pin } : {}),
      addressCountry: "IN",
    },
    openingHoursSpecification: openingHours(b.hoursEn).length ? openingHours(b.hoursEn) : undefined,
    hasMap: b.googleMapsUrl,
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, UPI",
    knowsAbout: ["Fresh sea fish", "River fish", "Prawns", "Crabs", "Fish cleaning and cutting"],
  };
}

export function breadcrumbSchema(locale: string, items: { name: string; path: string }[]): Json {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}/${locale}${it.path}`,
    })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]): Json {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function webPageSchema(locale: string, path: string, name: string, description: string, type = "WebPage"): Json {
  return {
    "@type": type,
    "@id": `${SITE_URL}/${locale}${path}#webpage`,
    url: `${SITE_URL}/${locale}${path}`,
    name,
    description,
    inLanguage: inLang(locale),
    isPartOf: { "@id": SITE_ID },
    about: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
  };
}

/** Dates (khajur) on sale, with the same price and stock the page shows. */
export function khajurListSchema(products: KhajurProduct[], isOpen: boolean, locale: string): Json | null {
  if (!products.length) return null;
  const url = `${SITE_URL}/${locale}/khajur`;
  return {
    "@type": "ItemList",
    "@id": `${url}#dates`,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        "@id": `${SITE_URL}/en/khajur#${p.slug}`,
        name: `${locale === "en" ? p.nameEn : p.nameMr} (${p.unit})`,
        alternateName: locale === "en" ? p.nameMr : p.nameEn,
        ...(p.description ? { description: p.description } : {}),
        ...(p.image ? { image: new URL(p.image, SITE_URL).href } : {}),
        category: locale === "en" ? "Dates (Khajur)" : "खजूर",
        sku: p.slug,
        offers: {
          "@type": "Offer",
          url,
          price: p.price,
          priceCurrency: "INR",
          availability: `https://schema.org/${isOpen && (p.stock === null || p.stock > 0) ? "InStock" : "OutOfStock"}`,
          seller: { "@id": ORG_ID },
        },
      },
    })),
  };
}

/** A partner hotel (restaurant). Opening hours only when the client has given them. */
export function hotelSchema(h: Hotel, locale: string): Json {
  return {
    "@type": "Restaurant",
    "@id": `${SITE_URL}/en/hotels/${h.slug}#restaurant`,
    name: h.name.en,
    alternateName: h.name.mr,
    description: pick(h.intro, locale),
    url: `${SITE_URL}/${locale}/hotels/${h.slug}`,
    ...(h.menu.length ? { image: `${SITE_URL}${h.image}`, hasMenu: `${SITE_URL}/${locale}/hotels/${h.slug}#menu-card` } : {}),
    telephone: h.phones.map((p) => `+91${p.number.replace(/\D/g, "")}`),
    servesCuisine: "Seafood",
    address: {
      "@type": "PostalAddress",
      streetAddress: h.address.en,
      addressLocality: h.place.en,
      addressRegion: "Maharashtra",
      postalCode: h.pin,
      addressCountry: "IN",
    },
    hasMap: h.mapUrl,
    ...(h.hours ? { openingHoursSpecification: { "@type": "OpeningHoursSpecification", opens: `${h.hours.open}:00`, closes: `${h.hours.close}:00` } } : {}),
  };
}

/** A fish variety. No price/offer: prices change daily and are shown live elsewhere. */
export function speciesSchema(sp: Species, locale: string): Json {
  return {
    "@type": "Product",
    name: `${sp.nameEn} — ${sp.nameMr}`,
    alternateName: [sp.nameMr, sp.marathiName, sp.scientificName].filter(Boolean),
    description: sp.tasteNote,
    image: `${SITE_URL}${sp.image}`,
    category: sp.category === "river" ? "Fresh river fish" : sp.category === "shellfish" ? "Fresh shellfish" : "Fresh sea fish",
    brand: { "@id": ORG_ID },
    url: `${SITE_URL}/${locale}/catch/${sp.slug}`,
  };
}

/** Wraps several entities into one JSON-LD graph. */
export const graph = (...nodes: (Json | null | undefined)[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes.filter(Boolean),
});

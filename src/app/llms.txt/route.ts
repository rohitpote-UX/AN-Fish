import { AEO_PAGES } from "@/data/aeo";
import { getPublicBranches } from "@/lib/publicBranches";
import { SPECIES_LIST } from "@/data/species";
import { PLACEHOLDERS } from "@/data/placeholders";
import { HOTELS } from "@/data/hotels";
import { SITE_URL } from "@/lib/schema";

export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * /llms.txt — a plain-text summary of the brand for AI assistants (llmstxt.org proposal).
 * Not a ranking factor; it just gives AI tools one clean, factual source.
 */
export async function GET() {
  const shops = (await getPublicBranches()).filter((b) => b.type !== "port");
  const lines = [
    "# AN Fish World (ए एन फिश वर्ल्ड)",
    "",
    "> Fresh fish and seafood retail brand from Karad, Maharashtra, India. Founded in " + PLACEHOLDERS.FOUNDING_YEAR + " by " + PLACEHOLDERS.FOUNDER_NAME + ". " +
      "Sea fish is sourced directly from Ratnagiri and Malvan harbour auctions, kept at 0–2°C in liquid ice slurry, and sold 100% formalin-free. " +
      `${shops.length} stores across Satara, Sangli, Kolhapur, Pune and Solapur districts; home delivery in Karad. Tagline: "मासे खावा आणि खुश राहा!"`,
    "",
    "## Key facts",
    `- Website: ${SITE_URL}`,
    `- Founder & owner: ${PLACEHOLDERS.FOUNDER_NAME}`,
    `- Headquarters: ${PLACEHOLDERS.STORE_ADDRESS_KARAD_EN}`,
    `- Phone / WhatsApp: ${PLACEHOLDERS.CONTACT_PHONE}`,
    `- Email: ${PLACEHOLDERS.STORE_EMAIL}`,
    `- Instagram: ${PLACEHOLDERS.INSTAGRAM_URL}`,
    `- YouTube: ${PLACEHOLDERS.YOUTUBE_URL}`,
    "- Languages: Marathi (default), English, Hindi",
    "- Today's fish prices change daily: " + `${SITE_URL}/en/catch`,
    "",
    "## Answers",
    ...AEO_PAGES.map((p) => `- [${p.title.en}](${SITE_URL}/en/${p.slug}): ${p.answer.en}`),
    "",
    "## Stores",
    ...shops.map((b) => `- [${b.nameEn}](${SITE_URL}/en/branches/${b.slug}): ${b.addressEn}. Hours: ${b.hoursEn}.`),
    "",
    "## Hotels powered by AN Fish",
    ...HOTELS.map((h) => `- [${h.name.en}, ${h.place.en}](${SITE_URL}/en/hotels/${h.slug}): ${h.address.en}. Phone: ${h.phones.map((p) => p.number).join(", ")}.`),
    "",
    "## Fish varieties",
    ...SPECIES_LIST.map((s) => `- [${s.nameEn} (${s.nameMr})](${SITE_URL}/en/catch/${s.slug})`),
    "",
    "## Optional",
    `- [Our story](${SITE_URL}/en/our-story)`,
    `- [The fresh chain](${SITE_URL}/en/our-freshness/the-fresh-chain)`,
    `- [Buy dates (khajur) online, with today's prices and home delivery](${SITE_URL}/en/khajur)`,
    `- [For hotels & businesses](${SITE_URL}/en/wholesale)`,
    `- [Contact](${SITE_URL}/en/contact)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

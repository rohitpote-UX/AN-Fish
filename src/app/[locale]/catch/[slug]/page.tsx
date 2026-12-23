import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { SPECIES_LIST } from "@/data/species";
import { generatePageMetadata } from "@/lib/seo";
import { SpeciesDetailView } from "./SpeciesDetailView";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, graph, speciesSchema } from "@/lib/schema";
import { getSitePricing } from "@/lib/sitePricing";

// Live price / availability from today's admin stock — refresh every minute.
export const revalidate = 60;

export function generateStaticParams() {
  const params: Array<{ locale: string; slug: string }> = [];
  for (const locale of routing.locales) {
    for (const sp of SPECIES_LIST) {
      params.push({ locale, slug: sp.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const sp = SPECIES_LIST.find((item) => item.slug === slug);
  if (!sp) return { metadataBase: new URL("https://anfishworld.com") };

  return generatePageMetadata({
    locale,
    path: `/catch/${slug}`,
    titleMr: `ताजी ${sp.nameMr} — कराड, सातारा, सांगली`,
    titleEn: `Fresh ${sp.nameEn} in Karad — AN Fish World`,
    descriptionMr: `ताजी ${sp.nameMr} ए एन फिश वर्ल्डमध्ये — रत्नागिरी व मालवण बंदरातून थेट, ०–२°C थंड, फॉर्मेलिनमुक्त. आजचा भाव पहा व जवळच्या दालनात या.`,
    descriptionEn: `Buy fresh ${sp.nameEn} (${sp.nameMr}${sp.scientificName ? `, ${sp.scientificName}` : ""}) at AN Fish World, Karad. Harbour-sourced, kept at 0–2°C, formalin-free. See today's price and visit your nearest store.`,
  });
}

export default async function SpeciesPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  const sp = SPECIES_LIST.find((item) => item.slug === slug);
  if (!sp) notFound();

  const tFish = await getTranslations("fish");
  const pricing = await getSitePricing();

  return (
    <div
      data-section="species-detail-page"
      className="relative min-h-screen bg-[#071A24] text-white pt-28 sm:pt-36 pb-24 overflow-hidden selection:bg-[#0A9AD9] selection:text-white"
    >
      <JsonLd data={graph(
        speciesSchema(sp, locale),
        breadcrumbSchema(locale, [
          { name: locale === "en" ? "Home" : "मुख्यपृष्ठ", path: "" },
          { name: locale === "en" ? "Today's Catch" : "आजची ताजी आवक", path: "/catch" },
          { name: locale === "en" ? sp.nameEn : sp.nameMr, path: `/catch/${sp.slug}` },
        ]),
      )} />
      {/* Ocean Caustics Backdrops */}
      <div
        className="absolute top-0 right-0 w-full h-[650px] bg-[radial-gradient(circle_at_85%_20%,rgba(11,157,216,0.14)_0%,transparent_60%)] pointer-events-none select-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-0 w-full h-[500px] bg-[radial-gradient(circle_at_15%_90%,rgba(110,198,240,0.08)_0%,transparent_50%)] pointer-events-none select-none"
        aria-hidden="true"
      />

      <div className="relative z-10">
        <SpeciesDetailView
          species={sp}
          locale={locale}
          tasteNotes={sp.tasteNotesKey ? tFish(sp.tasteNotesKey) : sp.tasteNote}
          culinaryNotes={sp.culinaryUseKey ? tFish(sp.culinaryUseKey) : (locale === "en" ? "Ideal for fry / curry" : locale === "hi" ? "फ्राई / करी के लिए बढ़िया" : "फ्राय / कालवणासाठी उत्तम")}
          name={locale === "mr" ? sp.nameMr : locale === "en" ? sp.nameEn : sp.nameKey ? tFish(sp.nameKey) : sp.nameMr}
          pricing={pricing}
          badgeText={sp.badgeKey ? tFish(sp.badgeKey) : undefined}
        />
      </div>
    </div>
  );
}

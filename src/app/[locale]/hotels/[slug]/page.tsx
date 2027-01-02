import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { generatePageMetadata } from "@/lib/seo";
import { breadcrumbSchema, graph, hotelSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { ShahiDarbarPage } from "@/components/sections/hotels/ShahiDarbarPage";
import { SurmaiPage } from "@/components/sections/hotels/SurmaiPage";
import { HotelVisit } from "@/components/sections/hotels/HotelVisit";
import { HotelBar } from "@/components/sections/hotels/HotelBar";
import { HOTELS, getHotel, pick } from "@/data/hotels";

type Params = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => HOTELS.map((h) => ({ locale, slug: h.slug })));
}

export async function generateMetadata({ params }: Params) {
  const { locale, slug } = await params;
  const h = getHotel(slug);
  if (!h) return {};
  return generatePageMetadata({
    locale,
    path: `/hotels/${slug}`,
    titleMr: `${h.name.mr}, ${h.place.mr}`,
    titleEn: `${h.name.en}, ${h.place.en} — Powered by AN Fish`,
    descriptionMr: `${h.intro.mr} पत्ता: ${h.address.mr}. फोन: ${h.phones[0].number}.`,
    descriptionEn: `${h.intro.en} Address: ${h.address.en}. Phone: ${h.phones[0].number}.`,
  });
}

export default async function HotelPage({ params }: Params) {
  const { locale, slug } = await params;
  const h = getHotel(slug);
  if (!h || !(routing.locales as readonly string[]).includes(locale)) notFound();
  setRequestLocale(locale);

  return (
    <div data-section={`hotel-${slug}`}>
      <JsonLd
        data={graph(
          hotelSchema(h, locale),
          breadcrumbSchema(locale, [
            { name: pick({ mr: "मुख्यपृष्ठ", en: "Home", hi: "होम" }, locale), path: "" },
            { name: pick({ mr: "हॉटेल्स", en: "Hotels", hi: "होटल्स" }, locale), path: "/hotels" },
            { name: pick(h.name, locale), path: `/hotels/${slug}` },
          ]),
        )}
      />
      {h.slug === "shahi-darbar" ? <ShahiDarbarPage hotel={h} locale={locale} /> : <SurmaiPage hotel={h} locale={locale} />}
      <HotelVisit hotel={h} locale={locale} />
      <HotelBar hotel={h} locale={locale} />
    </div>
  );
}

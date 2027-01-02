import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { generatePageMetadata } from "@/lib/seo";
import { breadcrumbSchema, graph } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { HotelPanels } from "@/components/sections/hotels/HotelPanels";
import { pick } from "@/data/hotels";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return generatePageMetadata({
    locale,
    path: "/hotels",
    titleMr: "हॉटेल्स — हॉटेल शाही दरबार, टेंभुर्णी व हॉटेल सुरमई, विटा",
    titleEn: "Hotels Powered by AN Fish — Shahi Darbar, Tembhurni & Surmai, Vita",
    descriptionMr: "ए एन फिशच्या साथीने चालणारी दोन हॉटेल्स: टेंभुर्णीचे हॉटेल शाही दरबार आणि विट्याचे हॉटेल सुरमई. मेनू, पत्ता, फोन व नकाशा.",
    descriptionEn: "Two hotels powered by AN Fish: Hotel Shahi Darbar in Tembhurni and Hotel Surmai in Vita. Menu, address, phone and map.",
  });
}

export default async function HotelsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(routing.locales as readonly string[]).includes(locale)) notFound();
  setRequestLocale(locale);
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);

  return (
    <div data-section="hotels-page" className="bg-[#E9F7FF] pb-16 pt-32 text-[#071A24] sm:pb-24 sm:pt-36">
      <JsonLd data={graph(breadcrumbSchema(locale, [{ name: t("मुख्यपृष्ठ", "Home", "होम"), path: "" }, { name: t("हॉटेल्स", "Hotels", "होटल्स"), path: "/hotels" }]))} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="max-w-4xl font-latin-display text-[2.5rem] font-black !leading-[1.05] tracking-tight sm:text-6xl">
          Hotels Powered by <span className="text-[#087DB1]">AN Fish</span>
        </h1>
        <p className="mb-9 mt-4 max-w-2xl text-lg leading-relaxed text-[#071A24]/75 sm:text-xl">
          {t("टेंभुर्णीला शाही थाट, विट्याला निवांत संध्याकाळ. तुमच्या वाटेवरचं हॉटेल निवडा.", "A royal spread in Tembhurni, a slow evening in Vita. Pick the one on your way.", "टेंभुर्णी में शाही ठाठ, विटा में सुकून भरी शाम। अपने रास्ते का होटल चुनिए।")}
        </p>
        <HotelPanels locale={locale} priority />
      </div>
    </div>
  );
}

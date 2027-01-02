import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { Hero, type KhajurTeaser } from "@/components/sections/home/Hero";
import { getKhajurSettings, loadKhajurProducts } from "@/lib/khajur";
import { getSitePricing } from "@/lib/sitePricing";
import { SignatureSection } from "@/components/sections/home/SignatureSection";
import { MoreFishSection } from "@/components/sections/MoreFishSection";
import { MasalaShowcase } from "@/components/sections/MasalaShowcase";
import { HotelsHomeSection } from "@/components/sections/hotels/HotelPanels";
import { ServicesSection } from "@/components/sections/home/ServicesSection";
import { MaharashtraMapSection } from "@/components/sections/home/MaharashtraMapSection";
import { GallerySection } from "@/components/sections/home/GallerySection";
import { ReviewsSection } from "@/components/sections/home/ReviewsSection";
import { FaqSection } from "@/components/sections/home/FaqSection";
import { ContactSection } from "@/components/sections/home/ContactSection";

// Re-generate every minute so today's prices from the admin stock sheet stay current.
export const revalidate = 60;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!(routing.locales as readonly string[]).includes(locale)) {
    notFound();
  }

  setRequestLocale(locale);

  // Small khajur (dates) button in the hero — hidden when the khajur shop is closed or empty.
  const khajurPromise = (async (): Promise<KhajurTeaser | null> => {
    try {
      const [products, settings] = await Promise.all([loadKhajurProducts(true), getKhajurSettings()]);
      const cheapest = products.filter((p) => p.price > 0 && p.stock !== 0).sort((a, b) => a.price - b.price)[0];
      if (settings.isOpen && cheapest) {
        return { price: cheapest.price, unit: cheapest.unit, image: cheapest.image ?? products.find((p) => p.image)?.image ?? null };
      }
    } catch { /* database unreachable: no teaser */ }
    return null;
  })();

  // Today's fish prices straight from the admin stock sheet (never static data).
  const [khajur, pricing] = await Promise.all([khajurPromise, getSitePricing()]);

  return (
    <>
      {/* 01. HERO (#home) — headline, nearest store + today's catch buttons, fish photo with live price */}
      <Hero khajur={khajur} pricing={pricing} />

      {/* 02. TODAY'S CATCH (#todays-catch) — live prices & availability, link to /catch */}
      <SignatureSection pricing={pricing} />

      {/* 02b. MORE FISH — the brand's own photos of fish outside the price list */}
      <MoreFishSection variant="home" />

      {/* 03. WHY US (#services) — one compact set of value pillars + founder card */}
      <ServicesSection />

      {/* 04. STORES (#franchise-map) — nearest store, 3 main stores, map (toggle on phones), franchise strip */}
      <MaharashtraMapSection />

      {/* 04b. AN SPICES (#masale) — masala packs teaser, link to full range on /catch */}
      <MasalaShowcase variant="teaser" />

      {/* 04c. HOTELS (#hotels) — the two hotels powered by AN Fish */}
      <HotelsHomeSection locale={locale} />

      {/* 05. VIDEOS (#gallery) — 2 videos + link to all videos */}
      <GallerySection />

      {/* 06. REVIEWS (#reviews) */}
      <ReviewsSection />

      {/* 07. FAQ (#faq) */}
      <FaqSection />

      {/* 08. VISIT / CALL (#contact) */}
      <ContactSection />
    </>
  );
}

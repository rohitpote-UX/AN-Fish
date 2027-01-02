import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { generatePageMetadata } from "@/lib/seo";
import { getKhajurSettings, loadKhajurProducts, type KhajurProduct, type KhajurSettings } from "@/lib/khajur";
import { breadcrumbSchema, faqSchema, graph, khajurListSchema, webPageSchema } from "@/lib/schema";
import { KHAJUR_META, khajurFaqs, khajurLang } from "@/data/khajurSeo";
import { JsonLd } from "@/components/seo/JsonLd";
import { KhajurInfo } from "./KhajurInfo";
import { KhajurShop } from "./KhajurShop";

export const revalidate = 30;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const m = KHAJUR_META[khajurLang(locale)];
  const base = generatePageMetadata({
    locale, path: "/khajur",
    titleMr: m.title, titleEn: m.title, descriptionMr: m.description, descriptionEn: m.description,
  });
  // picture shown when the link is shared: a real product photo when there is one
  const products = await loadKhajurProducts(true).catch(() => [] as KhajurProduct[]);
  const photo = products.find((p) => p.image && p.price > 0)?.image ?? "/brand/og-default.jpg";
  return { ...base, openGraph: { ...base.openGraph, images: [photo] }, twitter: { card: "summary_large_image" as const, title: base.title as string, description: m.description, images: [photo] } };
}

export default async function KhajurPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) notFound();
  setRequestLocale(locale);
  let products: KhajurProduct[] = [];
  let settings: KhajurSettings = { whatsapp: "918180053033", deliveryCharge: 0, freeAbove: null, deliveryNote: "", isOpen: true };
  try { [products, settings] = await Promise.all([loadKhajurProducts(true), getKhajurSettings()]); } catch { /* database unreachable: show the empty state */ }
  const onSale = products.filter((p) => p.price > 0);
  const lang = khajurLang(locale);
  const meta = KHAJUR_META[lang];
  const faqs = khajurFaqs(lang, onSale, settings);
  return (
    <>
      <JsonLd
        data={graph(
          webPageSchema(locale, "/khajur", meta.title, meta.description, "CollectionPage"),
          khajurListSchema(onSale, settings.isOpen, locale),
          faqSchema(faqs),
          breadcrumbSchema(locale, [{ name: lang === "en" ? "Home" : lang === "hi" ? "होम" : "मुख्यपृष्ठ", path: "" }, { name: meta.crumb, path: "/khajur" }]),
        )}
      />
      <KhajurShop locale={locale} products={onSale} settings={settings} />
      <KhajurInfo locale={locale} faqs={faqs} />
    </>
  );
}

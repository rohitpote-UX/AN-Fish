import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { generatePageMetadata } from "@/lib/seo";
import { getKhajurSettings, loadKhajurProducts, type KhajurProduct, type KhajurSettings } from "@/lib/khajur";
import { KhajurShop } from "./KhajurShop";

export const revalidate = 30;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return generatePageMetadata({
    locale, path: "/khajur",
    titleMr: "खजूर — घरपोच डिलिव्हरी", titleEn: "Premium Dates — Home Delivery",
    descriptionMr: "सर्व प्रकारचे खजूर ऑनलाइन ऑर्डर करा, घरपोच डिलिव्हरी.", descriptionEn: "Order every kind of dates online with home delivery.",
  });
}

export default async function KhajurPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) notFound();
  setRequestLocale(locale);
  let products: KhajurProduct[] = [];
  let settings: KhajurSettings = { whatsapp: "918180053033", deliveryCharge: 0, freeAbove: null, deliveryNote: "", isOpen: true, upiId: "", upiName: "" };
  try { [products, settings] = await Promise.all([loadKhajurProducts(true), getKhajurSettings()]); } catch { /* database unreachable: show the empty state */ }
  return <KhajurShop locale={locale} products={products.filter((p) => p.price > 0)} settings={settings} />;
}

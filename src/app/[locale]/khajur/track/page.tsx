import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { generatePageMetadata } from "@/lib/seo";
import { getKhajurSettings } from "@/lib/khajur";
import { KhajurTrack } from "./KhajurTrack";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    ...generatePageMetadata({
      locale, path: "/khajur/track", titleMr: "माझी खजूर ऑर्डर कुठे आहे?", titleEn: "Track your dates order",
      descriptionMr: "ऑर्डर नंबर आणि मोबाईल नंबर टाकून तुमची खजूर ऑर्डर कुठे आहे ते पाहा.", descriptionEn: "See where your dates order is with your order number and mobile number.",
    }),
    referrer: "no-referrer" as const, // the link may carry the order's secret
    robots: { index: false, follow: true },
  };
}

export default async function TrackPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ o?: string | string[]; k?: string | string[] }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) notFound();
  setRequestLocale(locale);
  const { o, k } = await searchParams;
  let whatsapp = "";
  try { whatsapp = (await getKhajurSettings()).whatsapp; } catch { /* no database: the page still opens, without the WhatsApp button */ }
  return <KhajurTrack locale={locale} order={typeof o === "string" && /^\d{1,10}$/.test(o) ? o : ""} secret={typeof k === "string" && /^[\w-]{10,60}$/.test(k) ? k : ""} whatsapp={whatsapp} />;
}

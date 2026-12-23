import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo";
import { Heart, MessageSquare } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PLACEHOLDERS } from "@/data/placeholders";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return generatePageMetadata({
    locale,
    path: "/journal/stories",
    titleMr: "ग्राहकांचे अनुभव",
    titleEn: "Customer Stories & Testimonials",
    descriptionMr: "कराडमधील कुटुंबांचे ए एन फिश वर्ल्डवरील अनुभव — आपलाही अनुभव आम्हाला सांगा.",
    descriptionEn: "Stories of taste and trust from families across Karad — share yours with us.",
  });
}

export default async function CustomerStoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  const isMarathi = locale === "mr" || locale === "hi";
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <span className="text-[0.8125rem] font-mono-accent text-[#0A9AD9] tracking-widest uppercase mb-2 block font-bold">
          {isMarathi ? "ग्राहकांचे अनुभव व विश्वास" : "STORIES FROM KARAD HOMES"}
        </span>
        <h1
          className={`text-3xl sm:text-5xl font-bold text-[#0F1F10] tracking-tight ${
            isMarathi ? "font-marathi-display" : "font-latin-display"
          }`}
        >
          {isMarathi ? "ग्राहकांचे अनुभव" : "Customer Stories"}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#0F1F10]/70">
          {isMarathi
            ? "कराडच्या घराघरांतून दररोज ऐकायला मिळणारे कौतुक आणि विश्वासाचे बोल."
            : "Heartfelt feedback from families across Karad who make AN Fish World a staple on their dining tables."}
        </p>
      </div>

      {/* Real customer stories only — none are published until the team collects them. */}
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#0F1F10]/08 bg-[#F5F4F2] p-8 text-center sm:p-12">
        <Heart className="mx-auto size-10 text-[#0A9AD9]" />
        <h2 className={`mt-4 text-2xl font-bold text-[#0F1F10] ${isMarathi ? "font-marathi-display" : "font-latin-display"}`}>
          {L("आपला अनुभव आम्हाला सांगा", "Tell us your story", "अपना अनुभव हमें बताएं")}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#0F1F10]/70">
          {L(
            "ए एन फिश वर्ल्डची मासोळी आपल्या घरी कशी वाटली? आपला अनुभव पाठवा — आपल्या परवानगीनेच तो इथे प्रसिद्ध करू.",
            "How did AN Fish World's fish taste at your home? Send us your experience — we'll publish it here only with your permission.",
            "ए एन फिश वर्ल्ड की मछली आपके घर कैसी लगी? अपना अनुभव भेजें — आपकी अनुमति से ही यहाँ प्रकाशित करेंगे।"
          )}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0A9AD9] px-6 text-sm font-bold text-white transition-colors hover:bg-[#063A63]">
            <MessageSquare className="size-4" />
            {L("अनुभव पाठवा", "Share your story", "अनुभव भेजें")}
          </Link>
          <a href={PLACEHOLDERS.INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#0F1F10]/15 bg-white px-6 text-sm font-bold text-[#0F1F10] transition-colors hover:border-[#0A9AD9]">
            {L("इन्स्टाग्रामवर पहा", "See us on Instagram", "इंस्टाग्राम पर देखें")} · {PLACEHOLDERS.INSTAGRAM_HANDLE}
          </a>
        </div>
      </div>
    </div>
  );
}

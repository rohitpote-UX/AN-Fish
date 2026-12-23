import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo";
import { PLACEHOLDERS } from "@/data/placeholders";
import { ContactForm } from "@/components/sections/contact/ContactForm";
import { MapPin, Phone, Clock, Mail, Navigation, ShieldCheck } from "lucide-react";
import { BRANCHES_LIST } from "@/data/branches";
import { FinalCta } from "@/components/sections/home/FinalCta";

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
    path: "/contact",
    titleMr: "आमच्याशी संपर्क साधा",
    titleEn: "Contact Our Karad Team",
    descriptionMr: "आजची ताजी मासोळी, भाव किंवा कोणत्याही मदतीसाठी कॉल करा किंवा कराडच्या दालनात या.",
    descriptionEn: "Call us or visit our Karad store for today's fresh fish, prices or any help.",
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("contactPage");
  const isMarathi = locale === "mr" || locale === "hi";
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;
  const mapsUrl = BRANCHES_LIST.find((b) => b.type === "hq")?.googleMapsUrl || PLACEHOLDERS.GOOGLE_MAPS_EMBED_URL;
  const labelCls = "block text-[0.8125rem] font-semibold text-[#6EC6F0]";

  return (
    <div
      data-section="contact-page"
      className="relative min-h-screen bg-[#071A24] text-white pt-28 sm:pt-36 pb-24 overflow-hidden selection:bg-[#0A9AD9] selection:text-white"
    >
      {/* Ocean Caustics Backdrops */}
      <div
        className="absolute top-0 right-0 w-full h-[650px] bg-[radial-gradient(circle_at_85%_20%,rgba(11,157,216,0.14)_0%,transparent_60%)] pointer-events-none select-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-0 w-full h-[500px] bg-[radial-gradient(circle_at_15%_90%,rgba(110,198,240,0.08)_0%,transparent_50%)] pointer-events-none select-none"
        aria-hidden="true"
      />

      {/* Route Header with single proper H1 */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#6EC6F0]/30 text-[0.8125rem] font-mono-accent text-[#6EC6F0] uppercase tracking-wider font-bold mb-4 backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>{L("कराड ग्राहक सहाय्य व थेट संपर्क", "KARAD CUSTOMER HELP & DIRECT CONTACT", "कराड ग्राहक सहायता व सीधा संपर्क")}</span>
        </div>
        <h1
          className={`${
            isMarathi ? "font-marathi-display" : "font-latin-display"
          } text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-[1.05]`}
        >
          {t("title")}
        </h1>
        <p className="mt-4 text-base sm:text-xl text-[#E9F7FF]/85 max-w-2xl mx-auto leading-relaxed">
          {t("subtitle")}
        </p>
      </div>

      {/* Main Grid: Form + Outpost Details */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact Details Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-[#02111F]/80 border border-[#6EC6F0]/20 p-8 backdrop-blur-md space-y-6">
              <h2 className="text-2xl font-black text-white">
                {L("कराड मुख्यालय व दालन", "Karad head office & store", "कराड मुख्यालय व दुकान")}
              </h2>

              <div className="space-y-5 text-base text-[#E9F7FF]/85">
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-5 h-5 text-[#0A9AD9] shrink-0 mt-0.5" />
                  <div>
                    <span className={labelCls}>{L("पत्ता", "Address", "पता")}</span>
                    <p className="mt-0.5">{locale === "en" ? PLACEHOLDERS.STORE_ADDRESS_KARAD_EN : PLACEHOLDERS.STORE_ADDRESS_KARAD}</p>
                    {PLACEHOLDERS.STORE_LANDMARK && (
                      <p className="text-sm text-white/55 mt-1">
                        {L("खूण", "Landmark", "पहचान")}: {PLACEHOLDERS.STORE_LANDMARK}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock className="w-5 h-5 text-[#6EC6F0] shrink-0 mt-0.5" />
                  <div>
                    <span className={labelCls}>{L("दालनाची वेळ", "Store hours", "दुकान का समय")}</span>
                    <p className="mt-0.5">{locale === "en" ? "7:00 AM – 1:00 PM | 4:30 PM – 9:00 PM" : PLACEHOLDERS.DAILY_HOURS}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className={labelCls}>{L("फोन", "Phone", "फ़ोन")}</span>
                    <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="mt-0.5 inline-flex min-h-11 items-center font-bold text-white tabular-nums hover:text-[#6EC6F0]">
                      {phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Mail className="w-5 h-5 text-[#0A9AD9] shrink-0 mt-0.5" />
                  <div>
                    <span className={labelCls}>{L("ईमेल", "Email", "ईमेल")}</span>
                    <a href={`mailto:${PLACEHOLDERS.STORE_EMAIL}`} className="mt-0.5 inline-flex min-h-11 items-center break-all hover:text-[#6EC6F0]">{PLACEHOLDERS.STORE_EMAIL}</a>
                  </div>
                </div>
              </div>

              {/* Call + directions */}
              <div className="grid grid-cols-1 gap-3 border-t border-[#6EC6F0]/15 pt-5 sm:grid-cols-2">
                <a
                  href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                  className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#0A9AD9] px-6 text-base font-bold text-white shadow-lg transition-colors hover:bg-[#6EC6F0] hover:text-[#05080C]"
                >
                  <Phone className="w-4 h-4" />
                  <span>{L("कॉल करा", "Call", "कॉल करें")}</span>
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-6 text-base font-bold text-white transition-colors hover:bg-white/10"
                >
                  <Navigation className="w-4 h-4 text-[#6EC6F0]" />
                  <span>{L("दिशा पहा", "Directions", "रास्ता देखें")}</span>
                </a>
              </div>
            </div>

            {/* Quality / Compliance Badge */}
            <div className="rounded-2xl bg-[#063A63]/30 border border-[#6EC6F0]/20 p-5 flex items-center gap-3.5">
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
              <div className="text-sm text-[#E9F7FF]/80">
                <span className="font-bold text-white block">{L("FSSAI परवानाधारक", "FSSAI licensed", "FSSAI लाइसेंसधारी")}</span>
                <span>{L("परवाना क्र.", "Licence no.", "लाइसेंस नं.")} {PLACEHOLDERS.FSSAI_LICENSE}</span>
              </div>
            </div>
          </div>

          {/* Contact Form Column */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-[#02111F]/80 border border-[#6EC6F0]/20 p-8 sm:p-10 backdrop-blur-md">
              <h2 className="text-2xl font-black text-white mb-2">
                {t("formTitle")}
              </h2>
              <p className="text-sm text-[#E9F7FF]/75 mb-8">
                {t("formDesc")}
              </p>

              <ContactForm locale={locale} />
            </div>
          </div>
        </div>
      </div>

      <FinalCta />
    </div>
  );
}

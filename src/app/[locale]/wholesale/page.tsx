import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { generatePageMetadata } from "@/lib/seo";
import { PLACEHOLDERS } from "@/data/placeholders";
import { ShieldCheck, Truck, ThermometerSnowflake, Scale, Phone, FileText, MapPin } from "lucide-react";
import { Link } from "@/i18n/routing";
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
    path: "/wholesale",
    titleMr: "हॉटेल्स व केटरर्ससाठी ठोक पुरवठा (B2B)",
    titleEn: "Wholesale & B2B Supply for Hotels",
    descriptionMr: "कराड, सातारा व कोल्हापूर परिसरातील नामांकित हॉटेल्सना दररोज अखंड शीतसाखळीसह ताजी मासोळी पुरवठा.",
    descriptionEn: "Daily unbroken cold-chain supply for premium restaurants and caterers across Karad, Satara, and Kolhapur.",
  });
}

export default async function WholesalePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("wholesalePage");
  const isMarathi = locale === "mr" || locale === "hi";
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;

  const b2bPillars = [
    {
      icon: ThermometerSnowflake,
      titleMr: "०°C लिक्विड आईस स्लरी",
      titleEn: "0°C Liquid Ice Slurry",
      descMr: "बर्फाच्या थंड पाण्यात मासोळी ठेवल्याने तिचा ओलसरपणा व ताजेपणा टिकून राहतो.",
      descEn: "Keeping fish in ice-cold slurry holds its moisture and freshness.",
    },
    {
      icon: Truck,
      titleMr: "पहाटे थेट बंदरावरून आवक",
      titleEn: "Harbour Direct Dispatch",
      descMr: "रत्नागिरी व मालवण बंदरातून थेट वातानुकूलित वाहनांद्वारे कराड, सातारा व सांगलीपर्यंत दैनंदिन वाहतूक.",
      descEn: "Dispatched at dawn directly from Ratnagiri and Malvan docks to your kitchen doors.",
    },
    {
      icon: Scale,
      titleMr: "कस्टम कटिंग व वजन गॅरंटी",
      titleEn: "Custom Culinary Butchering",
      descMr: "हॉटेल्सच्या गरजेनुसार स्टेक, करी कट, फिलेट किंवा पूर्ण साफ मासोळी.",
      descEn: "Exact portioning tailored to your chef's specs — steaks, fillets, curry cuts, or gutted whole.",
    },
    {
      icon: ShieldCheck,
      titleMr: "१००% केमिकल व फॉर्मेलिनमुक्त",
      titleEn: "Chemical & Formalin Free",
      descMr: "अन्न व औषध प्रशासनाच्या (FSSAI) नियमांचे काटेकोर पालन.",
      descEn: "Strict adherence to FSSAI food-safety norms.",
    },
  ];

  return (
    <div
      data-section="wholesale-page"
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
          <span>{L("घाऊक पुरवठा • हॉटेल्स व केटरर्स", "WHOLESALE • HOTELS & CATERERS", "थोक आपूर्ति • होटल व कैटरर्स")}</span>
        </div>
        <h1
          className={`${
            isMarathi ? "font-marathi-display" : "font-latin-display"
          } text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-[1.05]`}
        >
          {t("title")}
        </h1>
        <p className="mt-4 text-base sm:text-xl text-[#E9F7FF]/85 max-w-3xl mx-auto leading-relaxed">
          {t("subtitle")}
        </p>
      </div>

      {/* Main B2B Overview */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <div className="rounded-3xl bg-gradient-to-b from-[#063A63]/40 to-[#02111F]/90 border border-[#6EC6F0]/25 p-8 sm:p-12 backdrop-blur-md">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <span className="inline-block px-3 py-1 rounded-full bg-[#0A9AD9]/20 text-[#6EC6F0] text-[0.8125rem] font-semibold border border-[#0A9AD9]/30">
                {L("घाऊक शीतसाखळी", "Wholesale cold chain", "थोक कोल्ड चेन")}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white">
                {t("b2bHeading")}
              </h2>
              <p className="text-base text-[#E9F7FF]/85 leading-relaxed">
                {t("b2bDesc")}
              </p>

              <div className="pt-4 flex flex-wrap gap-3">
                <a
                  href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex min-h-12 items-center gap-2.5 px-6 rounded-full bg-[#0A9AD9] hover:bg-[#6EC6F0] hover:text-[#05080C] text-white font-bold text-sm shadow-[0_0_24px_rgba(10,154,217,0.5)] transition-colors"
                >
                  <Phone className="w-5 h-5" />
                  <span>{L("घाऊक दरांसाठी कॉल करा", "Call for wholesale rates", "थोक दरों के लिए कॉल करें")}</span>
                </a>
                <Link
                  href="/branches"
                  className="inline-flex min-h-12 items-center gap-2 px-6 rounded-full bg-white/5 hover:bg-white/10 border border-white/20 text-white font-bold text-sm transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#6EC6F0]" />
                  <span>{L("दालनात भेट द्या", "Visit a store", "दुकान पर आएं")}</span>
                </Link>
              </div>
              <p className="text-sm text-white/60 tabular-nums">{L("फोन", "Phone", "फ़ोन")}: {phone}</p>
            </div>

            {/* B2B Specs List */}
            <div className="rounded-2xl bg-[#05080C]/70 border border-[#6EC6F0]/15 p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-white/10 text-white text-base font-semibold">
                <FileText className="w-4 h-4 text-[#0A9AD9]" />
                <span>{L("घाऊक खरेदी कशी करावी", "How wholesale works", "थोक खरीदारी कैसे करें")}</span>
              </div>
              <ol className="space-y-3 text-base text-[#E9F7FF]/85">
                {[
                  L("कॉल करून आपली गरज सांगा — कोणता मासा, किती आणि केव्हा.", "Call and tell us what you need — which fish, how much and when.", "कॉल करके अपनी ज़रूरत बताएं — कौन सी मछली, कितनी और कब।"),
                  L("आजचा घाऊक भाव आणि उपलब्धता आम्ही फोनवरच सांगतो.", "We tell you today's wholesale rate and availability on the call.", "आज का थोक भाव और उपलब्धता हम फ़ोन पर ही बताते हैं।"),
                  L("दालनात येऊन मासा पाहा — आपल्या आवडीनुसार कटिंग करून मिळेल.", "Visit the store to see the fish — cut to your kitchen's needs.", "दुकान पर आकर मछली देखें — आपकी ज़रूरत के हिसाब से कटिंग।"),
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 border-b border-white/5 pb-3 last:border-0">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#0A9AD9]/20 text-sm font-bold text-[#6EC6F0]">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="pt-2 text-sm text-white/60">
                FSSAI {L("परवाना क्र.", "licence no.", "लाइसेंस नं.")} {PLACEHOLDERS.FSSAI_LICENSE}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Pillars Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {b2bPillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-[#02111F]/70 border border-[#6EC6F0]/20 p-6 backdrop-blur-sm space-y-3 hover:border-[#0A9AD9] transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0A9AD9]/20 border border-[#0A9AD9]/40 flex items-center justify-center text-[#6EC6F0]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  {isMarathi ? p.titleMr : p.titleEn}
                </h3>
                <p className="text-sm text-[#E9F7FF]/75 leading-relaxed">
                  {isMarathi ? p.descMr : p.descEn}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <FinalCta />
    </div>
  );
}

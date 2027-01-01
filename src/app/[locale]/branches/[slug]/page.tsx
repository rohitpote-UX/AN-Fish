import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { BRANCHES_LIST } from "@/data/branches";
import { getPublicBranch, getPublicBranches } from "@/lib/publicBranches";
import { MASALAS } from "@/data/masalas";
import { shortBranchName } from "@/components/sections/branches/BranchDetailCard";
import { PLACEHOLDERS } from "@/data/placeholders";
import {
  MapPin,
  Clock,
  Phone,
  Navigation,
  ChevronRight,
  ArrowRight,
  Scissors,
  Waves,
  Truck,
  Fish,
  Flame,
  Anchor,
  Crown,
  Store,
  PackageCheck,
  Droplets,
  ShieldCheck,
} from "lucide-react";

import { getLiveBranch } from "@/lib/liveStock";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, graph, storeSchema } from "@/lib/schema";
import { showFishPrices } from "@/lib/siteSettings";

// Refresh live stock/prices every minute (static pages, re-generated in the background).
export const revalidate = 60;

export function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of routing.locales) {
    for (const branch of BRANCHES_LIST) {
      params.push({ locale, slug: branch.slug });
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
  const branch = await getPublicBranch(slug);
  if (!branch) return {};

  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";
  return {
    title: `${isMarathi || isHindi ? branch.nameMr : branch.nameEn} | AN Fish World`,
    description: isMarathi || isHindi ? branch.taglineMr ?? branch.addressMr : branch.taglineEn ?? branch.addressEn,
  };
}

export default async function BranchDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!routing.locales.includes(locale as "mr" | "en" | "hi")) notFound();
  setRequestLocale(locale);

  const branch = await getPublicBranch(slug);
  if (!branch) notFound();
  const [live, showPrices] = await Promise.all([getLiveBranch(slug), showFishPrices()]);

  const isMarathi = locale === "mr";
  const isHindi = locale === "hi";

  // Comprehensive 10-Item Live Fish Stock for this Branch
  const stockItems = [
    {
      id: "paplet",
      nameMr: "सिल्व्हर पापलेट (A-Grade)",
      nameEn: "Silver Pomfret (A-Grade)",
      badgeMr: "कराडकरांची पहिली पसंती",
      badgeEn: "Customer Favorite",
      cutsMr: "तवा फ्राय कट • अख्खा स्वच्छ • कालवण कट",
      cutsEn: "Tawa Fry Slices • Whole Cleaned • Curry Cut",
      bestCookingMr: "मालवणी रवा फ्राय किंवा गोडसर कालवण",
      bestCookingEn: "Rawa Fry or Light Curry",
      image: "/media/hero/pomfret-free.webp",
      descMr: "अतिशय मऊ, तोंडात विरघळणारी गोडसर चव. पहाटेच्या पहिल्या लिलावातून स्वतः निवडलेली ए-ग्रेड मासोळी.",
      descEn: "Delicate melt-in-mouth texture with sweet ocean freshness.",
    },
    {
      id: "surmai",
      nameMr: "किंग सुरमई स्टेक्स",
      nameEn: "King Surmai Steaks",
      badgeMr: "सागराचा राजा",
      badgeEn: "King of the Ocean",
      cutsMr: "गोल स्टेक्स (रवा फ्राय) • कालवण कट • बोनलेस",
      cutsEn: "Round Fry Steaks • Curry Cut • Boneless",
      bestCookingMr: "तवा रवा फ्राय व झणझणीत तांबडा रस्सा",
      bestCookingEn: "Crisp Tawa Fry & Spicy Curry",
      image: "/media/hero/surmai-free.webp",
      descMr: "मांसल, घट्ट पोत आणि कमी काट्यांची अप्रतिम चव. फक्त एका मणक्याचा काटा असल्याने कुटुंबासाठी सर्वात सुरक्षित.",
      descEn: "Meaty single-bone coastal favorite with firm texture.",
    },
    {
      id: "prawns",
      nameMr: "रॉयल टायगर कोळंबी",
      nameEn: "Royal Tiger Prawns",
      badgeMr: "गोड व रसरशीत",
      badgeEn: "Sweet & Juicy",
      cutsMr: "स्वच्छ सोललेली (Devained) • शेपूट ठेवलेली",
      cutsEn: "Peeled & Deveined • Tail-on",
      bestCookingMr: "कोळंबी मसाला, बटर फ्राय किंवा बिर्याणी",
      bestCookingEn: "Prawns Masala or Butter Garlic Fry",
      image: "/media/hero/prawns-free.webp",
      descMr: "कुरकुरीत आणि नैसर्गिक रसाळ गोडवा. आतला काळा धागा (vein) चोख काढून स्वच्छ केलेली.",
      descEn: "Crisp snap, deveined and cleaned thoroughly in RO water.",
    },
    {
      id: "rawas",
      nameMr: "इंडियन सामन (रावस)",
      nameEn: "Indian Salmon (Rawas)",
      badgeMr: "ओमेगा-३ समृद्ध",
      badgeEn: "Rich in Omega-3",
      cutsMr: "बोनलेस फिलेट • करी स्टेक्स • फ्राय क्युब्स",
      cutsEn: "Boneless Fillet • Curry Steaks • Fry Cubes",
      bestCookingMr: "तवा ग्रिल, रवा फ्राय व पौष्टिक सूप",
      bestCookingEn: "Grill, Pan Fry & Nourishing Soup",
      image: "/media/hero/rawas-free.webp",
      descMr: "अतिशय पौष्टिक, मऊ व लहान मुले तसेच ज्येष्ठ नागरिकांसाठी उत्तम मासोळी.",
      descEn: "Heart-healthy, exceptionally tender and rich in vital nutrients.",
    },
    {
      id: "bangda",
      nameMr: "ताजा सागरी बांगडा",
      nameEn: "Fresh Ocean Mackerel (Bangda)",
      badgeMr: "पहाटेची थेट आवक",
      badgeEn: "Daily Fresh Catch",
      cutsMr: "अख्खा स्वच्छ (पोट साफ) • तवा फ्राय कट",
      cutsEn: "Whole Cleaned • Tawa Fry Cut",
      bestCookingMr: "अख्खा तिखट रवा फ्राय किंवा तिखले रस्सा",
      bestCookingEn: "Whole Rawa Fry or Tangy Curry",
      image: "/media/hero/bangda-free.webp",
      descMr: "रत्नागिरी व मालवण बंदरावरून ०°C नैसर्गिक बर्फात आणलेला टवटवीत बांगडा. ओमेगा-३ चा उत्तम स्रोत.",
      descEn: "Direct harbor harvest packed with natural fatty acids.",
    },
    {
      id: "rohu",
      nameMr: "कृष्णा काठ गोड रोहू",
      nameEn: "River Fresh Rohu",
      badgeMr: "नदीचे गोडे पाणी",
      badgeEn: "Fresh River Catch",
      cutsMr: "कालवण कट • गोल स्टेक्स • डोके स्वच्छ",
      cutsEn: "Curry Cut • Round Steaks",
      bestCookingMr: "पारंपरिक गावरान पद्धतीचे रसरशीत कालवण",
      bestCookingEn: "Traditional Village Curry",
      image: "/media/hero/rohu-free.webp",
      descMr: "कृष्णा नदीच्या गोड्या पाण्याचा चवदार आणि रसाळ रोहू मासा. अस्सल गावरान चवीसाठी प्रसिद्ध.",
      descEn: "Sweetwater river fish harvested fresh from the Krishna valley.",
    },
    {
      id: "bombil",
      nameMr: "अस्सल बोंबील (मोठा साईझ)",
      nameEn: "Fresh Bombay Duck (Bombil)",
      badgeMr: "खुसखुशीत रवा फ्राय",
      badgeEn: "Crispy Rawa Fry",
      cutsMr: "चपट कापलेले (Butterflied) • पाणी निथळलेले",
      cutsEn: "Butterflied & Cleaned",
      bestCookingMr: "कुरकुरीत मालवणी रवा फ्राय",
      bestCookingEn: "Ultra Crispy Coastal Fry",
      image: "/media/hero/pomfret-free.webp",
      descMr: "थेट बंदरावरून आलेले टवटवीत ओले बोंबील. आतून रसरशीत व बाहेरून कुरकुरीत रवा फ्रायसाठी खास.",
      descEn: "Plump fresh Bombay Duck, cleaned and flattened for perfect fry.",
    },
    {
      id: "chimbori",
      nameMr: "गावठी कांदळवन चिंबोरी (खेकडे)",
      nameEn: "Fresh Mud Crabs (Chimbori)",
      badgeMr: "जीवंत व भरलेली",
      badgeEn: "Live & Meaty",
      cutsMr: "नांग्या वेगळ्या • कवच स्वच्छ • दोन तुकडे",
      cutsEn: "Cleaned & Halved Claws",
      bestCookingMr: "झणझणीत कोल्हापुरी किंवा मालवणी खेकडा रस्सा",
      bestCookingEn: "Spicy Coastal Crab Masala",
      image: "/media/hero/prawns-free.webp",
      descMr: "मांसाने पूर्ण भरलेली गावठी कांदळवनाची चिंबोरी. अस्सल झणझणीत रस्सा आणि सूपसाठी अप्रतिम.",
      descEn: "Sweet coastal mangrove crabs packed with rich claw meat.",
    },
    {
      id: "halwa",
      nameMr: "काळा हलवा (ब्लॅक पापलेट)",
      nameEn: "Black Pomfret (Halwa)",
      badgeMr: "खोल समुद्रातील चव",
      badgeEn: "Deep Sea Delicacy",
      cutsMr: "तवा फ्राय चकत्या • कालवण कट",
      cutsEn: "Round Fry Slices • Curry Cut",
      bestCookingMr: "रवा फ्राय किंवा नारळाच्या दुधातील रस्सा",
      bestCookingEn: "Rawa Fry or Coconut Curry",
      image: "/media/hero/surmai-free.webp",
      descMr: "मांसल आणि चवदार खोल समुद्रातील मासोळी. पापलेटसारखीच चव मात्र अधिक घट्ट मांस.",
      descEn: "Firm texture and rich flavor from deep coastal waters.",
    },
    {
      id: "jitada",
      nameMr: "जितडा मासा (कोस्टल सी-बास)",
      nameEn: "Coastal Jitada (Asian Sea Bass)",
      badgeMr: "अस्सल कोकणी मेजवानी",
      badgeEn: "Coastal Special",
      cutsMr: "फिलेट • कालवण कट • अख्खा स्वच्छ",
      cutsEn: "Fillets • Curry Cut",
      bestCookingMr: "तिखट आंबट सार किंवा तंदूर ग्रिल",
      bestCookingEn: "Spicy Tangy Curry or Grill",
      image: "/media/hero/jitada-free.webp",
      descMr: "कोकणातील खवय्यांचा अत्यंत आवडता जितडा मासा. पांढरेशुभ्र मांस आणि अत्युच्च दर्जाची चव.",
      descEn: "Premium coastal favorite celebrated for white flaky flesh.",
    },
  ];

  const t = (mr: string, en: string, hi?: string) => (isMarathi ? mr : isHindi ? hi ?? mr : en);
  const isMr = isMarathi || isHindi;
  const name = isMr ? branch.nameMr : branch.nameEn;
  const telHref = `tel:${branch.phone.replace(/[^0-9+]/g, "")}`;

  const kind =
    branch.type === "hq"
      ? { Icon: Crown, label: t("मुख्य केंद्र व दालन", "Headquarters & Flagship", "मुख्य केंद्र व शाखा") }
      : branch.type === "port"
      ? { Icon: Anchor, label: t("सागरी बंदर आवक केंद्र", "Sea Port Intake Centre", "समुद्री बंदरगाह आवक केंद्र") }
      : { Icon: Store, label: t("अधिकृत दालन", "Authorized Store", "अधिकृत शाखा") };

  const facilities = [
    { icon: Waves, title: t("०°C नैसर्गिक गारवा", "0°C Natural Chill", "०°C प्राकृतिक ठंडक"), sub: t("१००% केमिकलमुक्त", "100% chemical-free", "१००% केमिकल मुक्त") },
    { icon: Droplets, title: t("आरओ पाण्याने धुलाई", "RO Water Wash", "आरओ पानी से धुलाई"), sub: t("पिण्याच्या शुद्ध पाण्याने स्वच्छता", "Cleaned with pure drinking water", "शुद्ध पीने के पानी से सफाई") },
    { icon: Scissors, title: t("मोफत चोख कटिंग", "Free Custom Cutting", "मुफ्त चोख कटिंग"), sub: t("तवा फ्राय, कालवण, बोनलेस", "Tawa fry, curry, boneless", "तवा फ्राई, करी, बोनलेस") },
    { icon: PackageCheck, title: t("गंधहीन पॅकिंग", "Odour-free Packing", "गंधरहित पैकिंग"), sub: t("फूड-ग्रेड पेपर व व्हॅक्यूम", "Food-grade paper & vacuum", "फूड-ग्रेड पेपर व वैक्यूम") },
  ];

  const steps = [
    {
      time: t("पहाटे ४:००", "4:00 AM", "सुबह ४:००"),
      icon: Anchor,
      title: t("थेट बंदरावर निवड", "Portside Auction Selection", "सीधे बंदरगाह पर चयन"),
      desc: t(
        "रत्नागिरी मिरकरवाडा व मालवण जेटीवर पहिल्या लिलावातून ए-ग्रेड माशांची थेट निवड.",
        "Direct selection of A-grade catch from the first dawn auctions at Mirkarwada and Malvan jetties.",
        "रत्नागिरी मिरकरवाडा व मालवण जेटी पर पहले ऑक्शन से ए-ग्रेड मछली का सीधा चयन।"
      ),
    },
    {
      time: t("पहाटे ५:३०", "5:30 AM", "सुबह ५:३०"),
      icon: Waves,
      title: t("०°C आईस एक्सप्रेस प्रवास", "0°C Chilled Transit", "०°C चिल्ड एक्सप्रेस सफर"),
      desc: t(
        "लिक्विड आईस स्लरी असलेल्या इन्सुलेटेड वाहनातून तातडीने या दालनाकडे प्रस्थान.",
        "Rapid transit in insulated fleet with liquid ice slurry keeping temperature strictly at 0°C.",
        "लिक्विड आइस स्लरी वाले इंसुलेटेड वाहन से तुरंत इस शाखा की ओर प्रस्थान।"
      ),
    },
    {
      time: t("सकाळी ६:००", "6:00 AM", "सुबह ६:००"),
      icon: Droplets,
      title: t("आरओ पाण्याने स्वच्छता", "RO Pure Wash & Ice-Bed", "आरओ पानी से सफाई"),
      desc: t(
        "दालनात आगमन होताच पिण्याच्या शुद्ध पाण्याने धुलाई, ग्रेडिंग व आईस-बेडवर मांडणी.",
        "Arrival, RO water rinsing, strict grading, and display on food-grade crushed ice beds.",
        "शाखा में आगमन होते ही शुद्ध आरओ पानी से धुलाई, ग्रेडिंग और आइस-बेड पर प्रदर्शन।"
      ),
    },
    {
      time: t("सकाळी ७:०० पुढे", "7:00 AM onward", "सुबह ७:०० से आगे"),
      icon: Truck,
      title: t("थेट विक्री व कटिंग", "Retail Sale & Cutting", "सीधी बिक्री व कटिंग"),
      desc: t(
        "ग्राहकांना आवडीनुसार मोफत चोख कटिंग करून दालनातच ताजी मासोळी दिली जाते.",
        "Free custom cutting to your choice, fresh fish handed over right at the store.",
        "ग्राहकों की पसंद अनुसार मुफ्त कटिंग करके शाखा में ही ताज़ा मछली दी जाती है।"
      ),
    },
  ];

  const imgFor = (src: string) => (/(pomfret|surmai|prawns|rawas)-free\.webp$/.test(src) ? src.replace("-free.webp", "-large.webp") : src);
  const branches = await getPublicBranches();
  const storeCount = branches.filter((b) => b.type !== "port").length;
  const storeCountTxt = isMr ? storeCount.toLocaleString("mr-IN") : String(storeCount);
  const otherBranches = branches.filter((b) => b.slug !== branch.slug).slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#071C2C]">
      <JsonLd data={graph(
        storeSchema(branch, locale),
        breadcrumbSchema(locale, [
          { name: isMarathi || isHindi ? "मुख्यपृष्ठ" : "Home", path: "" },
          { name: isMarathi || isHindi ? "आमची दालने" : "Our Stores", path: "/branches" },
          { name: isMarathi || isHindi ? branch.nameMr : branch.nameEn, path: `/branches/${branch.slug}` },
        ]),
      )} />
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071C2C] via-[#0A2638] to-[#0B3A4F] pb-28 pt-32 text-white sm:pt-40">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#0A9AD9]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-0 size-96 rounded-full bg-[#F59E0B]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
          {/* breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-white/65">
            <Link href={`/${locale}`} className="inline-flex items-center transition-colors hover:text-white">
              {t("मुख्यपृष्ठ", "Home", "होम")}
            </Link>
            <ChevronRight className="size-4 text-white/35" />
            <Link href={`/${locale}/branches`} className="inline-flex items-center transition-colors hover:text-white">
              {t("आमची दालने", "Our Locations", "हमारी शाखाएं")}
            </Link>
            <ChevronRight className="size-4 text-white/35" />
            <span className="font-semibold text-white" aria-current="page">
              {branch.villageNameMr && isMr ? branch.villageNameMr : name}
            </span>
          </nav>

          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
            {/* left: identity + details */}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#F59E0B] px-3.5 py-1.5 text-[0.8125rem] font-bold text-[#071C2C]">
                  <kind.Icon className="size-3.5" />
                  {kind.label}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-emerald-300">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
                  {t("आज चालू आहे", "Open today", "आज खुला है")}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-white/80">
                  <ShieldCheck className="size-3.5 text-[#38BDF8]" />
                  FSSAI {PLACEHOLDERS.FSSAI_LICENSE_NO}
                </span>
              </div>

              <h1 className="mt-5 font-marathi-display text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.12] tracking-tight">
                {shortBranchName(name)}
              </h1>
              {branch.taglineMr && (
                <p className="mt-4 max-w-2xl font-marathi-body text-lg leading-relaxed text-[#7DD3FC]">
                  {isMr ? branch.taglineMr : branch.taglineEn}
                </p>
              )}

              {/* key details: clean rows, no boxes */}
              <dl className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  { icon: MapPin, label: t("पत्ता", "Address", "पता"), value: isMr ? branch.addressMr : branch.addressEn },
                  { icon: Clock, label: t("दालनाची वेळ", "Store timings", "शाखा समय"), value: isMr ? branch.hoursMr : branch.hoursEn },
                  {
                    icon: Store,
                    label: t("खरेदी", "How to buy", "खरीदारी"),
                    value: t("दालनात या, मासा निवडा — आवडीनुसार कापून मिळेल", "Visit the store, pick your fish — cut the way you like", "दुकान पर आएं, मछली चुनें — पसंद से कटिंग"),
                  },
                  { icon: Phone, label: t("फोन", "Phone", "फ़ोन"), value: branch.phone },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#7DD3FC] ring-1 ring-white/10">
                      <Icon className="size-[1.15rem]" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[0.8125rem] font-semibold text-white/55">{label}</dt>
                      <dd className="mt-0.5 font-marathi-body text-[0.95rem] font-medium leading-snug text-white">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>

              {/* actions */}
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href={telHref}
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#0A9AD9] px-7 py-3.5 font-marathi-display text-[0.95rem] font-bold text-white shadow-[0_14px_30px_-12px_rgba(10,154,217,0.7)] transition-all hover:-translate-y-0.5 hover:brightness-110"
                >
                  <Phone className="size-[1.1rem]" />
                  {t("कॉल करा", "Call", "कॉल करें")}
                </a>
                <a
                  href={branch.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 font-marathi-display text-[0.95rem] font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <Navigation className="size-[1.1rem] text-[#7DD3FC]" />
                  {t("Google मॅपवर पहा", "View on Google Maps", "Google मैप पर देखें")}
                </a>
              </div>
            </div>

            {/* right: photo */}
            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              <div aria-hidden="true" className="absolute -inset-3 rounded-[2rem] border border-white/10" />
              <div className="relative aspect-[4/3.4] overflow-hidden rounded-[1.75rem] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
                <Image
                  src={branch.image || "/media/gallery/karad-outlet-tour.webp"}
                  alt={name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 520px"
                  // gallery thumbnails are 16:9 video frames with black bars baked in: zoom past them
                  className={(branch.image || "/media/gallery/").startsWith("/media/gallery/") ? "scale-[1.37] object-cover" : "object-cover"}
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#071C2C]/70 via-transparent to-transparent" />
                {branch.landmarkMr && <div className="absolute inset-x-4 bottom-4 flex items-start gap-3 rounded-2xl border border-white/15 bg-[#071C2C]/80 p-3.5 backdrop-blur-md">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-[#F59E0B]" />
                  <div className="min-w-0">
                    <p className="text-[0.8125rem] font-semibold text-white/60">{t("खूण", "Landmark", "पहचान")}</p>
                    <p className="font-marathi-body text-sm font-medium leading-snug text-white">{isMr ? branch.landmarkMr : branch.landmarkEn}</p>
                  </div>
                </div>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-12">
        {/* ====================== FACILITIES STRIP (overlaps hero) ====================== */}
        <section aria-label={t("सुविधा", "Facilities", "सुविधाएं")} className="-mt-16 rounded-3xl bg-white p-5 shadow-[0_24px_60px_-24px_rgba(7,28,44,0.35)] ring-1 ring-[#071C2C]/8 sm:p-7">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
            {facilities.map(({ icon: Icon, title, sub }) => (
              <li key={title} className="flex flex-col items-center text-center lg:items-start lg:text-left">
                <span className="grid size-11 place-items-center rounded-xl bg-[#0A9AD9]/10 text-[#0A9AD9]">
                  <Icon className="size-5" />
                </span>
                <p className="mt-3 font-marathi-display text-[0.95rem] font-bold leading-snug">{title}</p>
                <p className="mt-0.5 font-marathi-body text-[0.8125rem] leading-snug text-[#071C2C]/65">{sub}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ============================ LIVE STOCK ============================ */}
        <section className="mt-16 lg:mt-20" aria-labelledby="stock-title">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className={`flex items-center gap-2 text-[0.8125rem] font-bold uppercase text-[#0A9AD9] ${isMr ? "" : "tracking-[0.18em]"}`}>
                <span className="h-px w-7 bg-[#0A9AD9]" />
                {t("थेट या दालनातील आजची ताजी मासोळी", "Fresh today at this store", "आज इस शाखा की ताज़ा मछली")}
              </p>
              <h2 id="stock-title" className="mt-3 font-marathi-display text-3xl font-extrabold leading-tight sm:text-4xl">
                {t("आजचा उपलब्ध ताजी मासोळी साठा", "Today's Available Fresh Catch", "आज उपलब्ध ताज़ा मछली स्टॉक")}
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#071C2C]/80 ring-1 ring-[#071C2C]/10 sm:self-auto">
              <ShieldCheck className="size-4 text-emerald-600" />
              {t("१००% शुद्ध आरओ पाण्याने स्वच्छता · मोफत कटिंग", "RO-water cleaned · free custom cutting", "१००% शुद्ध आरओ पानी से सफाई · मुफ्त कटिंग")}
            </span>
          </div>

          {live && live.fish.length > 0 ? (
            <>
              {live.updatedAt && (
                <p className="-mt-4 mb-6 text-sm font-semibold text-[#071C2C]/60">
                  {t(`आज ${live.updatedAt} वाजता अपडेट केले`, `Updated today at ${live.updatedAt}`, `आज ${live.updatedAt} बजे अपडेट किया`)}
                </p>
              )}
              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {live.fish.map((fish) => (
                  <li key={fish.slug} className={`flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-[#071C2C]/10 ${fish.available ? "" : "opacity-70"}`}>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F7F5]">
                      {fish.image && (
                        <Image src={imgFor(fish.image)} alt={isMr ? fish.nameMr : fish.nameEn} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className={`object-contain p-3 ${fish.available ? "" : "grayscale"}`} />
                      )}
                      <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-bold shadow ${fish.available ? "bg-white text-emerald-700" : "bg-[#071C2C] text-white"}`}>
                        <span className={`size-1.5 rounded-full ${fish.available ? "animate-pulse bg-emerald-500" : "bg-red-400"}`} />
                        {fish.available ? t("आज उपलब्ध", "Available today", "आज उपलब्ध") : t("आज संपले", "Sold out today", "आज खत्म")}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-5">
                      <h3 className="font-marathi-display text-lg font-bold leading-snug">{isMr ? fish.nameMr : fish.nameEn}</h3>
                      <div className="mt-auto border-t border-[#071C2C]/10 pt-4">
                        <span className="block text-[0.8125rem] font-semibold text-[#071C2C]/55">{t("आजचा भाव", "Today's rate", "आज का भाव")}</span>
                        {showPrices ? (
                          <span className="text-xl font-extrabold tabular-nums text-[#071C2C]">₹{fish.pricePerKg.toLocaleString("en-IN")}<span className="text-sm font-bold text-[#071C2C]/55"> / kg</span></span>
                        ) : (
                          <span className="font-marathi-display text-base font-bold text-[#071C2C]/80">{t("भाव दालनात विचारा", "Ask price at store", "भाव दुकान में पूछें")}</span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : live ? (
            <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-[#071C2C]/10 sm:px-12">
              <span className="grid size-16 place-items-center rounded-2xl bg-[#0A9AD9]/10 text-[#0A9AD9]">
                <Fish className="size-8" />
              </span>
              <h3 className="mt-5 font-marathi-display text-xl font-extrabold leading-snug sm:text-2xl">
                {t("आजचा साठा अजून नोंदवला नाही", "Today's stock isn't listed yet", "आज का स्टॉक अभी दर्ज नहीं हुआ")}
              </h3>
              <p className="mt-3 max-w-xl font-marathi-body text-base leading-relaxed text-[#071C2C]/65">
                {t(
                  "दालनात आजची मासोळी आली की इथे यादी दिसेल. तोपर्यंत थेट कॉल करून आज काय आहे ते विचारा, किंवा दालनात या.",
                  "As soon as today's fish reaches the store, the list will appear here. Until then, call to ask what's in today, or just drop by.",
                  "दुकान पर आज की मछली आते ही यहाँ सूची दिखेगी। तब तक कॉल करके पूछें कि आज क्या है, या दुकान पर आएं।"
                )}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <a href={telHref} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0A9AD9] px-6 font-marathi-display text-base font-bold text-white transition-all hover:brightness-110">
                  <Phone className="size-5" />
                  {t("कॉल करा", "Call", "कॉल करें")}
                </a>
                <a href={branch.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#071C2C]/15 px-6 font-marathi-display text-base font-semibold text-[#071C2C] transition-colors hover:border-[#0A9AD9] hover:text-[#0A9AD9]">
                  <Navigation className="size-5" />
                  {t("Google मॅपवर पहा", "View on Google Maps", "Google मैप पर देखें")}
                </a>
              </div>
            </div>
          ) : (
          <>
          <p className="-mt-4 mb-6 font-marathi-body text-base text-[#071C2C]/65">
            {t(
              "या दालनात साधारणपणे मिळणारी मासोळी. आजचा साठा व भाव जाणून घेण्यासाठी कॉल करा.",
              "Fish usually available at this store. Call to check today's stock and rates.",
              "इस दुकान पर आमतौर पर मिलने वाली मछली। आज का स्टॉक व भाव जानने के लिए कॉल करें।"
            )}
          </p>
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {stockItems.map((fish, i) => {
              const cuts = (isMr ? fish.cutsMr : fish.cutsEn).split("•").map((c) => c.trim()).filter(Boolean);
              return (
                <li
                  key={fish.id}
                  className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-[#071C2C]/10 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_26px_50px_-24px_rgba(7,28,44,0.4)] hover:ring-[#0A9AD9]/40"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                    <Image
                      src={imgFor(fish.image)}
                      alt={isMr ? fish.nameMr : fish.nameEn}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      priority={i < 4}
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-[#071C2C]/90 px-3 py-1 text-[0.8125rem] font-bold text-[#F59E0B] backdrop-blur">
                      {isMr ? fish.badgeMr : fish.badgeEn}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <h3 className="font-marathi-display text-lg font-bold leading-snug">{isMr ? fish.nameMr : fish.nameEn}</h3>
                    <p className="line-clamp-3 font-marathi-body text-[0.875rem] leading-relaxed text-[#071C2C]/70">{isMr ? fish.descMr : fish.descEn}</p>

                    <div className="mt-auto space-y-2.5">
                      <p className="font-marathi-body text-[0.8125rem] leading-snug text-[#0A6E9C]">
                        <span className="font-semibold text-[#071C2C]/55">{t("कोणते कटिंग मिळते: ", "Cuts available: ", "कौन सी कटिंग मिलती है: ")}</span>
                        {cuts.join(" · ")}
                      </p>
                      <p className="flex items-start gap-1.5 font-marathi-body text-[0.8125rem] leading-snug text-[#071C2C]/60">
                        <Flame className="mt-0.5 size-3.5 shrink-0 text-[#F59E0B]" />
                        {isMr ? fish.bestCookingMr : fish.bestCookingEn}
                      </p>
                    </div>

                    <div className="mt-1 border-t border-[#071C2C]/10 pt-4">
                      <span className="block text-[0.8125rem] font-semibold text-[#071C2C]/55">{t("आजचा भाव", "Today's rate", "आज का भाव")}</span>
                      <span className="font-marathi-display text-base font-bold text-[#071C2C]/80">{t("भाव दालनात विचारा", "Ask price at store", "भाव दुकान में पूछें")}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          </>
          )}
        </section>

        {/* ============================ FRESHNESS PROCESS ============================ */}
        <section className="mt-16 rounded-3xl bg-[#071C2C] p-7 text-white sm:p-12 lg:mt-20" aria-labelledby="process-title">
          <div className="mx-auto max-w-3xl text-center">
            <p className={`text-[0.8125rem] font-bold uppercase text-[#F59E0B] ${isMr ? "" : "tracking-[0.2em]"}`}>
              {t("ताजेपणाचा दैनंदिन प्रवास", "The daily freshness journey", "ताज़गी का दैनिक सफर")}
            </p>
            <h2 id="process-title" className="mt-3 font-marathi-display text-2xl font-bold leading-snug sm:text-3xl">
              {t("पहाटे ४:०० ते आपल्या ताटापर्यंत", "From 4:00 AM to your plate", "सुबह ४:०० से आपकी थाली तक")}
            </h2>
          </div>

          <div className="relative mt-12">
            <div aria-hidden="true" className="absolute left-6 right-6 top-6 hidden h-px bg-white/15 lg:block" />
            <ol className="grid gap-10 lg:grid-cols-4 lg:gap-8">
              {steps.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <li key={st.title} className="relative flex gap-5 lg:block">
                    {idx < steps.length - 1 && (
                      <span aria-hidden="true" className="absolute left-6 top-14 -bottom-10 w-px -translate-x-1/2 bg-white/15 lg:hidden" />
                    )}
                    <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-xl border border-white/15 bg-[#0D2A3E] lg:mb-6">
                      <Icon className="size-5 text-[#7DD3FC]" />
                    </span>
                    <div>
                      <p className="mb-1.5 flex items-center gap-2 text-[0.8125rem] font-semibold text-[#F59E0B]">
                        <Clock className="size-3.5" />
                        {st.time}
                      </p>
                      <h3 className="font-marathi-display text-lg font-semibold leading-snug">{st.title}</h3>
                      <p className="mt-2 font-marathi-body text-[0.875rem] leading-relaxed text-white/70">{st.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ============================ SPICES ============================ */}
        <section className="mt-16 lg:mt-20" aria-labelledby="spice-title">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className={`flex items-center gap-2 text-[0.8125rem] font-bold uppercase text-[#B45309] ${isMr ? "" : "tracking-[0.18em]"}`}>
                <span className="h-px w-7 bg-[#B45309]" />
                {t("दालनात खरेदीसाठी उपलब्ध", "Available in store", "स्टोर में उपलब्ध")}
              </p>
              <h2 id="spice-title" className="mt-3 font-marathi-display text-3xl font-extrabold leading-tight sm:text-4xl">
                {t("मासळीसाठी खास मसाले", "Masalas made for fish", "मछली के लिए खास मसाले")}
              </h2>
            </div>
            <Link href={`/${locale}/catch#masale`} className="inline-flex items-center gap-2 text-[0.9375rem] font-bold text-[#B45309] transition-colors hover:text-[#071C2C]">
              {t(`सर्व ${MASALAS.length.toLocaleString("mr-IN")} मसाले पहा`, `See all ${MASALAS.length} masalas`, `सभी ${MASALAS.length.toLocaleString("mr-IN")} मसाले देखें`)}
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {MASALAS.slice(0, 6).map((m) => (
              <li key={m.slug}>
                <Link
                  href={`/${locale}/catch#masale`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-[#071C2C]/8 transition-all hover:ring-[#F59E0B]/60 hover:shadow-[0_22px_44px_-24px_rgba(7,28,44,0.35)] motion-safe:hover:-translate-y-1"
                >
                  <span className="relative block aspect-[4/5] w-full overflow-hidden bg-[#FFF8EF]">
                    <Image src={`/media/masala/${m.slug}.webp`} alt={isMr ? m.name.mr : m.name.en} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 190px" className="object-contain p-2.5 transition-transform duration-500 motion-safe:group-hover:scale-105" />
                  </span>
                  <span className="flex flex-1 flex-col justify-between gap-1 p-3">
                    <span className="font-marathi-display text-[0.9375rem] font-bold leading-snug">{t(m.name.mr, m.name.en, m.name.hi)}</span>
                    <span className="text-[0.8125rem] text-[#071C2C]/60">{m.weight} · MRP ₹{m.mrp}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ============================ OTHER OUTLETS ============================ */}
        <section className="mt-16 lg:mt-20" aria-labelledby="others-title">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="others-title" className="font-marathi-display text-2xl font-extrabold leading-snug sm:text-3xl">
                {t("महाराष्ट्रातील इतर अधिकृत दालने", "Other outlets across Maharashtra", "महाराष्ट्र की अन्य अधिकृत शाखाएं")}
              </h2>
              <p className="mt-1 font-marathi-body text-sm text-[#071C2C]/60">
                {t(`सर्व ${storeCountTxt} दालनांमध्ये थेट पहाटेची आवक उपलब्ध आहे.`, `Direct morning catch across all ${storeCountTxt} stores.`, `सभी ${storeCountTxt} शाखाओं में सीधी सुबह की आवक उपलब्ध है।`)}
              </p>
            </div>
            <Link href={`/${locale}#franchise-map`} className="inline-flex items-center gap-2 text-sm font-bold text-[#0A9AD9] transition-colors hover:text-[#071C2C]">
              {t(`नकाशावर सर्व ${storeCountTxt} दालने पहा`, `View all ${storeCountTxt} on the map`, `नक्शे पर सभी ${storeCountTxt} शाखाएं देखें`)}
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {otherBranches.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/${locale}/branches/${o.slug}`}
                  className="group flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-[#071C2C]/10 transition-all hover:-translate-y-1 hover:ring-[#0A9AD9]/50 hover:shadow-[0_20px_40px_-24px_rgba(7,28,44,0.35)]"
                >
                  <span className="text-[0.8125rem] font-bold text-[#0A9AD9]">
                    {o.type === "hq" ? t("मुख्य दालन", "Flagship", "मुख्य शाखा") : o.type === "port" ? t("बंदर केंद्र", "Port intake", "बंदरगाह केंद्र") : t("अधिकृत दालन", "Authorized store", "अधिकृत शाखा")}
                  </span>
                  <h3 className="mt-1.5 font-marathi-display text-base font-bold leading-snug transition-colors group-hover:text-[#0A9AD9]">
                    {shortBranchName(isMr ? o.nameMr : o.nameEn)}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 font-marathi-body text-[0.875rem] leading-relaxed text-[#071C2C]/65">{isMr ? o.addressMr : o.addressEn}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#071C2C]/70 transition-colors group-hover:text-[#0A9AD9]">
                    {t("दालन पहा", "View store", "शाखा देखें")}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

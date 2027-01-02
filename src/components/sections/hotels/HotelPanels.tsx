import { ArrowRight, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { HOTELS, pick, telHref, type Hotel } from "@/data/hotels";
import { OpenNow } from "./OpenNow";
import { ShahiArch, SurmaiSea } from "./HotelArt";

/** The two hotels side by side. Used on /hotels and as a section on the home page. */
export function HotelPanels({ locale, priority, headingLevel = "h2" }: { locale: string; priority?: boolean; headingLevel?: "h2" | "h3" }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
      {HOTELS.map((h) => <Panel key={h.slug} hotel={h} locale={locale} priority={priority} Heading={headingLevel} />)}
    </div>
  );
}

function Panel({ hotel: h, locale, priority, Heading }: { hotel: Hotel; locale: string; priority?: boolean; Heading: "h2" | "h3" }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  const shahi = h.slug === "shahi-darbar";
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-[28px] text-white ${shahi ? "bg-[#0F4A33]" : "bg-[#063A63]"}`}>
      {shahi ? (
        <div className="relative px-10 pt-10 sm:px-16">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(224,178,82,0.28),transparent_65%)]" />
          <ShahiArch src={h.image} alt={t("हॉटेल शाही दरबारची फिश थाळी", "Fish thali at Hotel Shahi Darbar", "होटल शाही दरबार की फिश थाली")} sizes="(min-width:1024px) 440px, 80vw" priority={priority} className="mx-auto h-[300px] max-w-[440px] sm:h-[350px]" />
        </div>
      ) : (
        <SurmaiSea alt={t("सुरमई मासा (प्रातिनिधिक फोटो)", "Surmai fish (representative photo)", "सुरमई मछली (प्रातिनिधिक फोटो)")} priority={priority} className="h-[310px] bg-gradient-to-b from-[#0A3B5E] via-[#2C7FA6] to-[#FFC27A] sm:h-[390px]" />
      )}
      <div className="relative flex flex-1 flex-col p-6 sm:p-8">
        <p className={`flex items-center gap-1.5 text-[0.9375rem] font-bold ${shahi ? "text-[#F0CB7C]" : "text-[#FFC98A]"}`}>
          <MapPin className="size-4" /> {pick(h.place, locale)}
        </p>
        <Heading className="mt-1 font-marathi-display text-[2rem] font-black !leading-tight sm:text-[2.6rem]">{pick(h.name, locale)}</Heading>
        <p className="mt-2 max-w-[46ch] text-[1.05rem] leading-relaxed text-white/85">{pick(h.intro, locale)}</p>
        {h.hours && <div className="mt-4"><OpenNow {...h.hours} locale={locale} /></div>}
        <div className="mt-auto flex flex-wrap gap-2.5 pt-6 sm:gap-3">
          <Link
            href={`/hotels/${h.slug}`}
            className={`inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 sm:px-5 font-extrabold transition-colors sm:flex-none ${shahi ? "bg-[#E0B252] text-[#1B1503] hover:bg-[#F0CB7C]" : "bg-[#FFB25E] text-[#2A1500] hover:bg-[#FFC98A]"}`}
          >
            {h.menu.length ? t("मेनू व दर पहा", "See menu & prices", "मेनू व रेट देखें") : t("हॉटेल पहा", "See the hotel", "होटल देखें")}
            <ArrowRight className="size-4" />
          </Link>
          <a href={telHref(h.phones[0].number)} aria-label={`${t("कॉल करा", "Call", "कॉल करें")} ${pick(h.name, locale)} ${h.phones[0].number}`} className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/35 px-3.5 sm:px-5 font-bold tabular-nums transition-colors hover:bg-white/10 sm:flex-none">
            <Phone className="size-4" /> {h.phones[0].number}
          </a>
        </div>
      </div>
    </article>
  );
}

/** Home page section. */
export function HotelsHomeSection({ locale }: { locale: string }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  return (
    <section id="hotels" data-section="hotels" className="scroll-mt-24 bg-[#E9F7FF] py-16 text-[#071A24] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-latin-display text-3xl font-black !leading-tight sm:text-5xl">Hotels Powered by <span className="text-[#087DB1]">AN Fish</span></h2>
        <p className="mb-8 mt-3 max-w-2xl text-base leading-relaxed text-[#071A24]/75 sm:text-lg">
          {t("घरी बनवायचा कंटाळा आलाय? आमच्या साथीने चालणाऱ्या या दोन हॉटेलांत ताटावर बसा.", "Not cooking tonight? Sit down to a meal at the two hotels we stand behind.", "घर पर बनाने का मन नहीं? हमारे साथ चलने वाले इन दो होटलों में आइए।")}
        </p>
        <HotelPanels locale={locale} headingLevel="h3" />
      </div>
    </section>
  );
}

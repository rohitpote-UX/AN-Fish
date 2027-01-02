import { ArrowRight, MapPin, Navigation, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { HOTELS, pick, telHref, type Hotel } from "@/data/hotels";

/** Address, phone numbers and map, then the way to the other hotel. */
export function HotelVisit({ hotel: h, locale }: { hotel: Hotel; locale: string }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  const shahi = h.slug === "shahi-darbar";
  const other = HOTELS.find((x) => x.slug !== h.slug)!;
  const accent = shahi ? "text-[#F0CB7C]" : "text-[#FFC98A]";
  return (
    <section id="visit" className={`scroll-mt-24 py-16 text-white sm:py-20 ${shahi ? "bg-[#0F4A33]" : "bg-[#063A63]"}`}>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8">
        <div>
          <h2 className="font-marathi-display text-3xl font-black !leading-tight sm:text-5xl">{t("या, जेवायला बसा", "Come, take a seat", "आइए, खाने बैठिए")}</h2>
          <p className="mt-5 flex gap-3 text-lg leading-relaxed text-white/90">
            <MapPin className={`mt-1 size-5 shrink-0 ${accent}`} />
            <span className="max-w-[40ch]">{pick(h.address, locale)}</span>
          </p>
          <a href={h.mapUrl} target="_blank" rel="noopener noreferrer" className={`mt-6 inline-flex min-h-[52px] items-center gap-2 rounded-xl px-6 font-extrabold ${shahi ? "bg-[#E0B252] text-[#1B1503] hover:bg-[#F0CB7C]" : "bg-[#FFB25E] text-[#2A1500] hover:bg-[#FFC98A]"}`}>
            <Navigation className="size-5" /> {t("Google वर हॉटेल उघडा", "Open the hotel on Google", "Google पर होटल खोलें")}
          </a>
        </div>
        <div>
          <ul className="divide-y divide-white/20 border-y border-white/20">
            {h.phones.map((p) => (
              <li key={p.number}>
                <a href={telHref(p.number)} className="group flex min-h-[72px] items-center gap-4 py-3">
                  <Phone className={`size-6 shrink-0 ${accent}`} />
                  <span className="min-w-0 flex-1">
                    {p.name && <span className="block text-[0.9375rem] text-white/75">{pick(p.name, locale)}</span>}
                    <span className="block text-[1.5rem] font-extrabold leading-tight tabular-nums">{p.number}</span>
                  </span>
                  <span className={`font-bold ${accent}`}>{t("कॉल करा", "Call", "कॉल करें")}</span>
                </a>
              </li>
            ))}
          </ul>
          {h.owner && <p className="mt-4 text-[1rem] text-white/80">{t("प्रो. प्रा.", "Proprietors:", "प्रो. प्रा.")} {pick(h.owner, locale)}</p>}
          <Link href={`/hotels/${other.slug}`} className="mt-6 inline-flex min-h-11 items-center gap-2 text-[1.0625rem] font-bold underline decoration-white/40 underline-offset-4 hover:decoration-white">
            {t("दुसरं हॉटेल:", "The other hotel:", "दूसरा होटल:")} {pick(other.name, locale)}, {pick(other.place, locale)} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="relative h-[400px] overflow-hidden rounded-[28px] bg-[#E9F0EC] sm:h-[480px] lg:col-span-2">
          <iframe
            title={`${pick(h.name, locale)} — ${t("नकाशा", "map", "नक्शा")}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(h.mapQuery)}&z=15&hl=${locale}&output=embed`}
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import { ArrowRight, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { pick, telHref, type Hotel } from "@/data/hotels";
import { SurmaiSea } from "./HotelArt";
import { OpenNow } from "./OpenNow";

export function SurmaiPage({ hotel: h, locale }: { hotel: Hotel; locale: string }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-[#062B49] via-[#1F7099] to-[#FFC27A] pt-32 text-white sm:pt-40">
        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="text-[1.0625rem] font-bold text-[#FFD9A3]">{pick(h.place, locale)} · By AN Fish</p>
          <h1 className="mt-2 font-marathi-display text-[3.25rem] font-black !leading-[1.08] sm:text-[5.5rem]">{pick(h.name, locale)}</h1>
          <p className="mx-auto mt-3 max-w-[30ch] font-marathi-display text-[1.35rem] font-bold leading-snug sm:text-[1.75rem]">{pick(h.tagline, locale)}</p>
          <a href={telHref(h.phones[0].number)} className="mt-7 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#FFB25E] px-7 text-[1.0625rem] font-extrabold tabular-nums text-[#2A1500] hover:bg-[#FFC98A]"><Phone className="size-5" />{h.phones[0].number}</a>
        </div>
        <SurmaiSea priority alt={t("सुरमई मासा (प्रातिनिधिक फोटो)", "Surmai fish (representative photo)", "सुरमई मछली (प्रातिनिधिक फोटो)")} className="mt-4 h-[380px] sm:h-[470px]" />
      </section>

      <section className="bg-[#063A63] pb-16 pt-6 text-white sm:pb-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div>
            <h2 className="font-marathi-display text-3xl font-black !leading-tight sm:text-5xl">{t("संध्याकाळ इथेच", "Evenings are for here", "शाम यहीं")}</h2>
            <p className="mt-3 max-w-[46ch] text-lg leading-relaxed text-white/85">{pick(h.intro, locale)}</p>
          </div>
          {h.hours && <div className="lg:pt-3"><OpenNow {...h.hours} locale={locale} strip /></div>}
        </div>
      </section>

      <section className="bg-white py-16 text-[#071A24] sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <figure>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[28px]"><Image src="/media/real/surmai-cuts.webp" alt={t("ए एन फिश वर्ल्डमधील सुरमईचे काप", "Surmai cuts at AN Fish World", "ए एन फिश वर्ल्ड में सुरमई के पीस")} fill sizes="(min-width:1024px) 580px, 92vw" className="object-cover" /></div>
            <figcaption className="mt-2 text-[0.9375rem] text-[#071A24]/70">{t("ए एन फिश वर्ल्डच्या दालनातील सुरमई", "Surmai at an AN Fish World store", "ए एन फिश वर्ल्ड की दुकान की सुरमई")}</figcaption>
          </figure>
          <div>
            <h2 className="font-marathi-display text-3xl font-black !leading-tight sm:text-5xl">{t("नावातच सुरमई", "Named after the fish", "नाम में ही सुरमई")}</h2>
            <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-[#071A24]/80">{t("घट्ट पांढरं मांस आणि मधोमध एकच काटा, म्हणून सुरमई सगळ्यांची आवडती. आज हॉटेलमध्ये काय बनतंय आणि दर काय आहेत, ते एका फोनवर विचारा.", "Firm white flesh and a single centre bone make surmai everyone's favourite. Call the hotel to ask what is cooking today and what it costs.", "सख्त सफेद मांस और बीच में एक ही कांटा, इसीलिए सुरमई सबकी पसंद। आज होटल में क्या बन रहा है और रेट क्या हैं, एक फोन पर पूछिए।")}</p>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
              <a href={telHref(h.phones[0].number)} className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#063A63] px-6 font-extrabold text-white hover:bg-[#0A5F8F]"><Phone className="size-5" />{t("आजचा मेनू विचारा", "Ask for today's menu", "आज का मेनू पूछें")}</a>
              <Link href="/catch/king-seer-surmai" className="inline-flex min-h-[52px] items-center gap-2 font-bold text-[#086E9E] underline underline-offset-4">{t("घरी बनवायला सुरमई हवी?", "Want surmai to cook at home?", "घर पर बनाने के लिए सुरमई चाहिए?")}<ArrowRight className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

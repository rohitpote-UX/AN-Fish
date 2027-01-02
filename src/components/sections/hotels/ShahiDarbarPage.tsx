import Image from "next/image";
import { Clock3, PartyPopper, Phone } from "lucide-react";
import { digits, pick, telHref, type Hotel } from "@/data/hotels";
import { ShahiArch } from "./HotelArt";
import { HotelMenu } from "./HotelMenu";

export function ShahiDarbarPage({ hotel: h, locale }: { hotel: Hotel; locale: string }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  return (
    <>
      <section className="relative overflow-hidden bg-[#0F4A33] pb-16 pt-32 text-white sm:pb-20 sm:pt-40">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_76%_50%,rgba(224,178,82,0.3),transparent_48%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-8">
          <div>
            <p className="text-[1.0625rem] font-bold text-[#F0CB7C]">{pick(h.place, locale)} · Powered by AN Fish World</p>
            <h1 className="mt-3 font-marathi-display text-[3rem] font-black !leading-[1.08] sm:text-[4.5rem] lg:text-[5.25rem]">
              <span className="block text-[0.5em] text-white/90">{t("हॉटेल", "Hotel", "होटल")}</span>
              <span className="text-[#F0CB7C]">{t("शाही दरबार", "Shahi Darbar", "शाही दरबार")}</span>
            </h1>
            <p className="mt-3 font-marathi-display text-2xl font-bold">{pick(h.tagline, locale)}</p>
            <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-white/85">{pick(h.intro, locale)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#menu-card" className="inline-flex min-h-[54px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[#E0B252] px-7 text-[1.0625rem] font-extrabold text-[#1B1503] hover:bg-[#F0CB7C] sm:flex-none">{t("पूर्ण मेनू पहा", "See the full menu", "पूरा मेनू देखें")}</a>
              <a href={telHref(h.phones[0].number)} className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/40 px-6 text-[1.0625rem] font-bold tabular-nums hover:bg-white/10 sm:flex-none"><Phone className="size-5" />{h.phones[0].number}</a>
            </div>
          </div>
          <ShahiArch src={h.image} alt={t("फिश थाळी: तवा फ्राय मासे, रस्सा आणि चपाती", "Fish thali: tava-fried fish, rassa and chapati", "फिश थाली: तवा फ्राई मछली, रस्सा और चपाती")} sizes="(min-width:1024px) 460px, 85vw" priority className="mx-auto h-[410px] w-[calc(100%-1.5rem)] max-w-[460px] sm:h-[540px]" />
        </div>
      </section>

      <section className="bg-white py-16 text-[#14231C] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_340px] lg:gap-16 lg:px-8">
          <div>
            <h2 className="font-marathi-display text-3xl font-black !leading-tight sm:text-5xl">{t("दरबारातलं ताट", "On the table here", "दरबार की थाली")}</h2>
            <p className="mt-3 max-w-[52ch] text-lg leading-relaxed text-[#14231C]/75">{t("हे फोटो हॉटेलमधल्याच जेवणाचे आहेत.", "These are photos of the hotel's own food.", "ये फोटो होटल के ही खाने की हैं।")}</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ["/media/hotels/shahi-fish-fry.webp", t("तवा फ्राय मासे आणि रस्सा", "Tava-fried fish with rassa", "तवा फ्राई मछली और रस्सा")],
                ["/media/hotels/shahi-starter.webp", t("कुरकुरीत स्टार्टर", "Crisp-fried starter", "कुरकुरा स्टार्टर")],
              ].map(([src, cap]) => (
                <figure key={src}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-[4/5]"><Image src={src} alt={cap} fill sizes="(min-width:1024px) 400px, (min-width:640px) 48vw, 92vw" className="object-cover" /></div>
                  <figcaption className="mt-2 text-[1rem] font-semibold">{cap}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[340px]">
            <video controls playsInline preload="none" poster="/media/hotels/shahi-video.webp" className="aspect-[9/16] w-full rounded-2xl bg-[#0F4A33] object-cover" aria-label={t("हॉटेल शाही दरबारचा व्हिडिओ", "Video from Hotel Shahi Darbar", "होटल शाही दरबार का वीडियो")}>
              <source src="/media/gallery/hotel-bulk-supply.mp4" type="video/mp4" />
            </video>
            <figcaption className="mt-3 text-[0.9375rem] leading-relaxed text-[#14231C]/75">{t("हॉटेलमधला व्हिडिओ. त्यातली ऑफर आत्ता सुरू आहे का, ते फोनवर विचारा.", "Filmed at the hotel. Please call to check whether the offer in it is still running.", "होटल का वीडियो। इसमें बताया ऑफर अभी चालू है या नहीं, फोन पर पूछ लें।")}</figcaption>
          </figure>
        </div>
      </section>

      <section id="menu-card" className="scroll-mt-20 bg-[#EAF3EC] py-16 text-[#14231C] sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 font-marathi-display text-3xl font-black !leading-tight sm:text-5xl">{t("मेनू व दर", "Menu & prices", "मेनू व रेट")}</h2>
          <HotelMenu menu={h.menu} locale={locale} />
          <p className="mt-2 text-[0.9375rem] text-[#14231C]/75">{t("दर हॉटेलच्या मेनू कार्डप्रमाणे. बदल झाला असल्यास हॉटेलमधील दर लागू.", "Prices as on the hotel's menu card. If they have changed, the price at the hotel applies.", "रेट होटल के मेनू कार्ड के अनुसार। बदलाव होने पर होटल का रेट लागू।")}</p>
          <div className="mt-8 grid gap-6 border-t border-[#0F4A33]/20 pt-8 sm:grid-cols-2">
            <p className="flex gap-3 text-[1.0625rem] leading-relaxed"><Clock3 className="mt-1 size-5 shrink-0 text-[#0F4A33]" />
              <span>{t(`ऑर्डर दिल्यानंतर ${digits("15", locale)} ते ${digits("20", locale)} मिनिटे लागतात. एकदा दिलेली ऑर्डर रद्द होत नाही.`, "Food takes 15 to 20 minutes after you order. Orders cannot be cancelled once placed.", `ऑर्डर देने के बाद ${digits("15", locale)} से ${digits("20", locale)} मिनट लगते हैं। दिया हुआ ऑर्डर रद्द नहीं होता।`)}</span></p>
            <p className="flex gap-3 text-[1.0625rem] leading-relaxed"><PartyPopper className="mt-1 size-5 shrink-0 text-[#0F4A33]" />
              <span>{t("कार्यक्रमांच्या ऑर्डर स्वीकारल्या जातात. त्यासाठी आधी फोन करा.", "Orders for functions and events are accepted. Please call ahead.", "कार्यक्रमों के ऑर्डर लिए जाते हैं। इसके लिए पहले फोन करें।")}</span></p>
          </div>
        </div>
      </section>
    </>
  );
}

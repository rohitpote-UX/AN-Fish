import { KHAJUR_TEXT, khajurLang } from "@/data/khajurSeo";

/** Variety guide and questions under the dates shop (server-rendered, so search engines can read it). */
export function KhajurInfo({ locale, faqs }: { locale: string; faqs: { q: string; a: string }[] }) {
  const x = KHAJUR_TEXT[khajurLang(locale)];
  return (
    <section className="bg-[#F3E7D3] pb-28 pt-14 text-[#3B2414] sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="text-2xl font-extrabold !leading-tight sm:text-4xl">{x.guide}</h2>
          <dl className="mt-5 divide-y divide-[#5B3A1E]/15">
            {x.varieties.map((v) => (
              <div key={v.name} className="py-4">
                <dt className="text-lg font-extrabold">{v.name}</dt>
                <dd className="mt-1 text-base leading-relaxed text-[#3B2414]/80">{v.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="text-2xl font-extrabold !leading-tight sm:text-4xl">{x.faq}</h2>
          <div className="mt-5 divide-y divide-[#5B3A1E]/15">
            {faqs.map((f) => (
              <div key={f.q} className="py-4">
                <h3 className="text-lg font-extrabold">{f.q}</h3>
                <p className="mt-1 text-base leading-relaxed text-[#3B2414]/80">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

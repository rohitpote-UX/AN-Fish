import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, ChevronRight, Clock, MapPin, Phone, Sparkles } from "lucide-react";
import { Link, routing } from "@/i18n/routing";
import { AEO_PAGES, type T } from "@/data/aeo";
import { getPublicBranches } from "@/lib/publicBranches";
import { SPECIES_LIST } from "@/data/species";
import { PLACEHOLDERS } from "@/data/placeholders";
import { generatePageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema, graph, webPageSchema } from "@/lib/schema";
import type { Branch } from "@/types";
import { getSitePricing } from "@/lib/sitePricing";
import { availabilityText, priceText } from "@/lib/sitePricingShared";

/** Question-answer landing pages (AEO): /mr/best-fish-shop-in-karad, /en/fish-varieties, … */
export const dynamicParams = false;
// Fish list shows today's live price / availability.
export const revalidate = 60;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => AEO_PAGES.map((p) => ({ locale, topic: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; topic: string }> }) {
  const { locale, topic } = await params;
  const page = AEO_PAGES.find((p) => p.slug === topic);
  if (!page) return {};
  return generatePageMetadata({
    locale, path: `/${page.slug}`,
    titleMr: page.title.mr, titleEn: page.title.en,
    descriptionMr: page.description.mr, descriptionEn: page.description.en,
  });
}

const DISTRICTS: { en: string; mr: string }[] = [
  { en: "Satara", mr: "सातारा जिल्हा" }, { en: "Sangli", mr: "सांगली जिल्हा" }, { en: "Kolhapur", mr: "कोल्हापूर जिल्हा" },
  { en: "Pune", mr: "पुणे जिल्हा" }, { en: "Solapur", mr: "सोलापूर जिल्हा" },
];

export default async function AnswerPage({ params }: { params: Promise<{ locale: string; topic: string }> }) {
  const { locale, topic } = await params;
  const page = AEO_PAGES.find((p) => p.slug === topic);
  if (!page) notFound();
  setRequestLocale(locale);

  const en = locale === "en";
  const t = (x: T) => (en ? x.en : x.mr);
  const stores = page.stores ? (await getPublicBranches()).filter(page.stores) : [];
  const grouped = DISTRICTS.map((d) => ({ d, list: stores.filter((b) => (b.districtEn ?? "").startsWith(d.en)) })).filter((g) => g.list.length);
  // stores added from the admin panel in any other district
  const others = stores.filter((b) => !grouped.some((g) => g.list.includes(b)));
  if (others.length) grouped.push({ d: { en: "Other", mr: "इतर" }, list: others });
  const species = page.showSpecies ? SPECIES_LIST.filter((s) => s.available) : [];
  const related = AEO_PAGES.filter((p) => p.slug !== page.slug);
  const phone = process.env.NEXT_PUBLIC_PHONE_NUMBER || PLACEHOLDERS.CONTACT_PHONE;
  const pricing = species.length ? await getSitePricing() : null;
  const home = en ? "Home" : "मुख्यपृष्ठ";
  const faqs = page.faqs.map((f) => ({ q: t(f.q), a: t(f.a) }));
  const storeName = (b: Branch) => (en ? b.nameEn : b.nameMr).replace(/^(AN Fish World|ए एन फिश वर्ल्ड)\s*[—-]\s*/i, "");

  return (
    <div className="bg-[#F4F7F5] pb-20 pt-40 text-[#071C2C] sm:pt-44">
      <JsonLd data={graph(
        webPageSchema(locale, `/${page.slug}`, t(page.h1), t(page.description), page.showFounder && page.slug === "ameer-nadaf" ? "ProfilePage" : "WebPage"),
        breadcrumbSchema(locale, [{ name: home, path: "" }, { name: t(page.h1), path: `/${page.slug}` }]),
        faqs.length ? faqSchema(faqs) : null,
      )} />

      <article className="mx-auto max-w-5xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-[#071C2C]/55">
          <Link href="/" className="!min-h-0 hover:text-[#0A9AD9]">{home}</Link>
          <ChevronRight className="size-3.5" />
          <span className="truncate text-[#071C2C]/80">{t(page.h1)}</span>
        </nav>

        <h1 className={`text-3xl font-bold leading-tight tracking-tight sm:text-5xl ${en ? "font-latin-display" : "font-marathi-display"}`}>{t(page.h1)}</h1>

        {/* The direct answer — first thing people and AI assistants read */}
        <section aria-label={en ? "Quick answer" : "थोडक्यात उत्तर"} className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#071C2C]/8 sm:p-8">
          <p className="mb-2 flex items-center gap-2 text-[0.8125rem] font-bold uppercase tracking-wider text-[#0A9AD9]"><Sparkles className="size-4" /> {en ? "Quick answer" : "थोडक्यात उत्तर"}</p>
          <p className="font-marathi-body text-lg leading-relaxed text-[#071C2C]/85 sm:text-xl">{t(page.answer)}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0A9AD9] px-6 font-bold text-white hover:brightness-105"><Phone className="size-5" /> {en ? "Call" : "कॉल करा"}</a>
            <Link href="/branches" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#071C2C]/15 bg-white px-6 font-bold hover:border-[#0A9AD9] hover:text-[#0A9AD9]"><MapPin className="size-5" /> {en ? "Find a store" : "जवळचे दालन पहा"}</Link>
            <Link href="/catch" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#071C2C]/15 bg-white px-6 font-bold hover:border-[#0A9AD9] hover:text-[#0A9AD9]">{en ? "Today's catch" : "आजची आवक"} <ArrowRight className="size-4" /></Link>
          </div>
        </section>

        {page.showFounder && (
          <section className="mt-6 flex flex-col items-center gap-5 rounded-3xl bg-[#071C2C] p-6 text-white sm:flex-row sm:p-8">
            <Image src="/media/founder-owner-square.webp" alt={PLACEHOLDERS.FOUNDER_NAME} width={140} height={140} className="size-32 shrink-0 rounded-full object-cover ring-4 ring-white/15" />
            <div className="text-center sm:text-left">
              <p className="text-2xl font-bold">{en ? PLACEHOLDERS.FOUNDER_NAME : "अमीर नदाफ"}</p>
              <p className="mt-1 font-marathi-body text-white/70">{en ? PLACEHOLDERS.FOUNDER_ROLE_EN : PLACEHOLDERS.FOUNDER_ROLE_MR}</p>
              <p className="mt-2 text-sm text-[#5EEAD4]">{en ? `Started AN Fish World in Karad, ${PLACEHOLDERS.FOUNDING_YEAR}` : `${PLACEHOLDERS.FOUNDING_YEAR} मध्ये कराडमध्ये सुरुवात`}</p>
            </div>
          </section>
        )}

        {page.sections.map((s, i) => (
          <section key={i} className="mt-10">
            <h2 className={`text-2xl font-bold sm:text-3xl ${en ? "font-latin-display" : "font-marathi-display"}`}>{t(s.h)}</h2>
            {s.p?.map((p, k) => <p key={k} className="mt-3 font-marathi-body text-base leading-relaxed text-[#071C2C]/75 sm:text-lg">{t(p)}</p>)}
            {s.bullets && (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {s.bullets.map((b, k) => (
                  <li key={k} className="flex gap-3 rounded-2xl bg-white p-4 font-marathi-body text-[#071C2C]/80 ring-1 ring-[#071C2C]/8"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#0A9AD9]" />{t(b)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {grouped.length > 0 && (
          <section className="mt-12">
            <h2 className={`text-2xl font-bold sm:text-3xl ${en ? "font-latin-display" : "font-marathi-display"}`}>
              {stores.length === 1 ? (en ? "Store address & timings" : "दालनाचा पत्ता व वेळ") : (en ? `Our stores (${stores.length})` : `आमची दालने (${stores.length})`)}
            </h2>
            {grouped.map(({ d, list }) => (
              <div key={d.en} className="mt-5">
                {grouped.length > 1 && <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#071C2C]/50">{en ? (d.en === "Other" ? "Other areas" : `${d.en} district`) : d.mr}</h3>}
                <ul className="grid gap-3 sm:grid-cols-2">
                  {list.map((b) => (
                    <li key={b.slug} className="rounded-2xl bg-white p-5 ring-1 ring-[#071C2C]/8">
                      <Link href={`/branches/${b.slug}`} className="!min-h-0 text-lg font-bold hover:text-[#0A9AD9]">{storeName(b)}</Link>
                      <p className="mt-2 flex gap-2 font-marathi-body text-sm text-[#071C2C]/70"><MapPin className="mt-0.5 size-4 shrink-0 text-[#0A9AD9]" />{en ? b.addressEn : b.addressMr}</p>
                      <p className="mt-1.5 flex gap-2 font-marathi-body text-sm text-[#071C2C]/70"><Clock className="mt-0.5 size-4 shrink-0 text-[#0A9AD9]" />{en ? b.hoursEn : b.hoursMr}</p>
                      <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold text-[#071C2C]/80 hover:text-[#0A9AD9]"><Phone className="mt-0.5 size-4 shrink-0 text-[#0A9AD9]" />{b.phone}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {species.length > 0 && (
          <section className="mt-12">
            <h2 className={`text-2xl font-bold sm:text-3xl ${en ? "font-latin-display" : "font-marathi-display"}`}>{en ? "Fish you can buy" : "मिळणारे मासे"}</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {species.map((sp) => (
                <li key={sp.slug}>
                  <Link href={`/catch/${sp.slug}`} className="block !min-h-0 rounded-2xl bg-white p-4 ring-1 ring-[#071C2C]/8 transition hover:ring-[#0A9AD9]">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold">{en ? sp.nameEn : sp.nameMr}</p>
                      {(() => {
                        const av = availabilityText(pricing, sp.slug, locale);
                        return av ? (
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-bold ${av.ok ? "bg-emerald-50 text-emerald-700" : "bg-[#071C2C]/8 text-[#071C2C]/60"}`}>{av.text}</span>
                        ) : null;
                      })()}
                    </div>
                    <p className="text-[0.8125rem] text-[#071C2C]/55">{en ? sp.nameMr : sp.nameEn}</p>
                    <p className="mt-1 text-sm font-bold text-[#0A9AD9]">{priceText(pricing, sp.slug, locale).text}</p>
                    <p className="mt-2 line-clamp-2 font-marathi-body text-sm text-[#071C2C]/70">{sp.tasteNote}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="mt-12">
            <h2 className={`text-2xl font-bold sm:text-3xl ${en ? "font-latin-display" : "font-marathi-display"}`}>{en ? "Frequently asked questions" : "नेहमीचे प्रश्न"}</h2>
            <div className="mt-5 space-y-3">
              {faqs.map((f, i) => (
                <details key={i} open={i === 0} className="group rounded-2xl bg-white p-5 ring-1 ring-[#071C2C]/8">
                  <summary className="cursor-pointer list-none font-bold">{f.q}</summary>
                  <p className="mt-2 font-marathi-body text-[#071C2C]/75">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <nav aria-label={en ? "More guides" : "आणखी माहिती"} className="mt-14 border-t border-[#071C2C]/10 pt-8">
          <h2 className="text-lg font-bold">{en ? "More about AN Fish World" : "ए एन फिश वर्ल्डबद्दल आणखी"}</h2>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {related.map((p) => (
              <li key={p.slug}><Link href={`/${p.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 font-marathi-body text-sm ring-1 ring-[#071C2C]/10 hover:text-[#0A9AD9] hover:ring-[#0A9AD9]">{t(p.h1)}</Link></li>
            ))}
          </ul>
        </nav>
      </article>
    </div>
  );
}

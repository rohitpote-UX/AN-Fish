import React from "react";
import type { Branch } from "@/types";
import { ArrowRight, Clock, MapPin, Navigation, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";

/** "ए एन फिश वर्ल्ड — पाटण (म्हावशी दालन)" → "पाटण (म्हावशी दालन)" — the brand is already in the page header. */
export const shortBranchName = (name: string) => name.replace(/^(ए एन फिश वर्ल्ड|AN Fish World)\s*[—–-]\s*/i, "");

export function BranchDetailCard({ branch, locale }: { branch: Branch; locale: string }) {
  const L = (mr: string, en: string, hi: string) => (locale === "en" ? en : locale === "hi" ? hi : mr);
  const en = locale === "en";
  const name = shortBranchName(en ? branch.nameEn : branch.nameMr);
  const isHq = branch.type === "hq";
  const isPort = branch.type === "port";

  return (
    <article
      className={`group relative flex h-full flex-col rounded-2xl border p-4 transition-all duration-300 hover:border-[#0A9AD9]/70 motion-safe:hover:-translate-y-0.5 sm:p-5 ${
        isHq ? "border-[#0A9AD9]/50 bg-gradient-to-br from-[#0A9AD9]/20 to-[#063A63]/30" : "border-white/10 bg-white/[0.045]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-marathi-display text-lg font-bold !leading-snug text-white sm:text-xl">
          <Link href={`/branches/${branch.slug}`} className="!min-h-0 transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-[#6EC6F0]">
            {name}
          </Link>
        </h3>
        {(isHq || isPort || branch.districtMr) && <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none ${isHq ? "bg-[#0A9AD9] text-white" : "bg-white/10 text-[#E9F7FF]/80"}`}>
          {isHq ? L("मुख्य दालन", "Flagship", "मुख्य शाखा") : isPort ? L("बंदर केंद्र", "Port centre", "बंदरगाह केंद्र") : en ? branch.districtEn : branch.districtMr}
        </span>}
      </div>

      <div className="mt-2.5 flex-1 space-y-1.5 text-[0.9375rem] leading-snug text-[#E9F7FF]/75">
        {branch.addressMr && <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#6EC6F0]" aria-hidden="true" />
          <span>{en ? branch.addressEn : branch.addressMr}</span>
        </p>}
        {branch.hoursMr && <p className="flex items-start gap-2">
          <Clock className="mt-0.5 size-4 shrink-0 text-[#6EC6F0]" aria-hidden="true" />
          <span>{en ? branch.hoursEn : branch.hoursMr}</span>
        </p>}
      </div>

      {/* sits above the full-card link */}
      <div className="relative z-10 mt-4 flex items-center gap-2">
        <a
          href={branch.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0A9AD9] px-4 text-[0.9375rem] font-bold text-white transition-colors hover:bg-[#6EC6F0] hover:text-[#02111F]"
        >
          <Navigation className="size-4" aria-hidden="true" />
          {L("रस्ता पहा", "Directions", "रास्ता देखें")}
        </a>
        <a
          href={`tel:${branch.phone.replace(/[^0-9+]/g, "")}`}
          className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 text-[0.9375rem] font-bold text-white transition-colors hover:bg-white/15"
        >
          <Phone className="size-4 text-[#6EC6F0]" aria-hidden="true" />
          {L("कॉल करा", "Call", "कॉल करें")}
        </a>
        <ArrowRight className="pointer-events-none hidden size-5 text-white/35 transition-all group-hover:translate-x-0.5 group-hover:text-[#6EC6F0] sm:block" aria-hidden="true" />
      </div>
    </article>
  );
}

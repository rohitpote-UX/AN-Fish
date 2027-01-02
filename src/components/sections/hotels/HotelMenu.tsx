"use client";

import { useState } from "react";
import { digits, pick, type MenuGroup, type MenuSection, type Tri } from "@/data/hotels";

const GROUPS: { id: MenuGroup | "all"; label: Tri }[] = [
  { id: "all", label: { mr: "सर्व", en: "All", hi: "सभी" } },
  { id: "fish", label: { mr: "मासे", en: "Fish", hi: "मछली" } },
  { id: "thali", label: { mr: "थाळी", en: "Thali", hi: "थाली" } },
  { id: "chicken", label: { mr: "चिकन", en: "Chicken", hi: "चिकन" } },
  { id: "rice", label: { mr: "बिर्याणी व राईस", en: "Biryani & Rice", hi: "बिरयानी व राइस" } },
  { id: "veg", label: { mr: "व्हेज", en: "Veg", hi: "वेज" } },
  { id: "roti", label: { mr: "रोटी", en: "Breads", hi: "रोटी" } },
];

export function HotelMenu({ menu, locale }: { menu: MenuSection[]; locale: string }) {
  const [group, setGroup] = useState<MenuGroup | "all">("all");
  const shown = menu.filter((s) => group === "all" || s.group === group);
  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={pick({ mr: "मेनू प्रकार", en: "Menu type", hi: "मेनू प्रकार" }, locale)}>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={group === g.id}
            onClick={() => setGroup(g.id)}
            className={`min-h-[46px] shrink-0 cursor-pointer rounded-full px-5 text-[1rem] font-bold transition-colors ${group === g.id ? "bg-[#0F4A33] text-white" : "border border-[#0F4A33]/25 bg-white text-[#0F4A33] hover:border-[#0F4A33]"}`}
          >
            {pick(g.label, locale)}
          </button>
        ))}
      </div>
      <div className={`mt-6 gap-6 ${shown.length > 1 ? "lg:columns-2" : "max-w-2xl"}`}>
        {shown.map((s) => (
          <section key={s.id} className="mb-6 break-inside-avoid rounded-2xl bg-white p-5 sm:p-7">
            <h3 className="flex items-center gap-3 border-b-2 border-[#E0B252] pb-3 font-marathi-display text-[1.4rem] font-black leading-tight text-[#0F4A33]">
              <FoodMark veg={s.veg} locale={locale} />
              {pick(s.title, locale)}
            </h3>
            <ul>
              {s.dishes.map((x) => (
                <li key={x.name.en} className="flex items-baseline gap-3 border-b border-[#14231C]/10 py-3 last:border-0 last:pb-0">
                  <span className="min-w-0 flex-1 text-[1.05rem] font-semibold leading-snug">{pick(x.name, locale)}</span>
                  <span className="shrink-0 whitespace-nowrap text-[1.05rem] font-extrabold tabular-nums text-[#A3271E]">
                    {x.price.map((p) => `₹${digits(p, locale)}`).join(" / ")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Green / red food mark, as printed on Indian menus. */
function FoodMark({ veg, locale }: { veg: boolean; locale: string }) {
  const c = veg ? "#12803C" : "#C02A1E";
  return (
    <span role="img" aria-label={veg ? pick({ mr: "व्हेज", en: "Veg", hi: "वेज" }, locale) : pick({ mr: "नॉन-व्हेज", en: "Non-veg", hi: "नॉन-वेज" }, locale)} className="grid size-5 shrink-0 place-items-center rounded-[4px] border-2" style={{ borderColor: c }}>
      <span className="size-2 rounded-full" style={{ backgroundColor: c }} />
    </span>
  );
}

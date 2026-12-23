import type { CutType } from "@/types";

/** Pick the right string for the current locale (mr default). */
export const pickLang = (locale: string, mr: string, en: string, hi: string) =>
  locale === "en" ? en : locale === "hi" ? hi : mr;

/** Human labels for the cut keys stored in `@/data/species` (never show raw keys like "wholeCleaned"). */
const CUT_LABELS: Record<CutType, { mr: string; en: string; hi: string }> = {
  fry: { mr: "तवा फ्राय", en: "Tawa fry slices", hi: "तवा फ्राई" },
  curry: { mr: "कालवण कट", en: "Curry cut", hi: "करी कट" },
  wholeCleaned: { mr: "पूर्ण साफ", en: "Whole, cleaned", hi: "पूरी साफ" },
  fillet: { mr: "फिलेट", en: "Fillet", hi: "फिले" },
  boneless: { mr: "बोनलेस तुकडे", en: "Boneless pieces", hi: "बोनलेस टुकड़े" },
};

export function cutLabel(cut: CutType, locale: string): string {
  const l = CUT_LABELS[cut];
  if (!l) return cut;
  return pickLang(locale, l.mr, l.en, l.hi);
}

export function cutsLine(cuts: CutType[] | undefined, locale: string): string {
  return (cuts ?? []).map((c) => cutLabel(c, locale)).join(" · ");
}

export type FishCategory = "sea" | "river" | "shellfish";

const CATEGORY_LABELS: Record<FishCategory | "all", { mr: string; en: string; hi: string }> = {
  all: { mr: "सर्व", en: "All", hi: "सभी" },
  sea: { mr: "सागरी", en: "Sea fish", hi: "समुद्री" },
  river: { mr: "गोड्या पाण्यातील", en: "Freshwater", hi: "मीठे पानी की" },
  shellfish: { mr: "कोळंबी व खेकडे", en: "Prawns & crabs", hi: "झींगा व केकड़े" },
};

export function categoryLabel(cat: FishCategory | "all", locale: string): string {
  const l = CATEGORY_LABELS[cat];
  return pickLang(locale, l.mr, l.en, l.hi);
}

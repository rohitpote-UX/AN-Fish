/** Shared (client + server) types and labels for live website prices. */
export type SitePrice = { price: number | null; available: boolean };
export type SitePricing = {
  /** Head office switch «वेबसाइटवर भाव दाखवा». */
  show: boolean;
  /** Time the prices were last updated today (HH:MM, IST), if any. */
  updatedAt: string | null;
  /** slug → today's price (main branch first) and whether any branch has it today. Missing slug = not entered today. */
  bySlug: Record<string, SitePrice>;
};

export const EMPTY_PRICING: SitePricing = { show: false, updatedAt: null, bySlug: {} };

type Lang = "mr" | "en" | "hi" | string;
const L = (lang: Lang, mr: string, en: string, hi: string) => (lang === "en" ? en : lang === "hi" ? hi : mr);

/**
 * What to print where a fish price goes.
 *  - prices hidden by head office → "भाव दालनात विचारा"
 *  - shown but not entered today  → "आजचा भाव लवकरच"
 *  - shown and entered            → "₹980 / kg"
 */
export function priceText(p: SitePricing | null | undefined, slug: string, lang: Lang): { text: string; live: boolean; available: boolean | null } {
  const sp = p?.bySlug[slug];
  if (!p || !p.show) return { text: L(lang, "भाव दालनात विचारा", "Ask price at store", "भाव दुकान में पूछें"), live: false, available: sp ? sp.available : null };
  if (!sp || !sp.price) return { text: L(lang, "आजचा भाव लवकरच", "Today's price soon", "आज का भाव जल्द"), live: false, available: sp ? sp.available : null };
  return { text: `₹${sp.price.toLocaleString("en-IN")} / kg`, live: true, available: sp.available };
}

/** "आज उपलब्ध" / "आज संपले" / null (not entered today). */
export function availabilityText(p: SitePricing | null | undefined, slug: string, lang: Lang): { text: string; ok: boolean } | null {
  const sp = p?.bySlug[slug];
  if (!sp) return null;
  return sp.available ? { text: L(lang, "आज उपलब्ध", "Available today", "आज उपलब्ध"), ok: true } : { text: L(lang, "आज संपले", "Sold out today", "आज खत्म"), ok: false };
}

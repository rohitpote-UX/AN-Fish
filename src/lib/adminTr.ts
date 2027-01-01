import { EN } from "@/lib/adminDict";

export type AdminLang = "mr" | "en";
export const ADMIN_LANG_COOKIE = "anfish_admin_lang";

export type Tr = {
  /** Marathi text in, text in the chosen language out. {0}, {1}… are filled from the extra arguments. */
  (s: string, ...args: unknown[]): string;
  /** Anything that is not text comes back unchanged. */
  <T>(s: T): T;
};

const DEVA = /[\u0900-\u097F]/;
const fill = (s: string, args: unknown[]) => (args.length ? s.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? "")) : s);

/** Marathi → English names that live in the database (fish, categories, branches). */
export type Names = Record<string, string>;

// Sentences already filled in (older notes in the database, report rows) are matched against the {0} entries, most specific first.
let patterns: { re: RegExp; en: string }[] | null = null;
const getPatterns = () =>
  (patterns ??= Object.entries(EN)
    .filter(([k]) => k.includes("{0}") && DEVA.test(k))
    .sort((a, b) => b[0].replace(/\{\d+\}/g, "").length - a[0].replace(/\{\d+\}/g, "").length)
    .map(([k, en]) => ({ en, re: new RegExp("^" + k.split(/\{\d+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.*?)") + "$", "s") })));

function english(names: Names): Tr {
  const seen = new Map<string, string>();
  // Texts put together from known parts: "रोजकीर्द (Day Book)", "रोख — मुख्य दालन", "पगार: …", one item per line.
  const joined = (s: string): string => {
    for (const sep of [" — ", " · ", ": "]) if (s.includes(sep)) return s.split(sep).map(toEn).join(sep);
    const items = s.split(", ").map((x) => /^(.+?) ([\d.]+ ?kg( @₹[\d.]+)?)$/.exec(x));
    if (items.every(Boolean)) return items.map((m) => `${toEn(m![1])} ${m![2]}`).join(", ");
    const cut = /^([\d.]+ kg) \((.+)\)$/.exec(s);
    if (cut) return `${cut[1]} (${toEn(cut[2])})`;
    const sign = /^([+−-] )(.+)$/.exec(s);
    if (sign) return sign[1] + toEn(sign[2]);
    const m = /^(.+) \(([\x20-\x7E₹]+)\)$/.exec(s);
    if (!m) return s;
    const a = toEn(m[1]);
    return DEVA.test(a) ? s : a.toLowerCase() === m[2].toLowerCase() ? a : `${a} (${m[2]})`;
  };
  const toEn = (s: string): string => {
    if (!DEVA.test(s)) return s;
    const hit = names[s] ?? EN[s] ?? names[s.trim()] ?? EN[s.trim()] ?? seen.get(s);
    if (hit !== undefined) return hit;
    // One item per line, or a list of known names: each part on its own.
    if (s.includes("\n")) return s.split("\n").map(toEn).join("\n");
    if (s.includes(", ")) {
      const list = s.split(", ").map(toEn).join(", ");
      if (!DEVA.test(list)) return list;
    }
    let out = s; // no translation: keep the Marathi text
    for (const p of getPatterns()) {
      const m = p.re.exec(s);
      if (m) { out = fill(p.en, m.slice(1).map(toEn)); break; }
    }
    const t = s.trim();
    if (out === s) out = t !== s ? s.replace(t, () => toEn(t)) : joined(s);
    if (seen.size > 2000) seen.clear();
    seen.set(s, out);
    return out;
  };
  return ((s: unknown, ...args: unknown[]) =>
    typeof s !== "string" ? s : args.length ? fill(EN[s] ?? s, args.map((a) => (typeof a === "string" ? toEn(a) : a))) : toEn(s)) as Tr;
}

const marathi = ((s: unknown, ...args: unknown[]) => (typeof s === "string" ? fill(s, args) : s)) as Tr;

export const trFor = (lang: AdminLang, names: Names = {}): Tr => (lang === "en" ? english(names) : marathi);

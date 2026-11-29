/**
 * The one and only bill layout, described once as a list of lines and rendered two ways:
 *  - drawBill(): a canvas image at the printer's resolution (203 dpi: 384 dots for 58 mm, 576 for 80 mm).
 *    Used for the on-screen preview, the browser print, and Bluetooth printing of Marathi bills.
 *  - billEscText(): plain ESC/POS text in the printer's own font — English bills only (the printers have no
 *    Devanagari font). Only ~1 KB of data, so it prints almost instantly.
 * Style: simple and clean — thin double / dashed rules, regular text, bold only for the name, headings, TOTAL and thanks.
 */
import type { BillData } from "@/lib/pos";

export type BillLang = "mr" | "en" | "both";
export type PrintOpts = {
  paperMm: 58 | 80; billLang: BillLang; headerExtra?: string; billAddress?: string; footerText?: string; footerEn?: string;
  marginTop: number; marginBottom: number; // mm
};

/** Print options from a branch's saved settings. */
export const optsFrom = (s: { paperMm: 58 | 80; billLang: PrintOpts["billLang"]; headerExtra: string; billAddress?: string; footerText: string; footerEn: string; marginTop: number; marginBottom: number }): PrintOpts => ({
  paperMm: s.paperMm, billLang: s.billLang, headerExtra: s.headerExtra, billAddress: s.billAddress, footerText: s.footerText, footerEn: s.footerEn, marginTop: s.marginTop, marginBottom: s.marginBottom,
});

export const DOTS_PER_MM = 8; // 203 dpi
export const paperDots = (mm: 58 | 80) => (mm === 58 ? 384 : 576);
/** Characters per line in the printer's normal font (Font A). */
const charsPerLine = (mm: 58 | 80) => (mm === 58 ? 32 : 48);
/** Column widths in characters: item | qty | amount (the rate is printed under the item name). */
const COLS: Record<58 | 80, number[]> = { 58: [16, 6, 10], 80: [27, 9, 12] };

const T = {
  bill: ["बिल क्र.", "Bill"], cashier: ["कॅशियर", "Cashier"], customer: ["ग्राहक", "Customer"], phone: ["फोन", "Ph"],
  item: ["माल", "ITEM"], qty: ["वजन", "QTY"], amount: ["रक्कम", "AMT"],
  items: ["माल", "Items"], totalQty: ["वजन", "Qty"], subtotal: ["एकूण", "Subtotal"], discount: ["सूट", "Discount"],
  total: ["एकूण देय", "TOTAL"], paid: ["पेमेंट", "Paid"], cash: ["रोख", "Cash"], upi: ["UPI", "UPI"], other: ["इतर", "Other"],
  void: ["रद्द केलेले बिल", "CANCELLED BILL"],
} as const;
type Key = keyof typeof T;
const CUT_EN: Record<string, string> = { "अख्खा स्वच्छ": "Whole, cleaned", "तवा फ्राय कट": "Tawa fry cut", "कालवण कट": "Curry cut", "बोनलेस फिलेट": "Boneless fillet" };

/* ---------- the layout, as lines ---------- */
type Size = "sm" | "md" | "xl";
type Line =
  | { t: "text"; s: string; align?: "left" | "center" | "right"; bold?: boolean; size?: Size }
  | { t: "pair"; a: string; b: string; bold?: boolean; size?: Size }
  | { t: "cols"; c: [string, string, string]; bold?: boolean; size?: Size; sub?: string[] } // sub: extra lines under the item
  | { t: "rule"; style: "dash" | "double" }
  | { t: "gap"; mm: number };

const money = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rate = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
/** "मलकापूर, पुणे-बंगलोर हायवे, …, कराड" → "मलकापूर, कराड" (first and last part only). */
export const shortAddress = (a: string) => {
  const p = a.split(",").map((x) => x.trim()).filter(Boolean);
  return p.length > 2 ? `${p[0]}, ${p[p.length - 1]}` : p.join(", ");
};
const kg = (q: number) => q.toFixed(3).replace(/\.?0+$/, "");
const time12 = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
export const billCode = (b: BillData) => `BILL-${b.day.slice(2, 4)}${b.day.slice(5, 7)}${b.day.slice(8, 10)}-${String(b.billNo).padStart(4, "0")}`;

function layout(bill: BillData, o: PrintOpts, rs: string): Line[] {
  const lang = o.billLang;
  const L = (k: Key) => (lang === "mr" ? T[k][0] : lang === "en" ? T[k][1] : `${T[k][0]}/${T[k][1]}`);
  const out: Line[] = [{ t: "gap", mm: o.marginTop }];

  // shop
  out.push({ t: "text", s: "AN FISH WORLD", align: "center", bold: true, size: "xl" });
  if (lang !== "en") out.push({ t: "text", s: "ए एन फिश वर्ल्ड", align: "center" });
  out.push({ t: "text", s: lang === "en" ? bill.branchNameEn ?? bill.branchName : bill.branchName, align: "center" });
  if (lang === "both" && bill.branchNameEn) out.push({ t: "text", s: bill.branchNameEn, align: "center", size: "sm" });
  const full = lang === "en" ? bill.branchAddressEn ?? bill.branchAddress : bill.branchAddress;
  const addr = o.billAddress?.trim() || (full ? shortAddress(full) : "");
  if (addr) out.push({ t: "text", s: addr, align: "center", size: "sm" });
  if (bill.branchPhone) out.push({ t: "text", s: `${L("phone")}: +${bill.branchPhone}`, align: "center", size: "sm" });
  if (o.headerExtra) out.push({ t: "text", s: o.headerExtra, align: "center", size: "sm" });

  // bill info
  out.push({ t: "gap", mm: 1.5 }, { t: "rule", style: "double" });
  out.push({ t: "text", s: `${L("bill")}: ${billCode(bill)}` });
  out.push({ t: "text", s: `${bill.day.split("-").reverse().join("/")} ${time12(bill.time)}` });
  if (bill.cashier) out.push({ t: "text", s: `${L("cashier")}: ${bill.cashier}`, size: "sm" });
  if (bill.customerName || bill.customerPhone) out.push({ t: "text", s: `${L("customer")}: ${[bill.customerName, bill.customerPhone].filter(Boolean).join(" ")}`, size: "sm" });
  if (bill.isVoid) out.push({ t: "text", s: `*** ${L("void")} ***`, align: "center", bold: true });

  // items
  out.push({ t: "rule", style: "dash" });
  if (lang === "both") {
    out.push({ t: "cols", c: [T.item[0], T.qty[0], T.amount[0]], bold: true, size: "sm" });
    out.push({ t: "cols", c: [T.item[1], T.qty[1], T.amount[1]], bold: true, size: "sm" });
  } else {
    const i = lang === "mr" ? 0 : 1;
    out.push({ t: "cols", c: [T.item[i], T.qty[i], T.amount[i]], bold: true });
  }
  out.push({ t: "rule", style: "dash" });
  for (const it of bill.items) {
    const name = lang === "en" ? it.nameEn ?? it.name : it.name;
    const sub: string[] = [];
    if (lang === "both" && it.nameEn) sub.push(it.nameEn);
    sub.push(`${rs}${rate(it.rate)}/kg`);
    if (it.cut) sub.push(lang === "mr" ? it.cut : lang === "en" ? CUT_EN[it.cut] ?? it.cut : CUT_EN[it.cut] ? `${it.cut} / ${CUT_EN[it.cut]}` : it.cut);
    out.push({ t: "cols", c: [name, kg(it.qty), money(it.amount)], sub });
  }
  out.push({ t: "rule", style: "dash" });
  const totalKg = bill.items.reduce((a, i) => a + i.qty, 0);
  out.push({ t: "pair", a: `${L("items")}: ${bill.items.length}`, b: `${L("totalQty")}: ${kg(totalKg)} kg` });
  out.push({ t: "rule", style: "dash" });
  out.push({ t: "pair", a: L("subtotal"), b: money(bill.subtotal) });
  if (bill.discount > 0) out.push({ t: "pair", a: L("discount"), b: `- ${money(bill.discount)}` });

  // total
  out.push({ t: "rule", style: "double" });
  out.push({ t: "pair", a: lang === "mr" ? T.total[0] : "TOTAL", b: `${rs}${money(bill.total)}`, bold: true, size: "xl" });
  out.push({ t: "rule", style: "double" });
  if (bill.paid && !bill.isVoid) {
    const m = (k: "cash" | "upi" | "other") => (lang === "mr" ? T[k][0] : T[k][1]);
    const how = bill.mode === "split" ? `${m("cash")} ${rs}${money(bill.cash)} + ${m("upi")} ${rs}${money(bill.upi)}`
      : bill.mode === "cash" || bill.mode === "upi" || bill.mode === "other" ? m(bill.mode) : "";
    if (how) out.push({ t: "text", s: `${L("paid")}: ${how}`, size: "sm" });
  }

  // thanks
  out.push({ t: "gap", mm: 2 });
  if (lang !== "en") out.push({ t: "text", s: o.footerText || "धन्यवाद! पुन्हा भेट द्या.", align: "center", bold: true });
  if (lang !== "mr") out.push({ t: "text", s: o.footerEn || "Thank you! Visit again.", align: "center", bold: true });
  out.push({ t: "gap", mm: 1 }, { t: "text", s: "ABnexa.in 9689030301", align: "center", size: "sm" });
  out.push({ t: "gap", mm: o.marginBottom });
  return out;
}

/* ---------- 1) canvas image ---------- */
export function drawBill(bill: BillData, o: PrintOpts): HTMLCanvasElement {
  const W = paperDots(o.paperMm);
  const k = o.paperMm === 58 ? 1 : 1.3;
  const P = Math.round(6 * k);
  const inner = W - P * 2;
  const mono = o.billLang === "en"; // English looks like the printer's own font, same as the fast text print
  const FAMILY = mono ? "'Courier New', ui-monospace, Menlo, monospace" : "'Baloo 2', 'Noto Sans Devanagari', system-ui, sans-serif";
  const PX: Record<Size, number> = mono ? { sm: 19, md: 21, xl: 30 } : { sm: 18, md: 21, xl: 30 };
  const px = (s: Size = "md") => Math.round(PX[s] * k);
  const font = (s: Size = "md", bold = false) => `${bold ? 700 : mono ? 400 : 500} ${px(s)}px ${FAMILY}`;
  const lh = (s: Size = "md") => Math.round(px(s) * 1.45);
  const asc = (s: Size = "md") => Math.round(px(s) * 1.05);
  const total = COLS[o.paperMm].reduce((a, b) => a + b, 0);
  const edge = (n: number) => P + Math.round((COLS[o.paperMm].slice(0, n).reduce((a, b) => a + b, 0) / total) * inner);

  const wrap = (c: CanvasRenderingContext2D, s: string, max: number) => {
    const out: string[] = []; let cur = "";
    for (const w of s.split(/\s+/)) { const t = cur ? `${cur} ${w}` : w; if (c.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur);
    return out.length ? out : [""];
  };

  const draw = (c: CanvasRenderingContext2D, ln: Line, y: number): number => {
    switch (ln.t) {
      case "gap": return Math.round(ln.mm * DOTS_PER_MM);
      case "rule":
        if (ln.style === "dash") { for (let x = P; x < W - P; x += Math.round(10 * k)) c.fillRect(x, y + 7, Math.round(6 * k), 2); return 16; }
        c.fillRect(P, y + 6, inner, 2); c.fillRect(P, y + 11, inner, 2); return 20;
      case "text": {
        c.font = font(ln.size, ln.bold); c.textAlign = ln.align ?? "left";
        const x = ln.align === "center" ? W / 2 : ln.align === "right" ? W - P : P;
        const lines = wrap(c, ln.s, inner);
        lines.forEach((l, i) => c.fillText(l, x, y + i * lh(ln.size) + asc(ln.size)));
        return lines.length * lh(ln.size);
      }
      case "pair": {
        c.font = font(ln.size, ln.bold);
        const fits = c.measureText(ln.a).width + c.measureText(ln.b).width + 12 <= inner;
        c.textAlign = "left"; c.fillText(ln.a, P, y + asc(ln.size));
        const yb = fits ? y : y + lh(ln.size);
        c.textAlign = "right"; c.fillText(ln.b, W - P, yb + asc(ln.size));
        return (fits ? 1 : 2) * lh(ln.size) + (ln.size === "xl" ? 4 : 0);
      }
      case "cols": {
        c.font = font(ln.size, ln.bold);
        const nameW = edge(1) - P - Math.round(6 * k);
        const names = wrap(c, ln.c[0], nameW);
        c.textAlign = "left"; names.forEach((l, i) => c.fillText(l, P, y + i * lh(ln.size) + asc(ln.size)));
        c.textAlign = "right";
        c.fillText(ln.c[1], edge(2), y + asc(ln.size)); c.fillText(ln.c[2], W - P, y + asc(ln.size));
        let h = names.length * lh(ln.size);
        for (const s of ln.sub ?? []) {
          c.font = font("sm"); c.textAlign = "left";
          const ls = wrap(c, s, inner - Math.round(14 * k));
          ls.forEach((l, i) => c.fillText(l, P + Math.round(14 * k), y + h + i * lh("sm") + asc("sm")));
          h += ls.length * lh("sm");
        }
        return h + 4;
      }
    }
  };

  const lines = layout(bill, o, "₹");
  const scratch = document.createElement("canvas").getContext("2d")!;
  let h = 0; for (const ln of lines) h += draw(scratch, ln, h);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = Math.max(1, Math.ceil(h));
  const c = cv.getContext("2d")!;
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, cv.height); c.fillStyle = "#000";
  let y = 0; for (const ln of lines) y += draw(c, ln, y);
  return cv;
}

/* ---------- 2) ESC/POS text (English only, very fast) ---------- */
export function billEscText(bill: BillData, o: PrintOpts): Uint8Array {
  const N = charsPerLine(o.paperMm);
  const out: number[] = [0x1b, 0x40, 0x1b, 0x74, 0x00]; // init, PC437
  const ascii = (s: string) => s.replace(/₹/g, "Rs.").replace(/[—–]/g, "-").replace(/[^\x20-\x7e]/g, "");
  const put = (s: string) => { for (const ch of ascii(s)) out.push(ch.charCodeAt(0)); out.push(0x0a); };
  /** big: double width + height; tall: double height only (keeps the full line width). */
  const style = (bold = false, big = false, align: "left" | "center" | "right" = "left", tall = false) => {
    out.push(0x1b, 0x45, bold ? 1 : 0, 0x1d, 0x21, big ? 0x11 : tall ? 0x01 : 0x00, 0x1b, 0x61, align === "center" ? 1 : align === "right" ? 2 : 0);
  };
  const wrap = (s: string, w: number) => {
    const res: string[] = []; let cur = "";
    for (const word of ascii(s).split(/\s+/)) {
      for (let wd = word; wd.length; ) {
        const piece = wd.slice(0, w); wd = wd.slice(w);
        const t = cur ? `${cur} ${piece}` : piece;
        if (t.length > w && cur) { res.push(cur); cur = piece; } else cur = t;
      }
    }
    if (cur) res.push(cur);
    return res.length ? res : [""];
  };
  const pad = (s: string, w: number, right = false) => (right ? ascii(s).padStart(w) : ascii(s).padEnd(w)).slice(0, w);

  for (const ln of layout(bill, o, "Rs.")) {
    switch (ln.t) {
      case "gap": { let d = Math.round(ln.mm * DOTS_PER_MM); while (d > 0) { out.push(0x1b, 0x4a, Math.min(255, d)); d -= 255; } break; }
      case "rule": style(); put((ln.style === "dash" ? "-" : "=").repeat(N)); break;
      case "text": { const big = ln.size === "xl"; style(ln.bold, big, ln.align); for (const l of wrap(ln.s, big ? N / 2 : N)) put(l); break; }
      case "pair": {
        const a = ascii(ln.a), b = ascii(ln.b);
        const big = ln.size === "xl" && a.length + b.length + 1 <= N / 2, tall = ln.size === "xl" && !big;
        const w = big ? N / 2 : N; style(ln.bold, big, "left", tall);
        if (a.length + b.length + 1 <= w) put(a + b.padStart(w - a.length)); else { put(a); put(b.padStart(w)); }
        break;
      }
      case "cols": {
        style(ln.bold); const [w0, w1, w2] = COLS[o.paperMm];
        const names = wrap(ln.c[0], w0 - 1);
        put(pad(names[0], w0) + pad(ln.c[1], w1, true) + pad(ln.c[2], w2, true));
        for (const n of names.slice(1)) put(n);
        style(); for (const s of ln.sub ?? []) for (const l of wrap(s, N - 2)) put(`  ${l}`);
        break;
      }
    }
  }
  style();
  return new Uint8Array(out);
}

/** Wait for the bill font so the first bill isn't drawn with a fallback font. */
export async function billFontReady() {
  try { await Promise.all([document.fonts.load(`500 20px 'Baloo 2'`), document.fonts.load(`700 20px 'Baloo 2'`)]); } catch {}
}

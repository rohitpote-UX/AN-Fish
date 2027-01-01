/** WhatsApp salary / advance slip for a staff payment (used on the server and in the browser). */
export type Kind = "salary" | "advance" | "bonus";
export const KIND_LABEL: Record<Kind, string> = { salary: "पगार", advance: "उचल", bonus: "बोनस" };
export const MODE_LABEL = { cash: "रोख", upi: "UPI", bank: "बँक" } as const;
export const monthMr = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("mr-IN", { month: "long", year: "numeric" });
export const monthName = (ym: string, lang: "mr" | "en") => (lang === "mr" ? monthMr(ym) : new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" }));
export const waLink = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length >= 10 ? `https://wa.me/${d.length === 10 ? `91${d}` : d}?text=${encodeURIComponent(text)}` : null;
};
export function slipText(o: { name: string; kind: Kind; amount: number; recovered?: number; forMonth?: string | null; day: string; mode: keyof typeof MODE_LABEL; branch: string; advanceLeft?: number }) {
  const date = o.day.split("-").reverse().join("/");
  const lines = [`नमस्कार ${o.name},`, ""];
  if (o.kind === "salary") {
    lines.push(`${o.forMonth ? `${monthMr(o.forMonth)} महिन्याचा ` : ""}पगार ₹${o.amount.toLocaleString("en-IN")} (${MODE_LABEL[o.mode]}) दिला.`);
    if (o.recovered && o.recovered > 0) lines.push(`उचल कपात: ₹${o.recovered.toLocaleString("en-IN")}`);
  } else lines.push(`${KIND_LABEL[o.kind]} ₹${o.amount.toLocaleString("en-IN")} (${MODE_LABEL[o.mode]}) दिली.`);
  if (o.advanceLeft !== undefined && o.advanceLeft > 0) lines.push(`एकूण उचल बाकी: ₹${Math.round(o.advanceLeft).toLocaleString("en-IN")}`);
  lines.push(`दिनांक: ${date}`, "", `— AN Fish World, ${o.branch}`);
  return lines.join("\n");
}


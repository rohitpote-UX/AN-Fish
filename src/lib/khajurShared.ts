/** Khajur (dates) — labels and WhatsApp texts used by the website and the admin (safe for browser and server). */
export type KhajurStatus = "new" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";
export const K_STATUS: Record<KhajurStatus, { t: string; cls: string }> = {
  new: { t: "नवीन", cls: "bg-sky-100 text-sky-800" },
  confirmed: { t: "कन्फर्म", cls: "bg-violet-100 text-violet-800" },
  out_for_delivery: { t: "डिलिव्हरीसाठी निघाली", cls: "bg-amber-100 text-amber-800" },
  delivered: { t: "पोहोचली", cls: "bg-emerald-100 text-emerald-700" },
  cancelled: { t: "रद्द", cls: "bg-red-100 text-red-700" },
};
export const K_NEXT: Partial<Record<KhajurStatus, { to: KhajurStatus; label: string }>> = {
  new: { to: "confirmed", label: "ऑर्डर कन्फर्म करा" },
  confirmed: { to: "out_for_delivery", label: "डिलिव्हरीसाठी पाठवा" },
  out_for_delivery: { to: "delivered", label: "पोहोचली" },
};
export const K_PAY: Record<string, string> = { cod: "कॅश ऑन डिलिव्हरी", upi: "UPI", cash: "रोख" };

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const waUrl = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}?text=${encodeURIComponent(text)}`;
};

/** Message the shop sends the customer at each step. */
export function customerMessage(o: { id: number; name: string; total: number; status: KhajurStatus; items?: string }) {
  const head = `नमस्कार ${o.name},`;
  const tail = "\n\n— AN Fish World (खजूर)";
  switch (o.status) {
    case "confirmed": return `${head}\nतुमची खजूर ऑर्डर #${o.id} कन्फर्म झाली आहे ✅${o.items ? `\n${o.items}` : ""}\nएकूण: ${inr(o.total)}\nलवकरच घरपोच डिलिव्हरी होईल.${tail}`;
    case "out_for_delivery": return `${head}\nतुमची ऑर्डर #${o.id} डिलिव्हरीसाठी निघाली आहे 🛵\nएकूण: ${inr(o.total)} — कृपया पेमेंट तयार ठेवा.${tail}`;
    case "delivered": return `${head}\nतुमची ऑर्डर #${o.id} पोहोचली. धन्यवाद! 🙏\nपुन्हा ऑर्डर करा.${tail}`;
    case "cancelled": return `${head}\nक्षमस्व, तुमची ऑर्डर #${o.id} रद्द करावी लागली. अधिक माहितीसाठी संपर्क करा.${tail}`;
    default: return `${head}\nतुमची ऑर्डर #${o.id} मिळाली आहे.${tail}`;
  }
}

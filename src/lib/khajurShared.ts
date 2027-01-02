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
export function customerMessage(o: { id: number; name: string; total: number; status: KhajurStatus; items?: string; due?: number; /** tracking page */ link?: string }) {
  const track = o.link ? `\nऑर्डर कुठे आहे ते पाहा: ${o.link}` : "";
  const head = `नमस्कार ${o.name},`;
  const tail = "\n\n— AN Fish World (खजूर)";
  switch (o.status) {
    case "confirmed": return `${head}\nतुमची खजूर ऑर्डर #${o.id} कन्फर्म झाली आहे ✅${o.items ? `\n${o.items}` : ""}\nएकूण: ${inr(o.total)}\nलवकरच घरपोच डिलिव्हरी होईल.${track}${tail}`;
    case "out_for_delivery": return `${head}\nतुमची ऑर्डर #${o.id} डिलिव्हरीसाठी निघाली आहे 🛵\nएकूण: ${inr(o.total)}${(o.due ?? 0) > 0 ? ` — बाकी ${inr(o.due!)}, कृपया पेमेंट तयार ठेवा.` : " — पेमेंट मिळाले आहे ✅"}${track}${tail}`;
    case "delivered": return `${head}\nतुमची ऑर्डर #${o.id} पोहोचली. धन्यवाद! 🙏\nपुन्हा ऑर्डर करा.${tail}`;
    case "cancelled": return `${head}\nक्षमस्व, तुमची ऑर्डर #${o.id} रद्द करावी लागली. अधिक माहितीसाठी संपर्क करा.${tail}`;
    default: return `${head}\nतुमची ऑर्डर #${o.id} मिळाली आहे.${tail}`;
  }
}

export const PINCODE = /^[1-9][0-9]{5}$/;
export const UPI_ID = /^[a-zA-Z0-9._-]{2,200}@[a-zA-Z][a-zA-Z0-9.]{1,60}$/;

/** Orders are prepaid. Only the older cash-on-delivery orders may move on before the money is in. */
export const mustPayFirst = (o: { payMode: string; total: number; paid: number }) => o.payMode !== "cod" && o.paid < o.total - 0.01;

/** Opens the customer's UPI app with the amount filled in. */
export const upiUrl = (o: { upiId: string; upiName: string; amount: number; id: number }) =>
  `upi://pay?pa=${encodeURIComponent(o.upiId).replace("%40", "@")}${o.upiName ? `&pn=${encodeURIComponent(o.upiName)}` : ""}&am=${o.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Khajur order ${o.id}`)}`;

/** Message asking the customer to pay before the order is confirmed. */
export function paymentRequestMessage(o: { id: number; name: string; due: number; upiId: string; upiName: string }) {
  return `नमस्कार ${o.name},\nतुमची खजूर ऑर्डर #${o.id} मिळाली आहे.\nभरायची रक्कम: ${inr(o.due)}${o.upiId ? `\nUPI ID: ${o.upiId}${o.upiName ? ` (${o.upiName})` : ""}` : ""}\nपेमेंट झाल्यावर स्क्रीनशॉट पाठवा. पैसे मिळाल्यावर ऑर्डर कन्फर्म होईल.\n\n— AN Fish World (खजूर)`;
}

/** Shadowfax status codes worth their own words; anything else is shown as Shadowfax writes it. */
export const SFX_TEXT: Record<string, { t: string; bad?: boolean }> = {
  new: { t: "बुकिंग झाले, पार्सल उचलायचे आहे" }, assigned_for_pickup: { t: "पार्सल उचलायला येत आहेत" }, assigned_for_seller_pickup: { t: "पार्सल उचलायला येत आहेत" },
  picked: { t: "पार्सल उचलले" }, recd_at_fwd_hub: { t: "वाटेत आहे" }, assigned_for_delivery: { t: "डिलिव्हरीसाठी निघाली" }, ofd: { t: "डिलिव्हरीसाठी निघाली" }, delivered: { t: "पोहोचली" },
  cid: { t: "ग्राहकाने दुसरी तारीख मागितली", bad: true }, nc: { t: "ग्राहकाशी संपर्क झाला नाही", bad: true }, na: { t: "डिलिव्हरीचा प्रयत्न झाला नाही", bad: true }, on_hold: { t: "डिलिव्हरी थांबली आहे", bad: true },
  reopen_ndr: { t: "पुन्हा डिलिव्हरीचा प्रयत्न होणार" }, cancelled_by_customer: { t: "Shadowfax बुकिंग रद्द झाले", bad: true },
  rts: { t: "पार्सल परत येत आहे", bad: true }, rto: { t: "पार्सल परत येत आहे", bad: true }, rts_d: { t: "पार्सल परत आले", bad: true }, rto_d: { t: "पार्सल परत आले", bad: true }, lost: { t: "पार्सल हरवले", bad: true },
  unsure: { t: "Shadowfax कडून उत्तर आले नाही, पुन्हा पाठवा", bad: true },
};

export function trackingMessage(o: { id: number; name: string; awb: string; url: string | null; link: string }) {
  return `नमस्कार ${o.name},\nतुमची खजूर ऑर्डर #${o.id} Shadowfax कुरिअरने पाठवत आहोत.\nट्रॅकिंग (AWB) नंबर: ${o.awb}\nऑर्डर कुठे आहे ते पाहा: ${o.link}${o.url ? `\nShadowfax: ${o.url}` : ""}\n\n— AN Fish World (खजूर)`;
}

/** What the customer's tracking page shows. */
export type TrackStep = "received" | "paid" | "confirmed" | "picked" | "transit" | "ofd" | "delivered";
export type TrackIssue = "cancelled" | "unpaid" | "contact" | "date" | "delayed" | "returning";
export function trackView(o: { status: KhajurStatus; payMode: string; total: number; paid: number; courier: boolean; sfxStatus: string | null }): { steps: TrackStep[]; at: number; issue: TrackIssue | null } {
  const x = o.sfxStatus ?? "";
  // older cash-on-delivery orders have no "paid first" step; without a courier the shop delivers itself
  const steps: TrackStep[] = ["received", ...(o.payMode === "cod" ? [] : ["paid" as const]), "confirmed", ...(o.courier ? (["picked", "transit"] as const) : []), "ofd", "delivered"];
  const unpaid = mustPayFirst(o);
  let now: TrackStep = unpaid || o.payMode === "cod" ? "received" : "paid";
  if (o.status === "confirmed") now = "confirmed";
  if (o.status === "out_for_delivery") now = !o.courier || ["ofd", "assigned_for_delivery", "nc", "cid", "na"].includes(x) ? "ofd" : x === "picked" ? "picked" : "transit";
  if (o.status === "delivered") now = "delivered";
  const issue: TrackIssue | null = o.status === "cancelled" ? "cancelled" : o.status === "delivered" ? null
    : ["rts", "rto", "rts_d", "rto_d", "lost", "cancelled_by_customer"].includes(x) ? "returning"
    : x === "nc" ? "contact" : x === "cid" ? "date" : ["na", "on_hold"].includes(x) ? "delayed"
    : o.status === "new" && unpaid ? "unpaid" : null;
  return { steps, at: steps.indexOf(now), issue };
}

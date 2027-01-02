import "server-only";

/**
 * Shadowfax Forward Logistics API (https://developer.shadowfax.in/docs/forward-logistics/quickstart).
 * The token lives only in the server's environment. Without it every function says "not available" and the shop works as before.
 */
const base = () => (process.env.SHADOWFAX_BASE_URL ?? "").replace(/\/+$/, "");
const token = () => process.env.SHADOWFAX_API_TOKEN ?? "";
export const sfxOn = () => !!base() && !!token();
/** Staging: bookings are only for testing, nobody comes to pick up. Anything but "production" counts as a test. */
export const sfxTest = () => process.env.SHADOWFAX_ENV !== "production";

type Json = Record<string, unknown>;
/** status 0 = no answer (network / timeout), so we do not know whether Shadowfax acted on it. */
async function call(method: "GET" | "POST", path: string, body?: unknown, ms = 15000): Promise<{ status: number; json: Json | unknown[] | null }> {
  try {
    const r = await fetch(base() + path, {
      method, cache: "no-store", signal: AbortSignal.timeout(ms),
      headers: { Authorization: `Token ${token()}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, json: await r.json().catch(() => null) };
  } catch { return { status: 0, json: null }; }
}
const obj = (x: unknown): Json => (x && typeof x === "object" && !Array.isArray(x) ? (x as Json) : {});

/* ------------------------------------------------------------------ pincodes */
type Service = "customer_delivery" | "seller_pickup" | "seller_delivery" | "warehouse_pickup" | "warehouse_return";
const TIER: Record<Service, string> = { customer_delivery: "regular", seller_pickup: "marketplace", seller_delivery: "rts", warehouse_pickup: "dc_pickup", warehouse_return: "rto" };
const cache = new Map<string, { ok: boolean; t: number }>();

/** true / false = Shadowfax's answer; null = could not be asked. */
async function covers(service: Service, pincode: string): Promise<boolean | null> {
  if (!sfxOn()) return null;
  const k = `${service}:${pincode}`, c = cache.get(k);
  if (c && Date.now() - c.t < 6 * 3600_000) return c.ok;
  const r = await call("GET", `/v1/clients/serviceability/?service=${service}&pincodes=${pincode}`, undefined, 6000);
  if (r.status !== 200 || !Array.isArray(r.json)) return null;
  const row = r.json.map(obj).find((x) => String(x.code) === pincode);
  const ok = Array.isArray(row?.services) && row.services.some((s) => String(s).toLowerCase() === TIER[service]);
  if (cache.size > 5000) cache.clear();
  cache.set(k, { ok, t: Date.now() });
  return ok;
}

/** Can we deliver to this customer? Staging knows only a few pincodes, so its "no" is never shown to customers. */
export const deliversTo = async (pincode: string): Promise<boolean | null> => (sfxTest() ? null : covers("customer_delivery", pincode));

export type PickupType = "warehouse" | "seller";
/** Which kind of pickup Shadowfax offers from the shop's pincode: both collecting and returning must be covered. */
export async function pickupTypeFor(pincode: string): Promise<PickupType | "none" | null> {
  const [wp, wr, sp, sd] = await Promise.all([covers("warehouse_pickup", pincode), covers("warehouse_return", pincode), covers("seller_pickup", pincode), covers("seller_delivery", pincode)]);
  if (wp && wr) return "warehouse";
  if (sp && sd) return "seller";
  return [wp, wr, sp, sd].includes(null) ? null : "none";
}

/* ------------------------------------------------------------------ orders */
export type Pickup = { type: PickupType; name: string; contact: string; address: string; city: string; pincode: string };
export type Booking = {
  ref: string; value: number; weightG: number; pickup: Pickup;
  customer: { name: string; phone: string; address: string; city: string; pincode: string };
  items: { id: number; name: string; price: number; qty: number }[];
};
export type Result = { ok: true; awb: string } | { ok: false; /** no clear answer: it may have been booked */ unsure: boolean; error: string };

const errText = (e: unknown): string => {
  if (typeof e === "string") return e;
  if (Array.isArray(e)) return e.map(errText).join(", ");
  if (e && typeof e === "object") return Object.entries(e).map(([k, v]) => `${k}: ${errText(v)}`).join("; ");
  return "";
};

export async function placeShipment(b: Booking): Promise<Result> {
  const p = b.pickup;
  const place = { name: p.name, contact: p.contact, address_line_1: p.address, city: p.city, pincode: Number(p.pincode) };
  const body = {
    order_details: { client_order_id: b.ref, product_value: b.value, payment_mode: "prepaid", cod_amount: 0, actual_weight: b.weightG, order_service: "Regular" },
    customer_details: { name: b.customer.name.slice(0, 100), contact: b.customer.phone, address_line_1: b.customer.address, city: b.customer.city.slice(0, 50), pincode: Number(b.customer.pincode) },
    pickup_details: { pickup_type: p.type, ...place },
    return_details: { return_type: p.type === "seller" ? "seller" : "origin", ...place },
    product_details: b.items.map((i) => ({ sku_name: i.name, sku_id: `KH-${i.id}`, price: i.price, category: "Food", additional_details: { quantity: i.qty } })),
  };
  // Shadowfax recognises the same reference for 5 minutes and answers with the first AWB, so one repeat is safe.
  for (let n = 0; n < 2; n++) {
    const r = await call("POST", "/v3/clients/orders/", body);
    const j = obj(r.json);
    if (j.message === "Success") {
      const awb = String(obj(j.data).awb_number ?? "");
      if (awb) return { ok: true, awb };
    }
    if (j.AWB && j.COID === b.ref) return { ok: true, awb: String(j.AWB) };
    if (r.status === 0 || r.status >= 500 || (r.status === 200 && j.message !== "Failure")) continue;
    return { ok: false, unsure: false, error: (errText(j.errors) || errText(j.message) || `HTTP ${r.status}`).slice(0, 300) };
  }
  return { ok: false, unsure: true, error: "" };
}

/** `id` = AWB or our own reference. "unknown" = Shadowfax has no such order. */
export async function cancelShipment(id: string, why: string): Promise<"ok" | "unknown" | { error: string }> {
  const r = await call("POST", "/v3/clients/orders/cancel/", { request_id: id, cancel_remarks: why.slice(0, 200) || "Cancelled by shop" });
  const j = obj(r.json), msg = errText(j.responseMsg) || errText(j.message);
  if (r.status === 200 && Number(j.responseCode ?? 200) === 200) return "ok";
  if (r.status === 400 && /invalid|not found|does not exist/i.test(msg)) return "unknown";
  return { error: msg || (r.status ? `HTTP ${r.status}` : "") };
}

export async function trackShipment(awb: string): Promise<{ status: string; text: string; url: string | null } | null> {
  const r = await call("GET", `/v4/clients/orders/${encodeURIComponent(awb)}/track/`);
  const d = obj(obj(r.json).order_details);
  if (r.status !== 200 || !d.status) return null;
  const url = typeof d.customer_track_url === "string" && /^https:\/\//.test(d.customer_track_url) ? d.customer_track_url.slice(0, 300) : null;
  return { status: String(d.status).slice(0, 60), text: String(d.status_display ?? d.status).slice(0, 160), url };
}

export async function labelUrl(awb: string): Promise<string | null> {
  const r = await call("POST", "/client/generate_label/", { awb_number: awb, file_type: "pdf" });
  const u = obj(obj(r.json).data).label_url;
  return typeof u === "string" && /^https:\/\//.test(u) ? u : null;
}

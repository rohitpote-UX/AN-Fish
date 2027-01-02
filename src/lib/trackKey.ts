import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_URL } from "@/lib/schema";

/** Secret part of the tracking link we send on WhatsApp: opens one order without typing the mobile number. */
export function trackKey(id: number, phone: string): string {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 32) return "";
  return createHmac("sha256", s).update(`khajur-track:${id}:${phone}`).digest("base64url").slice(0, 20);
}
export function trackKeyOk(id: number, phone: string, key: string): boolean {
  const want = Buffer.from(trackKey(id, phone)), got = Buffer.from(key);
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got);
}
export const trackPath = (id: number, phone: string) => { const k = trackKey(id, phone); return `/khajur/track?o=${id}${k ? `&k=${k}` : ""}`; };
export const trackLink = (id: number, phone: string) => `${SITE_URL}/mr${trackPath(id, phone)}`;

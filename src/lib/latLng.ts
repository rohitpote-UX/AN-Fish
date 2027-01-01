export type LatLng = { lat: number; lng: number };

const valid = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/** Form fields → coordinates. Both empty = no location; one missing or out of range = "bad". */
export function readLatLng(lat?: string, lng?: string): LatLng | null | "bad" {
  if (!lat && !lng) return null;
  if (!lat || !lng) return "bad";
  const p = { lat: Number(lat), lng: Number(lng) };
  return valid(p.lat, p.lng) ? p : "bad";
}

/** Reads "17.2894, 74.1829" or a full Google Maps link. Returns null for ordinary search text. */
export function parseLocationText(text: string): LatLng | null {
  let t = text.trim();
  try { t = decodeURIComponent(t); } catch { /* keep as typed */ }
  const N = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const m =
    t.match(new RegExp(`^\\(?${N}\\s*,\\s*${N}\\)?$`)) ||
    (/^https?:\/\//i.test(t)
      ? t.match(new RegExp(`!3d${N}!4d${N}`)) || t.match(new RegExp(`[?&](?:q|query|ll|destination)=${N},[\\s+]*${N}`)) || t.match(new RegExp(`@${N},${N}`))
      : null);
  if (!m) return null;
  const p = { lat: Number(m[1]), lng: Number(m[2]) };
  return valid(p.lat, p.lng) ? p : null;
}

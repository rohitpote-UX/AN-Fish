import { NextRequest, NextResponse } from "next/server";
import { PINCODE } from "@/lib/khajurShared";
import { deliversTo } from "@/lib/shadowfax";

const hits = new Map<string, { n: number; t: number }>();

/** Does the courier deliver to this pincode? ok: true / false, or null when it could not be checked. */
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown", now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 60_000) { if (h.n >= 20) return NextResponse.json({ ok: null }, { status: 429 }); h.n++; } else { if (hits.size > 5000) hits.clear(); hits.set(ip, { n: 1, t: now }); }
  const pin = req.nextUrl.searchParams.get("pin") ?? "";
  if (!PINCODE.test(pin)) return NextResponse.json({ ok: false }, { status: 400 });
  return NextResponse.json({ ok: await deliversTo(pin) });
}

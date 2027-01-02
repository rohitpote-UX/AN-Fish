import { timingSafeEqual } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { syncOrder } from "@/lib/khajurCourier";

/**
 * Shadowfax calls this when a parcel changes state. Set the same secret in Shadowfax 360 (Authorization header) and in
 * SHADOWFAX_WEBHOOK_TOKEN. The message is only a hint: the real status is then read from Shadowfax itself, so
 * late, repeated or out-of-order calls do no harm.
 */
export async function POST(req: NextRequest) {
  const want = process.env.SHADOWFAX_WEBHOOK_TOKEN ?? "";
  if (want.length < 16) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const got = Buffer.from((req.headers.get("authorization") ?? "").replace(/^(Token|Bearer)\s+/i, "")), w = Buffer.from(want);
  if (got.length !== w.length || !timingSafeEqual(got, w)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { awb_number?: unknown } | null;
  const awb = typeof body?.awb_number === "string" ? body.awb_number.slice(0, 30) : "";
  if (awb) after(async () => {
    try {
      const [r] = await db().query<RowDataPacket[]>("SELECT id FROM khajur_orders WHERE sfx_awb=? LIMIT 1", [awb]);
      if (r[0]) await syncOrder(Number(r[0].id));
    } catch { /* the admin page checks again on its own */ }
  });
  return NextResponse.json({ ok: true });
}

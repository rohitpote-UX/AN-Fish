import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { requireSuper } from "@/lib/adminAuth";
import { labelUrl } from "@/lib/shadowfax";

/** Opens the printable Shadowfax label of an order (possible until the parcel is picked up). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSuper();
  const id = Number((await params).id);
  const [r] = Number.isInteger(id) ? await db().query<RowDataPacket[]>("SELECT sfx_awb FROM khajur_orders WHERE id=?", [id]) : [[] as RowDataPacket[]];
  const url = r[0]?.sfx_awb ? await labelUrl(String(r[0].sfx_awb)) : null;
  return url ? NextResponse.redirect(url) : new NextResponse("Shadowfax लेबल मिळाले नाही. पार्सल उचलल्यानंतर लेबल काढता येत नाही.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

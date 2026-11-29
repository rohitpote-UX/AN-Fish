import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/** Khajur product photo stored in the database; the versioned URL ("3-lq3k9x") is cached for a year. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const id = Number((await params).key.split("-")[0]);
  if (!Number.isInteger(id) || id <= 0) return new Response("Not found", { status: 404 });
  const [r] = await db().query<RowDataPacket[]>("SELECT mime, data FROM khajur_images WHERE product_id=?", [id]);
  if (!r[0]) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(r[0].data as Buffer), { headers: { "Content-Type": String(r[0].mime), "Cache-Control": "public, max-age=31536000, immutable" } });
}

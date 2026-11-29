import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

/**
 * Fish photo stored in the database. The URL carries a version ("12-lq3k9x"), so a new upload gets a
 * new URL and every copy can be cached for a year.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const id = Number((await params).key.split("-")[0]);
  if (!Number.isInteger(id) || id <= 0) return new Response("Not found", { status: 404 });
  const [r] = await db().query<RowDataPacket[]>("SELECT mime, data FROM fish_images WHERE fish_id=?", [id]);
  if (!r[0]) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(r[0].data as Buffer), {
    headers: { "Content-Type": String(r[0].mime), "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

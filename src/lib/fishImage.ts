import "server-only";
import { db } from "@/lib/db";

const OK_TYPES = ["image/webp", "image/jpeg", "image/png"];
export const MAX_IMAGE_BYTES = 1_500_000;

/** Checks an uploaded fish photo; returns an error (Marathi) or null. */
export function checkFishImage(f: unknown): string | null {
  if (!(f instanceof File) || f.size === 0) return "फोटो निवडा";
  if (!OK_TYPES.includes(f.type)) return "फक्त JPG / PNG / WEBP फोटो चालतो";
  if (f.size > MAX_IMAGE_BYTES) return "फोटो खूप मोठा आहे (1.5 MB पेक्षा कमी हवा)";
  return null;
}

/** Saves the photo for a fish (one per fish, shared by all branches) and points the fish at its new, versioned URL. */
export async function storeFishImage(fishId: number, f: File, uid: number): Promise<string> {
  const data = Buffer.from(await f.arrayBuffer());
  await db().query(
    "INSERT INTO fish_images (fish_id, mime, data, updated_by) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE mime=VALUES(mime), data=VALUES(data), updated_by=VALUES(updated_by)",
    [fishId, f.type, data, uid]);
  const url = `/api/fish-image/${fishId}-${Date.now().toString(36)}`;
  await db().query("UPDATE fish_items SET image_url=? WHERE id=?", [url, fishId]);
  return url;
}

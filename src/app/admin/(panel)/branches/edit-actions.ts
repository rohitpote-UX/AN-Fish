"use server";

import { getTr } from "@/lib/adminLang";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { widenOpenTime } from "@/lib/branchColumns";
import { readLatLng } from "@/lib/latLng";
import { requireSuper } from "@/lib/adminAuth";

export type EState = { ok?: string; error?: string };

const Schema = z.object({
  name: z.string().trim().min(3).max(160),
  address: z.string().trim().max(400).optional(),
  whatsapp: z.string().trim().regex(/^\d{10,13}$/),
  openTime: z.string().trim().max(120).optional(),
  lat: z.string().trim().optional(),
  lng: z.string().trim().optional(),
});

export async function updateBranchAction(branchId: number, _p: EState, form: FormData): Promise<EState> {
  const tr = await getTr();
  await requireSuper();
  const p = Schema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: tr("नाव (किमान ३ अक्षरे) आणि WhatsApp नंबर (देशकोडासह, फक्त आकडे) तपासा") };
  const loc = readLatLng(p.data.lat, p.data.lng);
  if (loc === "bad") return { error: tr("नकाशावरील लोकेशन चुकीचे आहे, पिन पुन्हा लावा") };
  await widenOpenTime(p.data.openTime);
  await db().query("UPDATE branches SET name=?, address=?, whatsapp=?, open_time=?, lat=?, lng=? WHERE id=?", [p.data.name, p.data.address || null, p.data.whatsapp, p.data.openTime || null, loc?.lat ?? null, loc?.lng ?? null, branchId]);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout"); // the public website shows this store's name, address, timings and pin
  return { ok: tr("शाखेची माहिती सेव्ह झाली") };
}

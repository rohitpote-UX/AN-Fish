"use server";

import { getTr } from "@/lib/adminLang";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessBranch, normalizeLoginId, requireSession } from "@/lib/adminAuth";

// Head office may manage the counter logins of any branch; a branch manager only those of their own.
export type CState = { ok?: string; error?: string };

const Create = z.object({
  loginId: z.string().trim().min(5).max(160),
  name: z.string().trim().min(2).max(120).default("Counter"),
  password: z.string().min(8).max(100),
});

export async function createCounterAction(branchId: number, _p: CState, form: FormData): Promise<CState> {
  const tr = await getTr();
  if (!canAccessBranch(await requireSession(), branchId)) return { error: tr("या शाखेचे काउंटर लॉगिन बदलण्याची परवानगी नाही") };
  const p = Create.safeParse({ loginId: form.get("loginId"), name: form.get("name") || "Counter", password: form.get("password") });
  if (!p.success) return { error: tr("लॉगिन आयडी (किमान ५ अक्षरे) आणि पासवर्ड (किमान ८ अक्षरे) तपासा") };
  try {
    await db().query("INSERT INTO users (login_id, name, password_hash, role, branch_id) VALUES (?,?,?,'counter',?)", [
      normalizeLoginId(p.data.loginId), p.data.name, await bcrypt.hash(p.data.password, 12), branchId,
    ]);
  } catch (e) {
    return { error: (e as { code?: string }).code === "ER_DUP_ENTRY" ? tr("हा लॉगिन आयडी आधीच वापरात आहे") : tr("लॉगिन तयार होऊ शकले नाही") };
  }
  revalidatePath("/admin", "layout");
  return { ok: tr("काउंटर लॉगिन तयार झाले") };
}

export async function resetCounterPasswordAction(userId: number, branchId: number, _p: CState, form: FormData): Promise<CState> {
  const tr = await getTr();
  if (!canAccessBranch(await requireSession(), branchId)) return { error: tr("या शाखेचे काउंटर लॉगिन बदलण्याची परवानगी नाही") };
  const pw = String(form.get("password") || "");
  if (pw.length < 8 || pw.length > 100) return { error: tr("पासवर्ड किमान ८ अक्षरे असावा") };
  await db().query("UPDATE users SET password_hash=? WHERE id=? AND branch_id=? AND role='counter'", [await bcrypt.hash(pw, 12), userId, branchId]);
  return { ok: tr("पासवर्ड बदलला") };
}

export async function toggleCounterAction(userId: number, branchId: number) {
  if (!canAccessBranch(await requireSession(), branchId)) return;
  await db().query("UPDATE users SET is_active = 1 - is_active WHERE id=? AND branch_id=? AND role='counter'", [userId, branchId]);
  revalidatePath("/admin", "layout");
}

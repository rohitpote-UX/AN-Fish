"use server";

import { getTr } from "@/lib/adminLang";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { adminHref, normalizeLoginId } from "@/lib/adminAuth";

export type LoginState = { error?: string };

// Same message for every failure so attackers can't learn which ids exist.
const FAIL = "लॉगिन आयडी किंवा पासवर्ड चुकीचा आहे";
// Pre-computed hash so response time doesn't reveal whether a user exists.
const DUMMY = "$2b$12$wiQUnQh6dsgjqEBieD7iEOdqVH/ccpQ9eg6zRqEBS2H/PzdBELXyq";

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const tr = await getTr();
  const loginId = normalizeLoginId(String(form.get("loginId") || ""));
  const password = String(form.get("password") || "");
  if (!loginId || !password || password.length > 200) return { error: tr(FAIL) };

  const [rows] = await db().query<RowDataPacket[]>(
    "SELECT u.id, u.password_hash, u.is_active AND COALESCE(b.is_active,1) AS is_active FROM users u LEFT JOIN branches b ON b.id=u.branch_id WHERE u.login_id = ? LIMIT 1",
    [loginId],
  );
  const u = rows[0];
  const ok = await bcrypt.compare(password, u?.password_hash ?? DUMMY);
  if (!u || !ok) return { error: tr(FAIL) };
  if (!u.is_active) return { error: tr("हे खाते बंद केले आहे. कृपया Abnexa शी संपर्क करा.") };

  await createSession(Number(u.id), String(u.password_hash), form.get("remember") === "on");
  redirect(await adminHref("/"));
}

export async function logoutAction() {
  await destroySession();
  redirect(await adminHref("/login"));
}

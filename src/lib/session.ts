import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "anfish_admin";
const MAX_AGE = 60 * 60 * 12; // 12 hours

export type Session = {
  uid: number;
  role: "abnexa" | "super_admin" | "branch_admin" | "counter";
  branchId: number | null;
  name: string;
};

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET missing or too short (min 32 chars)");
  return new TextEncoder().encode(s);
}

const REMEMBER_AGE = 60 * 60 * 24 * 30; // 30 days («मला लक्षात ठेवा»)

/** Changes whenever the password changes, so old logins stop working. Safe to keep in the token: it cannot be turned back into the hash. */
const passwordStamp = (hash: string) => createHash("sha256").update(hash).digest("base64url").slice(0, 22);

export async function createSession(uid: number, passwordHash: string, remember = false) {
  const age = remember ? REMEMBER_AGE : MAX_AGE;
  const token = await new SignJWT({ uid, pw: passwordStamp(passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${age}s`)
    .sign(key());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: age,
  });
}

/**
 * The logged-in user, re-checked against the database once per request: a disabled account, a closed branch or a changed password
 * ends every existing login at once, and role / branch changes apply immediately.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let uid: number, pw: unknown;
  try {
    const { payload } = await jwtVerify(token, key());
    uid = Number(payload.uid); pw = payload.pw;
  } catch {
    return null;
  }
  const [rows] = await db().query<RowDataPacket[]>("SELECT u.id, u.name, u.password_hash, u.role, u.branch_id, u.is_active AND COALESCE(b.is_active,1) AS is_active FROM users u LEFT JOIN branches b ON b.id=u.branch_id WHERE u.id=? LIMIT 1", [uid]);
  const u = rows[0];
  if (!u || !u.is_active || pw !== passwordStamp(String(u.password_hash))) return null;
  return { uid: Number(u.id), role: u.role, branchId: u.branch_id === null ? null : Number(u.branch_id), name: String(u.name) };
});

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

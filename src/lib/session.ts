import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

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

export async function createSession(s: Session, remember = false) {
  const age = remember ? REMEMBER_AGE : MAX_AGE;
  const token = await new SignJWT({ ...s })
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

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

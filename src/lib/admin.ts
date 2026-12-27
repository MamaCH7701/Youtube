import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "gacha_admin";
function signature(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "missing-secret";
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function validPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !password || password.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(password), Buffer.from(expected));
}

export function adminConfigReady() {
  const signingKey = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  return Boolean(process.env.ADMIN_PASSWORD && signingKey);
}

export async function isAdmin() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  const expected = signature(expires);
  if (sig.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

export async function startAdminSession() {
  const expires = String(Date.now() + 1000 * 60 * 60 * 24 * 7);
  (await cookies()).set(cookieName, `${expires}.${signature(expires)}`, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(cookieName);
}

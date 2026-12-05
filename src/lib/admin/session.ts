import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const COOKIE = "smk_admin";
const SESSION_DAYS = 7;

function secret() {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit) return explicit;
  // Derived from the password, so changing the password signs everyone out.
  const password = process.env.ADMIN_PASSWORD;
  return password ? createHash("sha256").update(`smk-admin-session:${password}`).digest("hex") : null;
}

function sign(payload: string, key: string) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  // Hash first so the comparison is constant-time whatever the lengths.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isAdminConfigured() {
  return !!process.env.ADMIN_PASSWORD;
}

export function checkPassword(candidate: string) {
  const password = process.env.ADMIN_PASSWORD;
  return !!password && safeEqual(candidate, password);
}

export async function startSession() {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD is not set.");
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(expires);
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    expires: new Date(expires),
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

/** True when the request carries a valid, unexpired admin session. */
export async function hasSession() {
  const key = secret();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!key || !value) return false;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return false;
  const payload = value.slice(0, dot);
  if (!safeEqual(value.slice(dot + 1), sign(payload, key))) return false;
  // The expiry check reads the clock, which must happen per request, not at prerender.
  await connection();
  return Number(payload) > Date.now();
}

/** Guard for every admin Server Action: never trust the client. */
export async function requireAdmin() {
  if (!(await hasSession())) {
    throw new Error("Your session has expired. Please sign in again.");
  }
}

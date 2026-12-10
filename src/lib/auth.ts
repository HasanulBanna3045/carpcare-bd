import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users, farmerProfiles } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "carpcare-bd-secret-key-change-me-in-production-12345"
);

export const COOKIE_NAME = "carpcare_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface SessionPayload {
  userId: string;
  email?: string | null;
  mobile?: string | null;
}

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/**
 * Decide the cookie's `Secure` / `SameSite` attributes.
 *
 * Why this matters: the app may be opened directly over HTTPS, embedded in a
 * cross-site <iframe> (preview tools often do this), or run locally over
 * plain HTTP during development.
 *
 *  - In a cross-site iframe a `SameSite=Lax` cookie is NOT sent back, so the
 *    user appears logged-out immediately after a successful login.
 *  - `SameSite=None` requires `Secure`, which browsers only accept on HTTPS.
 *
 * So: if the browser is on HTTPS we use `SameSite=None; Secure` (works both
 * in iframes and for direct visits); otherwise we fall back to
 * `SameSite=Lax` (works on plain-HTTP localhost).
 *
 * `httpsHint` is sent by the client (it knows its own `location.protocol`
 * with certainty); we fall back to proxy headers when it is absent.
 */
export async function isSecureContext(httpsHint?: boolean): Promise<boolean> {
  if (typeof httpsHint === "boolean") return httpsHint;
  try {
    const h = await headers();
    const proto =
      h.get("x-forwarded-proto") ||
      h.get("x-forwarded-protocol") ||
      h.get("x-url-scheme");
    if (proto) return proto.split(",")[0].trim() === "https";
    if (h.get("x-forwarded-ssl") === "on") return true;
    const forwarded = h.get("forwarded");
    if (forwarded && /proto=https/i.test(forwarded)) return true;
  } catch {
    /* headers() unavailable — fall through */
  }
  return false;
}

function cookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    path: "/",
    secure,
    sameSite: (secure ? "none" : "lax") as "none" | "lax",
  };
}

export async function createSession(
  payload: SessionPayload,
  httpsHint?: boolean
) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);

  const secure = await isSecureContext(httpsHint);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    ...cookieOptions(secure),
    maxAge: MAX_AGE,
  });
  return token;
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (!payload || typeof (payload as any).userId !== "string") return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Clear the session cookie. We overwrite it with an empty, already-expired
 * value under BOTH attribute combinations so the browser reliably drops it
 * no matter which variant was originally issued.
 */
export async function destroySession() {
  const cookieStore = await cookies();
  for (const secure of [true, false]) {
    cookieStore.set(COOKIE_NAME, "", {
      ...cookieOptions(secure),
      maxAge: 0,
      expires: new Date(0),
    });
  }
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  return userRows[0] || null;
}

export async function getCurrentFarmerProfile() {
  const user = await getCurrentUser();
  if (!user) return null;
  const rows = await db
    .select()
    .from(farmerProfiles)
    .where(eq(farmerProfiles.userId, user.id))
    .limit(1);
  return rows[0] || null;
}

/**
 * CSRF defence. Because the session cookie may be `SameSite=None` (needed for
 * iframe support), we verify that state-changing requests originate from this
 * same site by comparing the Origin header against the request host.
 * Requests with no Origin (e.g. same-origin fetch in some browsers, curl)
 * are allowed; browsers always send Origin on cross-site requests.
 */
export async function assertSameOrigin(): Promise<boolean> {
  try {
    const h = await headers();
    const origin = h.get("origin");
    if (!origin) return true;
    const host = h.get("x-forwarded-host") || h.get("host");
    if (!host) return true;
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      return false;
    }
    return originHost === host;
  } catch {
    return true;
  }
}

/** Unique, human-readable farmer id (CCBD-000001). Retries on collision. */
export async function generateFarmerId(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    // NOTE: use a bracket expression, not "\d"/"\D". Inside a JS template
    // literal an unknown escape like \D collapses to a plain "D", which would
    // silently corrupt the pattern and break the ::int cast.
    const result = await db.execute<{ next: string }>(
      sql`SELECT COALESCE(MAX(substring(farmer_id from '[0-9]+$')::int), 0) + 1 AS next FROM farmer_profiles`
    );
    const next = parseInt(String(result.rows[0]?.next ?? "1"), 10) + attempt;
    const candidate = `CCBD-${String(next).padStart(6, "0")}`;
    const exists = await db
      .select({ id: farmerProfiles.id })
      .from(farmerProfiles)
      .where(eq(farmerProfiles.farmerId, candidate))
      .limit(1);
    if (!exists.length) return candidate;
  }
  return `CCBD-${Date.now().toString().slice(-6)}`;
}

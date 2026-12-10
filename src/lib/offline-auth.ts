"use client";

import { getCache, putCache } from "./offline-db";

/**
 * Offline login.
 *
 * A farmer often works where there is no signal. If they have already signed
 * in online once on this phone, they should still be able to get back into
 * their own data offline — otherwise the app is unusable exactly when they
 * need it most.
 *
 * Security model:
 *  - Password is never stored. After an online login we keep a PBKDF2-verifier
 *    (salt + derived hash) locally, on this device only.
 *  - Offline re-login recomputes the hash and compares. A wrong password
 *    reveals nothing; repeated failures are rate-limited with a delay.
 *  - The verifier itself is useless offline (cannot be reversed).
 *  - On a server confirmation via /api/auth/me the cached profile is trusted;
 *    otherwise logout clears the verifier too, so handing the phone to someone
 *    else never reveals anything.
 */

const PBKDF2_ITERATIONS = 120_000;
const MAX_ATTEMPTS = 5;

export interface OfflineVerifier {
  salt: string; // base64
  hash: string; // base64
}

export interface OfflineSession {
  userId: string;
  mobile?: string | null;
  email?: string | null;
  name?: string | null;
  farmerId?: string | null;
}

/* ---------------- crypto helpers ---------------- */

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function randomSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

async function derive(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return toB64(bits);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------------- storage ---------------- */

function key(uid: string) { return `verifier|${uid}`; }
const SESSION_KEY = "offline-session";
const ATTEMPTS_KEY = "offline-attempts";

export async function saveOfflineVerifier(userId: string, password: string): Promise<void> {
  if (!userId || !password) return;
  try {
    const salt = randomSalt();
    const hash = (await derive(password, salt)) as string;
    await putCache(userId, key(userId), { salt: toB64(salt), hash } as OfflineVerifier);
  } catch { /* WebCrypto may be unavailable */ }
}

async function readVerifier(userId: string): Promise<OfflineVerifier | null> {
  const row = await getCache(userId, key(userId));
  const v = row?.data as OfflineVerifier | undefined;
  return v?.salt && v?.hash ? v : null;
}

export async function clearOfflineVerifier(userId: string): Promise<void> {
  await putCache(userId, key(userId), null).catch(() => {});
}

/* ---------------- offline session ---------------- */

export async function saveOfflineSession(session: OfflineSession): Promise<void> {
  await putCache(session.userId, SESSION_KEY, session);
}

export async function readOfflineSession(): Promise<OfflineSession | null> {
  const uid = getLastUserId();
  if (!uid) return null;
  const row = await getCache(uid, SESSION_KEY);
  return (row?.data as OfflineSession) || null;
}

export function getLastUserId(): string {
  try { return localStorage.getItem("ccbd_last_user") || ""; } catch { return ""; }
}

/* ---------------- verification ---------------- */

export interface OfflineLoginResult {
  ok: boolean;
  locked?: boolean;
  retryAfterSeconds?: number;
  userId?: string;
  error?: string;
}

async function getAttempts(): Promise<{ count: number; lockedUntil: number }> {
  try {
    const row = await getCache(getLastUserId(), ATTEMPTS_KEY);
    const d = row?.data as { count: number; lockedUntil: number } | undefined;
    if (!d) return { count: 0, lockedUntil: 0 };
    return d;
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
}

async function setAttempts(count: number, lockedUntil: number): Promise<void> {
  const uid = getLastUserId();
  if (!uid) return;
  await putCache(uid, ATTEMPTS_KEY, { count, lockedUntil }).catch(() => {});
}

/**
 * Try to sign the farmer back in offline. Requires they have logged in online
 * at least once on this device.
 */
export async function offlineLogin(
  identifier: string,
  password: string
): Promise<OfflineLoginResult> {
  const { count, lockedUntil } = await getAttempts();
  const now = Date.now();
  if (lockedUntil > now) {
    return {
      ok: false,
      locked: true,
      retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000),
    };
  }

  const uid = getLastUserId();
  if (!uid) {
    return { ok: false, error: "এই ফোনে আগে অনলাইনে লগইন করা হয়নি" };
  }

  const verifier = await readVerifier(uid);
  if (!verifier) {
    return { ok: false, error: "অফলাইনে প্রবেশের জন্য আগে অ্যাকাউন্টটি চালু করুন" };
  }

  const session = await readOfflineSession();
  const id = identifier.trim().toLowerCase();
  const matches =
    id === (session?.mobile || "").toLowerCase() ||
    id === (session?.email || "").toLowerCase() ||
    id === (session?.farmerId || "").toLowerCase();

  const hash = (await derive(password, fromB64(verifier.salt))) as string;
  const valid = matches && timingSafeEqual(hash, verifier.hash);

  if (!valid) {
    const nextCount = count + 1;
    let lock = 0;
    if (nextCount >= MAX_ATTEMPTS) lock = now + 60_000; // 1 minute lockout
    await setAttempts(lock ? 0 : nextCount, lock);
    return {
      ok: false,
      locked: !!lock,
      retryAfterSeconds: lock ? 60 : 0,
    };
  }

  await setAttempts(0, 0);
  return { ok: true, userId: uid };
}

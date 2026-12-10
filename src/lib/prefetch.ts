"use client";

import { putCache } from "./offline-db";

/**
 * Warm the offline data cache.
 *
 * Previously each screen only cached the endpoints it happened to call, so a
 * farmer who logged in, looked at the dashboard and then lost signal would
 * find "আমার খামার" empty — the farm/pond data had never been fetched. That
 * made the app look broken offline even though the records existed.
 *
 * So after login (and whenever we are online) we pull every endpoint the app
 * needs offline, including the per-pond record lists, and store them in
 * IndexedDB. Runs in the background; failures are ignored.
 */

const CORE_ENDPOINTS = [
  "/api/auth/me",
  "/api/ponds",
  "/api/farms",
  "/api/species",
  "/api/overview",
  "/api/weather",
  "/api/learning",
  "/api/contacts",
  "/api/notes",
];

/** Record lists are fetched per pond, mirroring how the screens request them. */
const RECORD_TABLES = [
  "water-quality",
  "disease",
  "treatment",
  "economic",
  "biosecurity",
];

let running = false;
let lastRun = 0;

async function cacheUrl(userId: string, url: string): Promise<any | null> {
  try {
    const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    await putCache(userId, url, data);
    return data;
  } catch {
    return null;
  }
}

export interface PrefetchResult {
  ok: boolean;
  cached: number;
}

/**
 * @param force skip the throttle (used right after login)
 */
export async function prefetchForOffline(force = false): Promise<PrefetchResult> {
  if (typeof window === "undefined") return { ok: false, cached: 0 };
  if (!navigator.onLine) return { ok: false, cached: 0 };
  if (running) return { ok: false, cached: 0 };
  // Avoid hammering the server on every navigation.
  if (!force && Date.now() - lastRun < 60_000) return { ok: false, cached: 0 };

  running = true;
  let cached = 0;

  try {
    // Identify the farmer first; the cache is namespaced by user id.
    const meRes = await fetch("/api/auth/me", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!meRes.ok) return { ok: false, cached: 0 };
    const me = await meRes.json();
    const uid = me?.user?.id;
    if (!uid) return { ok: false, cached: 0 };

    localStorage.setItem("ccbd_last_user", uid);
    await putCache(uid, "/api/auth/me", me);
    await putCache(uid, "me", me); // legacy key used by the dashboard
    cached++;

    // Core endpoints in parallel, keyed by URL so we can read /api/ponds back
    // without relying on array positions.
    const rest = CORE_ENDPOINTS.filter((u) => u !== "/api/auth/me");
    const pairs = await Promise.all(
      rest.map(async (u) => [u, await cacheUrl(uid, u)] as const)
    );
    const byUrl = new Map(pairs);
    cached += pairs.filter(([, v]) => v).length;

    // Per-pond data: species list and every record table.
    const ponds: any[] = byUrl.get("/api/ponds")?.ponds || [];

    const perPond: Promise<any>[] = [];
    for (const p of ponds) {
      perPond.push(cacheUrl(uid, `/api/species?pondId=${p.id}`));
      for (const t of RECORD_TABLES) {
        perPond.push(cacheUrl(uid, `/api/records/${t}?pondId=${p.id}`));
      }
    }
    const pondResults = await Promise.all(perPond);
    cached += pondResults.filter(Boolean).length;

    lastRun = Date.now();
    return { ok: true, cached };
  } catch {
    return { ok: false, cached };
  } finally {
    running = false;
  }
}

/** Convenience: run in the background without blocking the caller. */
export function prefetchInBackground(force = false) {
  // A short delay keeps the first paint smooth on slow phones.
  setTimeout(() => {
    prefetchForOffline(force).catch(() => {});
  }, force ? 300 : 1500);
}

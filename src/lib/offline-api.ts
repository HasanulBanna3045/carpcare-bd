"use client";

import {
  getCache,
  getOutbox,
  putCache,
  queueWrite,
  removeFromOutbox,
  updateOutboxItem,
  type OutboxItem,
} from "./offline-db";

/**
 * Offline-first data layer.
 *
 * Reads  : network first, fall back to the cached copy.
 * Writes : try the network; if it fails (or we are offline) queue the write
 *          and show it immediately as "pending sync", so a farmer with no
 *          signal can keep recording all day and nothing is lost.
 */

export const SYNC_EVENT = "ccbd:sync-changed";

export function emitSyncChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }
}

export function currentUserId(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem("ccbd_last_user") || "";
  } catch {
    return "";
  }
}

export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export interface ReadResult<T> {
  data: T | null;
  stale: boolean;
  cachedAt: string | null;
  unauthorized: boolean;
}

/** GET with transparent cache fallback. */
export async function apiGet<T = any>(url: string): Promise<ReadResult<T>> {
  const uid = currentUserId();

  if (!isOffline()) {
    try {
      const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
      if (res.status === 401) {
        return { data: null, stale: false, cachedAt: null, unauthorized: true };
      }
      if (res.ok) {
        const data = (await res.json()) as T;
        if (uid) await putCache(uid, url, data);
        return { data, stale: false, cachedAt: null, unauthorized: false };
      }
    } catch {
      /* fall through to cache */
    }
  }

  const cached = uid ? await getCache(uid, url) : null;
  return {
    data: (cached?.data as T) ?? null,
    stale: !!cached,
    cachedAt: cached?.at ?? null,
    unauthorized: false,
  };
}

export interface WriteResult {
  ok: boolean;
  queued: boolean;
  data?: any;
  error?: string;
}

/**
 * POST/PATCH a record. Queues the write when the network is unavailable.
 *
 * `table` and `display` let the UI show the row straight away, before the
 * server has ever seen it.
 */
export async function apiWrite(opts: {
  url: string;
  method?: string;
  body: any;
  table: string;
  display?: any;
}): Promise<WriteResult> {
  const { url, method = "POST", body, table, display = {} } = opts;
  const uid = currentUserId();

  if (!isOffline()) {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });

      if (res.status === 401) {
        return { ok: false, queued: false, error: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok) return { ok: true, queued: false, data };

      // 4xx means the data itself is wrong — queuing would just fail again.
      if (res.status >= 400 && res.status < 500) {
        return {
          ok: false,
          queued: false,
          error: data?.error || "তথ্য সংরক্ষণ করা যায়নি",
        };
      }
      // 5xx: the server is unwell, so keep the farmer's work safely queued.
    } catch {
      /* network failure — queue below */
    }
  }

  if (!uid) {
    return {
      ok: false,
      queued: false,
      error: "ইন্টারনেট নেই এবং ব্যবহারকারী শনাক্ত করা যায়নি। একবার অনলাইনে লগইন করুন।",
    };
  }

  const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await queueWrite({
    userId: uid,
    url,
    method,
    body,
    table,
    tempId,
    display,
    createdAt: new Date().toISOString(),
  });
  emitSyncChanged();
  return { ok: true, queued: true };
}

/* ------------------------------------------------------------------ */
/* Merging pending writes into list views                              */
/* ------------------------------------------------------------------ */

/**
 * Records API responses all look like `{ records: [{ record, pondName }] }`.
 * Pending writes are rendered in the same shape and flagged `_pending`, so
 * list screens need no special handling beyond showing the badge.
 */
export async function mergePendingRecords(
  table: string,
  serverRecords: any[],
  pondNameById: Map<string, string>
): Promise<any[]> {
  const uid = currentUserId();
  if (!uid) return serverRecords;

  const pending = (await getOutbox(uid)).filter(
    (i) => i.table === table && i.method === "POST"
  );
  if (!pending.length) return serverRecords;

  const rows = pending.map((p) => ({
    record: {
      id: p.tempId,
      ...p.body,
      _pending: true,
      createdAt: p.createdAt,
    },
    pondName: pondNameById.get(p.body?.pondId) || p.display?.pondName || "",
    speciesNameBn: p.display?.speciesNameBn ?? null,
    _pending: true,
  }));

  return [...rows, ...serverRecords];
}

/** Cancel a queued write that has not reached the server yet. */
export async function removePendingByTempId(tempId: string): Promise<boolean> {
  const uid = currentUserId();
  if (!uid) return false;
  const items = await getOutbox(uid);
  const hit = items.find((i) => i.tempId === tempId);
  if (!hit?.id) return false;
  await removeFromOutbox(hit.id);
  emitSyncChanged();
  return true;
}

export async function pendingCount(): Promise<number> {
  const uid = currentUserId();
  if (!uid) return 0;
  return (await getOutbox(uid)).length;
}

/* ------------------------------------------------------------------ */
/* Flushing the outbox                                                 */
/* ------------------------------------------------------------------ */

let flushing = false;

export interface FlushResult {
  sent: number;
  failed: number;
  remaining: number;
}

/** Replay queued writes oldest-first. Safe to call repeatedly. */
export async function flushOutbox(): Promise<FlushResult> {
  const uid = currentUserId();
  if (!uid || flushing || isOffline()) {
    return { sent: 0, failed: 0, remaining: await pendingCount() };
  }

  flushing = true;
  let sent = 0;
  let failed = 0;

  try {
    const items = (await getOutbox(uid)).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );

    for (const item of items) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(item.body),
        });

        if (res.ok) {
          if (item.id) await removeFromOutbox(item.id);
          sent++;
          continue;
        }

        if (res.status === 401) break; // session gone; retry after re-login

        if (res.status >= 400 && res.status < 500) {
          // Permanently rejected — drop it so the queue cannot jam forever.
          const data = await res.json().catch(() => ({}));
          console.warn("Dropping unsyncable record", item.table, data?.error);
          if (item.id) await removeFromOutbox(item.id);
          failed++;
          continue;
        }

        if (item.id) {
          await updateOutboxItem({
            ...item,
            attempts: item.attempts + 1,
            lastError: `HTTP ${res.status}`,
          } as OutboxItem);
        }
        failed++;
      } catch {
        failed++;
        break; // network dropped again — stop and retry later
      }
    }
  } finally {
    flushing = false;
    emitSyncChanged();
  }

  return { sent, failed, remaining: await pendingCount() };
}

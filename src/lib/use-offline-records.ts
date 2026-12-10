"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiWrite, mergePendingRecords } from "./offline-api";

/**
 * Shared data plumbing for the record screens (water quality, disease,
 * biosecurity, economics).
 *
 * Gives every screen the same offline behaviour:
 *  - profile + pond list load from cache when there is no signal,
 *  - the record list shows queued-but-not-yet-uploaded rows,
 *  - saving never fails just because the farmer is offline.
 */
export function useOfflineRecords(table: string) {
  const [me, setMe] = useState<any>(null);
  const [ponds, setPonds] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [pondId, setPondId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const pondNameById = useMemo(
    () => new Map<string, string>(ponds.map((p: any) => [p.id, p.name])),
    [ponds]
  );

  /* ---------------- profile + ponds ---------------- */
  useEffect(() => {
    let alive = true;

    (async () => {
      const [meRes, pondRes] = await Promise.all([
        apiGet<any>("/api/auth/me"),
        apiGet<any>("/api/ponds"),
      ]);
      if (!alive) return;

      // Only redirect when we are genuinely online and genuinely signed out.
      if (meRes.unauthorized && navigator.onLine) {
        window.location.replace("/login");
        return;
      }

      if (meRes.data) {
        setMe(meRes.data);
        const uid = meRes.data?.user?.id;
        if (uid) localStorage.setItem("ccbd_last_user", uid);
      }
      const list = pondRes.data?.ponds || [];
      setPonds(list);
      setOffline(meRes.stale || pondRes.stale);

      const urlPond = new URLSearchParams(window.location.search).get("pondId");
      if (urlPond) setPondId(urlPond);
      else if (list[0]) setPondId(list[0].id);

      setLoading(false);
    })();

    return () => {
      alive = false;
    };
  }, []);

  /* ---------------- records for the selected pond ---------------- */
  const loadRecords = useCallback(
    async (id?: string) => {
      const target = id ?? pondId;
      if (!target) return;
      const res = await apiGet<any>(`/api/records/${table}?pondId=${target}`);
      const server = res.data?.records || [];
      const merged = await mergePendingRecords(table, server, pondNameById);
      setRecords(merged.filter((r: any) => !r.record?.pondId || r.record.pondId === target));
      if (res.stale) setOffline(true);
    },
    [pondId, table, pondNameById]
  );

  useEffect(() => {
    if (pondId) loadRecords(pondId);
  }, [pondId, loadRecords]);

  // Refresh once queued writes reach the server.
  useEffect(() => {
    const onSynced = () => {
      if (pondId) loadRecords(pondId);
    };
    window.addEventListener("ccbd:synced", onSynced);
    window.addEventListener("online", onSynced);
    return () => {
      window.removeEventListener("ccbd:synced", onSynced);
      window.removeEventListener("online", onSynced);
    };
  }, [pondId, loadRecords]);

  /* ---------------- saving ---------------- */
  const saveRecord = useCallback(
    async (body: any, display?: any) => {
      const res = await apiWrite({
        url: `/api/records/${table}`,
        body,
        table,
        display: { pondName: pondNameById.get(body.pondId), ...display },
      });
      if (res.ok) await loadRecords();
      return res;
    },
    [table, pondNameById, loadRecords]
  );

  return {
    me,
    ponds,
    records,
    pondId,
    setPondId,
    loading,
    offline,
    loadRecords,
    saveRecord,
    pondNameById,
  };
}

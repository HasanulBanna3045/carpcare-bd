"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudOff, RefreshCw, CheckCircle2, UploadCloud } from "lucide-react";
import { SYNC_EVENT, flushOutbox, pendingCount } from "@/lib/offline-api";
import { useLang } from "./LanguageProvider";

/**
 * Persistent connection / sync indicator.
 *
 * Farmers often work with no signal, so the app must state plainly that
 * their records are safe on the phone and will upload automatically. The
 * queue is flushed when the connection returns, on an interval, and when
 * the farmer taps "এখনই পাঠান".
 */
export default function SyncProvider() {
  const { t } = useLang();
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  const refreshCount = useCallback(async () => {
    setPending(await pendingCount());
  }, []);

  const doFlush = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    setSyncing(true);
    const res = await flushOutbox();
    setSyncing(false);
    await refreshCount();
    if (res.sent > 0) {
      setJustSynced(true);
      setTimeout(() => setJustSynced(false), 4000);
      // Let open screens reload now that the server has the records.
      window.dispatchEvent(new CustomEvent("ccbd:synced"));
    }
  }, [refreshCount]);

  useEffect(() => {
    setOnline(navigator.onLine);
    refreshCount();

    const goOnline = () => {
      setOnline(true);
      doFlush();
    };
    const goOffline = () => setOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    window.addEventListener(SYNC_EVENT, refreshCount);

    // Catch anything queued in a previous session.
    if (navigator.onLine) doFlush();
    const timer = setInterval(() => {
      if (navigator.onLine) doFlush();
    }, 60000);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener(SYNC_EVENT, refreshCount);
      clearInterval(timer);
    };
  }, [doFlush, refreshCount]);

  const visible = !online || pending > 0 || justSynced;

  /*
   * Reserve space so the fixed banner never sits on top of a button.
   *
   * Uses a CSS custom property rather than writing body.paddingBottom
   * directly: the bottom navigation also reserves space, and setting the
   * padding here would clear the nav's own allowance and leave the last
   * controls unreachable on a phone.
   */
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.style.setProperty(
      "--sync-banner-space",
      visible ? "104px" : "0px"
    );
    return () => {
      document.documentElement.style.setProperty("--sync-banner-space", "0px");
    };
  }, [visible]);

  // Nothing worth saying: online, nothing queued.
  if (!visible) return null;

  if (justSynced && pending === 0) {
    return (
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 px-4 w-full max-w-[520px] pointer-events-none">
        <div className="flex items-center gap-2 rounded-full bg-[var(--leaf)] text-white px-4 py-2.5 text-[16px] font-semibold shadow-lg justify-center">
          <CheckCircle2 size={19} className="shrink-0" />
          {t("allSynced")}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-3 pointer-events-none">
      <div
        className={`mx-auto max-w-[620px] rounded-[var(--r-lg)] shadow-lg pointer-events-auto ${
          online ? "bg-[var(--sky-ink)]" : "bg-[var(--warn)]"
        } text-white`}
      >
        <div className="flex items-start gap-3 p-3.5">
          <span className="shrink-0 mt-0.5">
            {online ? <UploadCloud size={21} /> : <CloudOff size={21} />}
          </span>

          <div className="min-w-0 flex-1 text-[16px] leading-snug">
            {!online && (
              <>
                <div className="font-bold">{t("offlineTitle")}</div>
                <div className="opacity-95">
                  {pending > 0
                    ? `${pending}${t("offlineQueued")}`
                    : t("offlineCanRecord")}
                </div>
              </>
            )}
            {online && pending > 0 && (
              <>
                <div className="font-bold">
                  {syncing ? t("sending") : `${pending}${t("pendingUpload")}`}
                </div>
                <div className="opacity-95">{t("dataSafeOnPhone")}</div>
              </>
            )}
          </div>

          {online && pending > 0 && (
            <button
              onClick={doFlush}
              disabled={syncing}
              className="shrink-0 rounded-[var(--r-sm)] bg-white/20 hover:bg-white/30 px-3 py-2 text-[15px] font-bold flex items-center gap-1.5"
            >
              <RefreshCw size={16} className={syncing ? "spin" : ""} />
              {t("sendNow")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

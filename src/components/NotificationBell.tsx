"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, X, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import type { FarmTask } from "@/lib/farm-health";

const SEEN_KEY = "ccbd_tasks_seen_at";
const NOTIFIED_KEY = "ccbd_last_notified_at";
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Bell + panel listing what the farmer should do now.
 *
 * Reminders are generated from the same task list the dashboard shows, so the
 * two can never disagree. Once every 24 hours we also raise a real OS
 * notification (only if the farmer has granted permission) — the in-app list
 * always works regardless, including offline.
 */
export default function NotificationBell({
  tasks,
  enabled = true,
}: {
  tasks: FarmTask[];
  enabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // Badge: number of tasks not yet acknowledged in this 24h window.
  useEffect(() => {
    if (!tasks.length) {
      setUnseen(0);
      return;
    }
    let seenAt = 0;
    try {
      seenAt = Number(localStorage.getItem(SEEN_KEY) || 0);
    } catch {}
    const fresh = Date.now() - seenAt > DAY_MS;
    setUnseen(fresh ? tasks.length : 0);
  }, [tasks]);

  // Daily OS notification (opt-in, never nags more than once per day).
  useEffect(() => {
    if (!enabled || !tasks.length) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    let last = 0;
    try {
      last = Number(localStorage.getItem(NOTIFIED_KEY) || 0);
    } catch {}
    if (Date.now() - last < DAY_MS) return;

    const lunarAlert = tasks.find((t) => t.id.startsWith("lunar-"));
    const urgent = tasks.filter((t) => t.priority === "urgent").length;

    let title = "CarpCare BD — আজকের করণীয়";
    let body = "";

    if (lunarAlert) {
      title = `CarpCare BD: ${lunarAlert.title}`;
      body = `${lunarAlert.detail}`;
    } else if (urgent > 0) {
      body = `${urgent}টি জরুরি কাজ আছে: ${tasks[0].title}`;
    } else {
      body = `আজকের কাজ: ${tasks.map((t) => t.title).slice(0, 2).join(", ")}`;
    }

    try {
      new Notification(title, {
        body,
        icon: "/icon.svg",
        tag: "ccbd-daily",
      });
      localStorage.setItem(NOTIFIED_KEY, String(Date.now()));
    } catch {
      /* notification can fail silently on some browsers */
    }
  }, [tasks, enabled]);

  // Close on outside click / Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openPanel() {
    setOpen((v) => !v);
    if (!open) {
      try {
        localStorage.setItem(SEEN_KEY, String(Date.now()));
      } catch {}
      setUnseen(0);
    }
  }

  async function askPermission() {
    if (!("Notification" in window)) return;
    try {
      await Notification.requestPermission();
    } catch {}
  }

  const canAsk =
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "default";

  const hasLunarAlert = tasks.some((t) => t.id.startsWith("lunar-"));

  return (
    <div className="relative">
      <button
        onClick={openPanel}
        className={`relative p-3 rounded-[var(--r-md)] bg-white border ${
          hasLunarAlert ? "border-amber-300 ring-2 ring-amber-100" : "border-[var(--border)]"
        } hover:bg-[var(--leaf-softer)] transition`}
        aria-label={`নোটিফিকেশন${unseen ? `, ${unseen}টি নতুন` : ""}${hasLunarAlert ? " (চন্দ্র তিথি সতর্কতা)" : ""}`}
        aria-expanded={open}
      >
        <Bell size={22} className="text-ink-soft" />
        {hasLunarAlert && (
          <span
            className="absolute -top-1 -left-1 text-[13px] leading-none"
            title="চন্দ্র তিথি সতর্কতা"
          >
            🌕
          </span>
        )}
        {unseen > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-[var(--danger)] text-white text-[13px] font-bold grid place-items-center">
            {unseen}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[75] bg-black/30 sm:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {open && (
        <div
          ref={panelRef}
          className="
            fixed inset-x-3 top-[72px] z-[80] card p-0 overflow-hidden fade-up
            sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[380px]
          "
          role="dialog"
          aria-label="আজকের করণীয়"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-soft bg-[var(--leaf-softer)]">
            <div className="font-bold text-[18px] text-leaf-deep">আজকের করণীয়</div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white"
              aria-label="বন্ধ করুন"
            >
              <X size={19} />
            </button>
          </div>

          <div className="max-h-[min(65vh,460px)] overflow-y-auto overscroll-contain">
            {tasks.length === 0 ? (
              <div className="p-6 text-center">
                <CheckCircle2 size={38} className="mx-auto text-success mb-2" />
                <div className="text-[17px] font-semibold text-ink">
                  সব কাজ শেষ!
                </div>
                <div className="text-[15px] text-muted mt-1">
                  আজ আর কিছু বাকি নেই।
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={t.href}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 p-4 hover:bg-[var(--leaf-softer)]"
                    >
                      <span
                        className={`shrink-0 mt-0.5 ${
                          t.id.startsWith("lunar-")
                            ? "text-[20px] leading-none"
                            : t.priority === "urgent"
                            ? "text-danger"
                            : "text-warn"
                        }`}
                      >
                        {t.id.startsWith("lunar-") ? (
                          <span>{t.title.includes("🌑") ? "🌑" : "🌕"}</span>
                        ) : t.priority === "urgent" ? (
                          <AlertTriangle size={20} />
                        ) : (
                          <Clock size={20} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-semibold text-ink break-words">
                          {t.title}
                        </span>
                        <span className="block text-[16px] text-ink-soft leading-snug mt-0.5 break-words">
                          {t.detail}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {canAsk && (
            <button
              onClick={askPermission}
              className="w-full px-4 py-3 text-[16px] font-semibold text-leaf-deep bg-[var(--mint)] border-t border-soft hover:bg-[#dcf0e3]"
            >
              🔔 প্রতিদিন মনে করিয়ে দেওয়ার অনুমতি দিন
            </button>
          )}
        </div>
      )}
    </div>
  );
}

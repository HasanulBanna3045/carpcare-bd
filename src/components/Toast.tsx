"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

export type ToastTone = "success" | "error" | "info";

export interface ToastState {
  message: string;
  tone: ToastTone;
}

/**
 * Tiny toast helper — non-blocking feedback instead of window.alert().
 * Usage:  const { toast, show, Toast } = useToast();  ...  <Toast />
 */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, tone: ToastTone = "success") => {
    setToast({ message, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const Toast = useCallback(() => {
    if (!toast) return null;
    const cls =
      toast.tone === "error"
        ? "bg-[var(--danger)] text-white"
        : toast.tone === "info"
        ? "bg-[var(--sky-ink)] text-white"
        : "bg-[var(--leaf)] text-white";
    const Icon =
      toast.tone === "error" ? AlertCircle : toast.tone === "info" ? Info : CheckCircle2;
    return (
      <div
        className={`toast ${cls} flex items-center gap-2.5`}
        role="status"
        aria-live="polite"
      >
        <Icon size={20} className="shrink-0" />
        <span>{toast.message}</span>
      </div>
    );
  }, [toast]);

  return { toast, show, Toast };
}

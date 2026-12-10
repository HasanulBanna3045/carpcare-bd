"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  icon?: React.ReactNode;
}

/**
 * Accessible replacement for window.confirm().
 * Large touch targets and Bangla labels for farmer-friendly use.
 */
export default function ConfirmDialog({
  open,
  options,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  options: ConfirmOptions;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, busy, onCancel]);

  if (!open) return null;

  const danger = options.tone !== "primary";

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 grid place-items-center p-4"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="card p-6 w-full max-w-sm fade-up"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <div
          className={`w-14 h-14 rounded-[18px] grid place-items-center mb-4 ${
            danger ? "bg-danger-soft text-danger" : "bg-mint text-mint-ink"
          }`}
        >
          {options.icon ?? (danger ? <Trash2 size={26} /> : <AlertTriangle size={26} />)}
        </div>

        <h2 id="confirm-title" className="mb-2">
          {options.title}
        </h2>
        {options.message && (
          <p className="text-[17px] text-ink-soft mb-5">{options.message}</p>
        )}

        <div className="flex gap-3">
          <button
            className="btn btn-secondary flex-1"
            onClick={onCancel}
            disabled={busy}
          >
            {options.cancelLabel ?? "বাতিল"}
          </button>
          <button
            className={`btn flex-1 ${danger ? "btn-danger" : "btn-primary"}`}
            onClick={onConfirm}
            disabled={busy}
            autoFocus
          >
            {busy ? (
              <Loader2 className="spin" size={19} />
            ) : (
              options.confirmLabel ?? "হ্যাঁ"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { t as translate, pick as pickText, type Lang, type TKey } from "@/lib/i18n";

/**
 * App-wide language state.
 *
 * Previously the dictionary existed but nothing read it, so choosing English
 * saved a preference and changed nothing on screen. This provider makes the
 * choice take effect immediately and keeps it in sync across tabs.
 *
 * Order of truth: localStorage (instant, offline-safe) → the signed-in user's
 * saved `language` from /api/auth/me → Bangla.
 */

const STORAGE_KEY = "ccbd_lang";

interface LanguageContextValue {
  lang: Lang;
  /** Translate a dictionary key. */
  t: (key: TKey) => string;
  /** Inline choice when a dictionary entry would be overkill. */
  pick: (bn: string, en: string) => string;
  setLang: (next: Lang) => void;
  isBangla: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStored(): Lang | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "bn" || v === "en" ? v : null;
  } catch {
    return null;
  }
}

export default function LanguageProvider({ children }: { children: ReactNode }) {
  // Start from Bangla so server and first client render agree (no hydration
  // mismatch); the stored preference is applied immediately after mount.
  const [lang, setLangState] = useState<Lang>("bn");

  useEffect(() => {
    const stored = readStored();
    if (stored) setLangState(stored);

    // Fall back to the account's saved language on a fresh device.
    if (!stored) {
      fetch("/api/auth/me", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const fromUser = d?.user?.language;
          if (fromUser === "en" || fromUser === "bn") {
            setLangState(fromUser);
            try {
              localStorage.setItem(STORAGE_KEY, fromUser);
            } catch {
              /* storage optional */
            }
          }
        })
        .catch(() => {});
    }

    // Keep other tabs in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "bn" || e.newValue === "en")) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Keep <html lang> correct for screen readers and font selection.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage optional */
    }
    // Persist to the account in the background; failure is not fatal because
    // the local preference already applied.
    fetch("/api/farmer-profile/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ language: next }),
    }).catch(() => {});
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      t: (key: TKey) => translate(key, lang),
      pick: (bn: string, en: string) => pickText(lang, bn, en),
      setLang,
      isBangla: lang === "bn",
    }),
    [lang, setLang]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Safe fallback so a component used outside the provider still renders.
    return {
      lang: "bn",
      t: (key: TKey) => translate(key, "bn"),
      pick: (bn: string) => bn,
      setLang: () => {},
      isBangla: true,
    };
  }
  return ctx;
}

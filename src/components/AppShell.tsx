"use client";

import { ReactNode, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Waves,
  Bug,
  Droplets,
  ScanLine,
  GraduationCap,
  Wallet,
  ShieldCheck,
  CloudSun,
  Phone,
  Volume2,
  Settings as SettingsIcon,
  Menu,
  X,
  Fish,
  LogOut,
  AlertTriangle,
  Loader2,
  StickyNote,
  Building2,
  Calendar as CalendarIcon,
} from "lucide-react";
import { logout as doLogout } from "@/lib/client-auth";
import { useLang } from "./LanguageProvider";
import BottomNav from "./BottomNav";
import type { TKey } from "@/lib/i18n";
import { getBanglaDate, getMoonPhase } from "@/lib/bangla-calendar";

export interface NavItem {
  href: string;
  /** Dictionary key so the label follows the chosen language. */
  key: TKey;
  icon: any;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/my-farm", key: "myFarm", icon: Waves },
  { href: "/disease", key: "diseaseManagement", icon: Bug },
  { href: "/water-quality", key: "waterQuality", icon: Droplets },
  { href: "/scanner", key: "aiFish", icon: ScanLine },
  { href: "/learning", key: "learning", icon: GraduationCap },
  { href: "/economic", key: "economicLoss", icon: Wallet },
  { href: "/biosecurity", key: "biosecurity", icon: ShieldCheck },
  { href: "/gov-resources", key: "govResources", icon: Building2 },
  { href: "/weather", key: "weather", icon: CloudSun },
  { href: "/calendar", key: "calendar", icon: CalendarIcon },
  { href: "/helpline", key: "helpLine", icon: Phone },
  { href: "/emergency", key: "emergency", icon: AlertTriangle },
  { href: "/notepad", key: "notepad", icon: StickyNote },
  { href: "/voice-guidance", key: "voiceGuide", icon: Volume2 },
  { href: "/settings", key: "settings", icon: SettingsIcon },
];

export default function AppShell({
  children,
  profileName,
}: {
  children: ReactNode;
  profileName?: string;
}) {
  const pathname = usePathname();
  const { t, lang, isBangla } = useLang();
  const [open, setOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const bnDate = getBanglaDate();
  const moon = getMoonPhase();
  const isEn = lang === "en";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock background scroll while the drawer or dialog is open
  useEffect(() => {
    const locked = open || confirmOut;
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, confirmOut]);

  // Esc closes drawer / dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmOut) setConfirmOut(false);
      else if (open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, confirmOut]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    await doLogout(); // clears cookie + hard-navigates to /login
  }, []);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  const brand = (
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 rounded-[14px] bg-leaf text-white flex items-center justify-center shrink-0">
        <Fish size={23} />
      </div>
      <div className="min-w-0">
        <div className="text-[18px] font-bold text-leaf-deep leading-tight">
          CarpCare BD
        </div>
        <div className="text-[13px] text-muted leading-tight truncate">
          {profileName || t("farmerAssistant")}
        </div>
      </div>
    </div>
  );

  const navList = (
    <nav className="flex-1 p-3 overflow-y-auto space-y-1" aria-label={t("menu")}>
      {NAV_ITEMS.map((it) => {
        const Icon = it.icon;
        const active = isActive(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`nav-item ${active ? "active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={21} className="shrink-0" />
            <span className="truncate">{t(it.key)}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] flex">
      <a href="#main" className="skip-link">
        {t("open")}
      </a>

      {/* ---------- Desktop sidebar ---------- */}
      <aside className="hidden md:flex flex-col w-[268px] bg-white border-r border-soft sticky top-0 h-screen">
        <div className="p-4 border-b border-soft">
          {brand}
          {/* Bangla Date & Moon Phase widget in sidebar */}
          <div className="mt-3 p-2.5 rounded-xl bg-leaf-softer border border-emerald-100/90 text-[13px]">
            <div className="flex items-center justify-between gap-1 text-leaf-deep font-semibold">
              <span className="truncate">📅 {isEn ? bnDate.shortEn : bnDate.shortBn}</span>
              <span className="text-[11.5px] opacity-80 shrink-0">
                {isEn ? bnDate.seasonEn : bnDate.seasonBn}
              </span>
            </div>
            <div className="mt-1 pt-1 border-t border-emerald-200/50 flex items-center justify-between gap-1">
              <span className="text-[12px] text-ink-soft truncate">
                {moon.phaseIcon} {isEn ? moon.tithiNameEn.split(" ")[0] : moon.tithiNameBn}
              </span>
              <span className="chip chip-teal text-[10.5px] py-0 px-1.5 font-bold shrink-0">
                {isEn ? moon.pakshaEn.split(" ")[0] : moon.pakshaBn}
              </span>
            </div>
          </div>
        </div>
        {navList}
        <div className="border-t border-soft p-3">
          <button
            onClick={() => setConfirmOut(true)}
            className="nav-item w-full text-danger hover:bg-[var(--danger-soft)]"
          >
            <LogOut size={21} className="shrink-0" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </aside>

      {/* ---------- Mobile drawer ---------- */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-[55] bg-black/45"
          onClick={() => setOpen(false)}
        >
          <aside
            className="w-[284px] bg-white h-full flex flex-col shadow-2xl fade-up"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={t("menu")}
          >
            <div className="p-4 border-b border-soft">
              <div className="flex items-center justify-between gap-2">
                {brand}
                <button
                  onClick={() => setOpen(false)}
                  className="p-2 rounded-xl hover:bg-leaf-soft shrink-0"
                  aria-label={t("close")}
                >
                  <X size={22} />
                </button>
              </div>
              <div className="mt-2.5 p-2 rounded-xl bg-leaf-softer border border-emerald-100/90 text-[12.5px] flex items-center justify-between gap-1">
                <span className="text-leaf-deep font-semibold truncate">
                  📅 {isEn ? bnDate.shortEn : bnDate.shortBn}
                </span>
                <span className="chip chip-teal text-[11px] py-0 px-1.5 font-bold shrink-0">
                  {moon.phaseIcon} {isEn ? moon.tithiNameEn.split(" ")[0] : moon.tithiNameBn}
                </span>
              </div>
            </div>
            {navList}
            <div className="border-t border-soft p-3">
              <button
                onClick={() => {
                  setOpen(false);
                  setConfirmOut(true);
                }}
                className="btn btn-soft-danger btn-block"
              >
                <LogOut size={19} /> {t("logout")}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ---------- Main ---------- */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-soft px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setOpen(true)}
              className="p-2 rounded-xl hover:bg-leaf-soft shrink-0"
              aria-label={t("menu")}
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-leaf text-white flex items-center justify-center shrink-0">
                <Fish size={18} />
              </div>
              <div className="font-bold text-leaf-deep leading-tight truncate">
                CarpCare BD
              </div>
            </div>
          </div>

          {/* Compact Bangla date & Lunar phase chip on mobile */}
          <div className="ml-auto flex items-center gap-1.5 text-[12px] font-semibold text-leaf-deep bg-leaf-softer px-2.5 py-1 rounded-full border border-emerald-100/90 shrink-0">
            <span>📅 {isEn ? bnDate.shortEn.split(" ").slice(0, 2).join(" ") : bnDate.shortBn.split(" ").slice(0, 2).join(" ")}</span>
            <span>{moon.phaseIcon}</span>
          </div>
        </header>

        <main
          id="main"
          className="flex-1 p-4 md:p-7 max-w-[1400px] w-full mx-auto has-bottom-nav"
        >
          {children}
        </main>

        <BottomNav onOpenMenu={() => setOpen(true)} />
      </div>

      {/* ---------- Logout confirmation ---------- */}
      {confirmOut && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 grid place-items-center p-4"
          onClick={() => !loggingOut && setConfirmOut(false)}
        >
          <div
            className="card p-6 w-full max-w-sm fade-up"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-title"
          >
            <div className="w-14 h-14 rounded-[18px] bg-danger-soft text-danger grid place-items-center mb-4">
              <LogOut size={26} />
            </div>
            <h2 id="logout-title" className="mb-2">
              {t("logoutQuestion")}
            </h2>
            <p className="text-[17px] text-ink-soft mb-5">{t("logoutBody")}</p>
            <div className="flex gap-3">
              <button
                className="btn btn-secondary flex-1"
                onClick={() => setConfirmOut(false)}
                disabled={loggingOut}
              >
                {t("stay")}
              </button>
              <button
                className="btn btn-danger flex-1"
                onClick={handleLogout}
                disabled={loggingOut}
                autoFocus
              >
                {loggingOut ? (
                  <>
                    <Loader2 className="spin" size={19} /> {t("saving")}
                  </>
                ) : (
                  t("yesLogout")
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import {
  getMoonPhase,
  getBanglaDate,
  toBanglaDigits,
  type MoonPhaseInfo,
  type BanglaDate,
} from "@/lib/bangla-calendar";
import { useLang } from "./LanguageProvider";
import {
  AlertTriangle,
  ArrowRight,
  Droplets,
  Calendar,
  Sparkles,
} from "lucide-react";

export default function LunarPhaseCard({
  moonPhase,
  banglaDate,
  className = "",
}: {
  moonPhase?: MoonPhaseInfo | null;
  banglaDate?: BanglaDate | null;
  className?: string;
}) {
  const { lang, t, pick } = useLang();

  // If not passed from server overview, compute locally (100% works offline!)
  const moon = moonPhase ?? getMoonPhase(new Date());
  const bnDate = banglaDate ?? getBanglaDate(new Date());

  const isEn = lang === "en";
  const tithiName = isEn ? moon.tithiNameEn : moon.tithiNameBn;
  const pakshaName = isEn ? moon.pakshaEn : moon.pakshaBn;
  const phaseName = isEn ? moon.phaseNameEn : moon.phaseNameBn;
  const advice = isEn ? moon.farmingAdviceEn : moon.farmingAdviceBn;
  const alert = moon.alert;

  const daysToFull = Math.ceil(moon.daysToFullMoon);
  const daysToNew = Math.ceil(moon.daysToNewMoon);

  const fullCountdown = moon.isFullMoonToday
    ? pick("আজ পূর্ণিমা!", "Full Moon Today!")
    : `${isEn ? daysToFull : toBanglaDigits(daysToFull)} ${pick(
        "দিন পর",
        daysToFull > 1 ? "days later" : "day later"
      )}`;

  const newCountdown = moon.isNewMoonToday
    ? pick("আজ অমাবস্যা!", "New Moon Today!")
    : `${isEn ? daysToNew : toBanglaDigits(daysToNew)} ${pick(
        "দিন পর",
        daysToNew > 1 ? "days later" : "day later"
      )}`;

  return (
    <section className={`card p-5 overflow-hidden relative ${className}`}>
      {/* Decorative lunar glow backdrop */}
      <div
        aria-hidden
        className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none"
        style={{
          background: moon.isFullMoonToday
            ? "radial-gradient(circle, rgba(251, 191, 36, 0.25), transparent 70%)"
            : moon.isNewMoonToday
            ? "radial-gradient(circle, rgba(99, 102, 241, 0.18), transparent 70%)"
            : "radial-gradient(circle, rgba(46, 139, 87, 0.15), transparent 70%)",
        }}
      />

      {/* Title & Moon Phase Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
        <div>
          <div className="flex items-center gap-2 text-leaf-deep font-bold text-[17px]">
            <span className="text-[24px] leading-none">{moon.phaseIcon}</span>
            <span>{t("lunarCardTitle")}</span>
          </div>
          <div className="text-[24px] sm:text-[26px] font-bold text-ink mt-1 flex items-center gap-2 flex-wrap">
            <span>{tithiName}</span>
            <span className="chip chip-teal text-[14px] font-semibold py-0.5">
              {pakshaName}
            </span>
          </div>
          <div className="text-[15px] text-muted mt-0.5">
            {phaseName} · {t("illumination")}:{" "}
            <strong className="text-ink">
              {isEn ? `${moon.illumination}%` : `${toBanglaDigits(moon.illumination)}%`}
            </strong>
          </div>
        </div>

        {/* Calendar quick badge (links to the dedicated calendar page) */}
        <Link
          href="/calendar"
          className="rounded-xl bg-leaf-soft hover:bg-mint px-3.5 py-2 border border-emerald-200 text-right shrink-0 transition hover:shadow-xs group text-left"
          title={pick("ক্যালেন্ডার ও পঞ্জিকা দেখুন", "View full calendar & tithi")}
        >
          <div className="flex items-center gap-1.5 text-leaf-deep text-[13px] font-bold justify-end group-hover:underline">
            <Calendar size={14} />
            <span>{t("banglaCalendar")}</span>
            <span className="text-[11px] opacity-75 font-normal">→</span>
          </div>
          <div className="text-[17px] font-bold text-ink mt-0.5">
            {isEn ? bnDate.shortEn : bnDate.shortBn}
          </div>
          <div className="text-[13px] text-muted">
            {isEn ? bnDate.seasonEn : bnDate.seasonBn}
          </div>
        </Link>
      </div>

      {/* Countdown Grid (Next Full Moon & Next New Moon) */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div
          className={`p-3.5 rounded-xl border transition ${
            moon.isFullMoonToday || moon.isUpcomingFullMoon
              ? "bg-amber-50/80 border-amber-200"
              : "bg-white border-soft"
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[13.5px] font-semibold text-muted">
            <span className="flex items-center gap-1">
              <span>🌕</span> {t("nextPurnima")}
            </span>
            {(moon.isFullMoonToday || moon.isUpcomingFullMoon) && (
              <span className="chip chip-sun text-[11px] py-0 px-1.5">
                {moon.isFullMoonToday ? t("todayPurnimaBadge") : t("upcomingPurnimaBadge")}
              </span>
            )}
          </div>
          <div className="text-[20px] sm:text-[22px] font-bold text-ink mt-1">
            {fullCountdown}
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border transition ${
            moon.isNewMoonToday || moon.isUpcomingNewMoon
              ? "bg-indigo-50/70 border-indigo-200"
              : "bg-white border-soft"
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[13.5px] font-semibold text-muted">
            <span className="flex items-center gap-1">
              <span>🌑</span> {t("nextAmavasya")}
            </span>
            {(moon.isNewMoonToday || moon.isUpcomingNewMoon) && (
              <span className="chip chip-sky text-[11px] py-0 px-1.5">
                {moon.isNewMoonToday ? t("todayAmavasyaBadge") : t("upcomingAmavasyaBadge")}
              </span>
            )}
          </div>
          <div className="text-[20px] sm:text-[22px] font-bold text-ink mt-1">
            {newCountdown}
          </div>
        </div>
      </div>

      {/* Active Lunar Alert Banner (if Full Moon / New Moon is today or in 1-3 days) */}
      {alert ? (
        <div
          className={`p-4 rounded-xl border mb-4 ${
            alert.priority === "urgent"
              ? "bg-rose border-red-200 text-rose-ink"
              : "bg-sun border-amber-200 text-sun-ink"
          }`}
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <span className="text-[22px] shrink-0 leading-none mt-0.5">
              {alert.type.includes("purnima") ? "🌕" : "🌑"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[18px] text-ink leading-snug">
                {isEn ? alert.titleEn : alert.titleBn}
              </div>
              <p className="text-[15.5px] text-ink-soft mt-1 leading-snug">
                {isEn ? alert.messageEn : alert.messageBn}
              </p>
              <div className="mt-2 text-[15px] font-semibold text-ink p-2 rounded-lg bg-white/70 inline-block border border-black/5">
                👉 {isEn ? alert.actionEn : alert.actionBn}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Regular Aquaculture Tip for this phase */
        <div className="p-3.5 rounded-xl bg-leaf-softer border border-emerald-100/80 mb-4 text-[15.5px] text-ink-soft leading-snug flex items-start gap-2.5">
          <Sparkles size={18} className="text-leaf shrink-0 mt-0.5" />
          <div>
            <strong className="text-leaf-deep font-semibold">
              {t("lunarAdvice")}:{" "}
            </strong>
            {advice}
          </div>
        </div>
      )}

      {/* Bottom CTA to check water quality */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-soft flex-wrap">
        <span className="text-[14px] text-muted">
          {pick(
            "কটালে দ্রবীভূত অক্সিজেনের (DO) দ্রুত পরিবর্তন ঘটে",
            "Dissolved oxygen fluctuates during tidal shifts"
          )}
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/calendar"
            className="btn btn-sm btn-secondary inline-flex items-center gap-1.5"
          >
            <Calendar size={15} />
            <span>{pick("পঞ্জিকা ক্যালেন্ডার", "Calendar View")}</span>
          </Link>
          <Link
            href="/water-quality"
            className="btn btn-sm btn-ghost inline-flex items-center gap-1.5"
          >
            <Droplets size={16} />
            <span>{t("checkWaterQuality")}</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

    </section>
  );
}

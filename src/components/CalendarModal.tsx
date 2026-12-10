"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getMonthCalendarDays,
  toBanglaDigits,
  type CalendarDayInfo,
} from "@/lib/bangla-calendar";
import { useLang } from "./LanguageProvider";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  AlertTriangle,
  Droplets,
  ArrowRight,
  CloudSun,
} from "lucide-react";

interface CalendarModalProps {
  /** "inline" renders the section on its own page (no overlay popup). */
  variant?: "inline";
}

const GREG_MONTHS_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

const GREG_MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAYS_OF_WEEK_BN = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const DAYS_OF_WEEK_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Bangla & English calendar section with lunar phase, Purnima and Amavasya.
 * Rendered as an inline page section (reachable from the "More" menu) — the
 * previous overlay popup was removed because it was cramped on phones.
 */
export default function CalendarModal({ variant = "inline" }: CalendarModalProps) {
  const { lang, pick, t } = useLang();
  const isEn = lang === "en";

  const today = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<CalendarDayInfo | null>(null);

  const cells = useMemo(
    () => getMonthCalendarDays(currentYear, currentMonth),
    [currentYear, currentMonth]
  );

  // Default the selection to today when it is inside the shown month.
  useEffect(() => {
    if (!cells.length) return;
    const todayCell = cells.find((c) => c.isToday && c.isCurrentMonth);
    setSelectedDay(todayCell || cells.find((c) => c.isCurrentMonth) || cells[0]);
  }, [cells]);

  function prevMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  }

  function jumpToToday() {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  }

  const currentMonthCells = cells.filter((c) => c.isCurrentMonth);
  const banglaMonthsCovered = Array.from(
    new Set(
      currentMonthCells.map((c) =>
        isEn ? c.banglaDate.monthEn : c.banglaDate.monthBn
      )
    )
  );
  const banglaYear = currentMonthCells[0]?.banglaDate.year;
  const banglaYearStr = isEn
    ? `${banglaYear} BS`
    : `${toBanglaDigits(banglaYear || 1433)} বঙ্গাব্দ`;

  const monthTitle = isEn
    ? `${GREG_MONTHS_EN[currentMonth]} ${currentYear}`
    : `${GREG_MONTHS_BN[currentMonth]} ${toBanglaDigits(currentYear)}`;

  const banglaSubTitle = `${banglaMonthsCovered.join(" - ")} ${banglaYearStr}`;

  return (
    <section className="card p-4 sm:p-5 space-y-4" aria-label="calendar-section">
      {/* ---------- Header ---------- */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="w-11 h-11 rounded-xl bg-leaf-soft text-leaf-deep flex items-center justify-center shrink-0">
            <CalendarIcon size={24} />
          </span>
          <div className="min-w-0">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-leaf-deep leading-tight">
              {pick("বাংলা ও ইংরেজি পঞ্জিকা", "Bangla & English Calendar")}
            </h2>
            <p className="text-[15px] text-muted mt-0.5">
              {pick(
                "চন্দ্র তিথি, পূর্ণিমা ও অমাবস্যা পর্যবেক্ষণ",
                "Lunar phase, Purnima & Amavasya watch"
              )}
            </p>
          </div>
        </div>
      </div>

      {/* ---------- Month navigation ---------- */}
      <div className="flex items-center justify-between gap-2 flex-wrap p-2.5 rounded-2xl bg-leaf-softer border border-emerald-100/90">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevMonth}
            className="p-2 rounded-xl bg-white border border-soft hover:bg-mint text-ink-soft transition shadow-2xs"
            title={pick("পূর্ববর্তী মাস", "Previous month")}
            aria-label={pick("পূর্ববর্তী মাস", "Previous month")}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="p-2 rounded-xl bg-white border border-soft hover:bg-mint text-ink-soft transition shadow-2xs"
            title={pick("পরবর্তী মাস", "Next month")}
            aria-label={pick("পরবর্তী মাস", "Next month")}
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            onClick={jumpToToday}
            className="btn btn-sm btn-secondary !py-1 !px-2.5 !text-[13.5px] font-bold ml-1"
          >
            {pick("আজ", "Today")}
          </button>
        </div>

        <div className="text-right min-w-0 flex-1">
          <div className="text-[18px] sm:text-[21px] font-bold text-leaf-deep leading-tight">
            {monthTitle}
          </div>
          <div className="text-[14px] text-mint-ink font-semibold mt-0.5">
            📅 {banglaSubTitle}
          </div>
        </div>
      </div>

      {/* ---------- Weekday headers (fixed) ---------- */}
      <div className="grid grid-cols-7 bg-leaf-soft/80 border border-soft rounded-lg text-center py-2 text-[13px] sm:text-[14px] font-bold text-leaf-deep">
        {(isEn ? DAYS_OF_WEEK_EN : DAYS_OF_WEEK_BN).map((d, idx) => (
          <div key={d} className={idx === 5 ? "text-amber-800 font-extrabold" : ""}>
            {d}
          </div>
        ))}
      </div>

      {/* ---------- Month grid ---------- */}
      <div className="rounded-xl border border-soft overflow-hidden bg-white shadow-2xs">
        <div className="grid grid-cols-7 divide-x divide-y divide-soft">
          {cells.map((cell, idx) => {
            const isSelected =
              selectedDay &&
              selectedDay.date.toDateString() === cell.date.toDateString();

            const isPurnima = cell.moonPhase.isFullMoonToday;
            const isAmavasya = cell.moonPhase.isNewMoonToday;
            const isEkadashi =
              cell.moonPhase.tithiIndex === 10 ||
              cell.moonPhase.tithiIndex === 25;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDay(cell)}
                className={`h-[56px] sm:h-[64px] p-1.5 flex flex-col justify-between items-center text-center transition relative ${
                  !cell.isCurrentMonth
                    ? "bg-slate-50/70 text-slate-400 opacity-40"
                    : isPurnima
                    ? "bg-amber-50/90 text-amber-950"
                    : isAmavasya
                    ? "bg-indigo-50/90 text-indigo-950"
                    : isEkadashi
                    ? "bg-teal-50/60"
                    : "bg-white"
                } ${
                  isSelected
                    ? "ring-2 ring-[var(--leaf)] bg-mint/70 z-10 font-bold"
                    : "hover:bg-leaf-softer/60"
                }`}
              >
                <div className="w-full flex items-center justify-between px-0.5 leading-none">
                  {cell.isToday ? (
                    <span className="w-5 h-5 rounded-full bg-leaf text-white font-bold text-[12px] flex items-center justify-center shrink-0">
                      {isEn ? cell.dayNumber : toBanglaDigits(cell.dayNumber)}
                    </span>
                  ) : (
                    <span className="text-[13px] sm:text-[14px] font-bold">
                      {isEn ? cell.dayNumber : toBanglaDigits(cell.dayNumber)}
                    </span>
                  )}

                  <span
                    className="text-[11.5px] leading-none shrink-0"
                    title={
                      isEn
                        ? cell.moonPhase.tithiNameEn
                        : cell.moonPhase.tithiNameBn
                    }
                  >
                    {isPurnima ? "🌕" : isAmavasya ? "🌑" : cell.moonPhase.phaseIcon}
                  </span>
                </div>

                <div className="w-full flex items-center justify-between px-0.5 text-[11px] font-semibold leading-none">
                  {isPurnima ? (
                    <span className="text-[9.5px] font-extrabold text-amber-900 bg-amber-200/90 px-1 rounded-sm leading-tight">
                      {pick("পূর্ণিমা", "Full")}
                    </span>
                  ) : isAmavasya ? (
                    <span className="text-[9.5px] font-extrabold text-indigo-900 bg-indigo-200/90 px-1 rounded-sm leading-tight">
                      {pick("অমাবস্যা", "New")}
                    </span>
                  ) : isEkadashi ? (
                    <span className="text-[9px] font-bold text-teal-800 bg-teal-100 px-0.5 rounded-sm">
                      {pick("একাদশী", "Eka")}
                    </span>
                  ) : (
                    <span className="text-[9px] text-muted opacity-75">
                      {cell.moonPhase.tithiIndex < 15 ? "শু" : "কৃ"}
                    </span>
                  )}

                  <span
                    className={`text-[11.5px] font-bold ${
                      isSelected ? "text-leaf-deep" : "text-emerald-800"
                    }`}
                  >
                    {isEn ? cell.banglaDate.day : cell.banglaDate.dayBn}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------- Legend ---------- */}
      <div className="flex items-center justify-center gap-3 text-[12.5px] text-muted py-0.5 flex-wrap">
        <span className="inline-flex items-center gap-1 font-medium text-amber-900">
          <span>🌕</span> {pick("পূর্ণিমা তিথি", "Full Moon")}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-indigo-900">
          <span>🌑</span> {pick("অমাবস্যা তিথি", "New Moon")}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
          <span className="text-[10px] font-bold bg-mint px-1 rounded">বাং</span>
          <span>{pick("বাংলা তারিখ", "Bangla Date")}</span>
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-leaf-deep">
          <span className="w-2 h-2 rounded-full bg-leaf inline-block" />
          <span>{pick("আজ", "Today")}</span>
        </span>
      </div>

      {/* ---------- Selected day details ---------- */}
      {selectedDay && (
        <div className="card p-4 bg-gradient-to-br from-mint via-leaf-softer to-teal/30 border-2 border-emerald-200/90 rounded-2xl space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-mint-ink uppercase tracking-wide">
                {pick("নির্বাচিত দিনের বিবরণ", "Selected date details")}
              </div>
              <div className="text-[19px] sm:text-[21px] font-bold text-leaf-deep leading-tight mt-0.5">
                {selectedDay.date.toLocaleDateString(isEn ? "en-GB" : "bn-BD", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </div>
            </div>

            <div className="rounded-xl bg-white px-3.5 py-1.5 border border-emerald-100 shadow-2xs text-right shrink-0">
              <div className="text-[12px] text-muted font-bold">
                {pick("বাংলা পঞ্জিকা", "Bangla calendar")}
              </div>
              <div className="text-[16px] font-bold text-leaf-deep">
                {isEn
                  ? selectedDay.banglaDate.formattedEn
                  : selectedDay.banglaDate.formattedBn}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/95 border border-emerald-100 flex items-start gap-3">
            <div className="text-[30px] leading-none shrink-0 mt-0.5">
              {selectedDay.moonPhase.phaseIcon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[17px] font-bold text-ink">
                  {isEn
                    ? selectedDay.moonPhase.tithiNameEn
                    : selectedDay.moonPhase.tithiNameBn}
                </span>
                <span className="chip chip-teal text-[11px] py-0 px-1.5 font-bold">
                  {isEn
                    ? selectedDay.moonPhase.pakshaEn.split(" ")[0]
                    : selectedDay.moonPhase.pakshaBn}
                </span>
                <span className="text-[12.5px] text-muted">
                  ({pick("আলোকিত", "Illuminated")}:{" "}
                  {selectedDay.moonPhase.illumination}%)
                </span>
              </div>

              <p className="text-[15px] text-ink-soft mt-1 leading-snug">
                <strong className="text-leaf-deep font-semibold">
                  {pick("মৎস্যচাষে পরামর্শ:", "Aquaculture tip:")}{" "}
                </strong>
                {isEn
                  ? selectedDay.moonPhase.farmingAdviceEn
                  : selectedDay.moonPhase.farmingAdviceBn}
              </p>
            </div>
          </div>

          {selectedDay.moonPhase.alert && (
            <div
              className={`p-3 rounded-xl border text-[14px] leading-snug flex items-start gap-2 ${
                selectedDay.moonPhase.alert.priority === "urgent"
                  ? "bg-rose border-red-200 text-rose-ink"
                  : "bg-sun border-amber-200 text-sun-ink"
              }`}
            >
              <AlertTriangle size={17} className="shrink-0 mt-0.5" />
              <div>
                <strong>
                  {isEn
                    ? selectedDay.moonPhase.alert.titleEn
                    : selectedDay.moonPhase.alert.titleBn}
                  :{" "}
                </strong>
                <span>
                  {isEn
                    ? selectedDay.moonPhase.alert.actionEn
                    : selectedDay.moonPhase.alert.actionBn}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/water-quality" className="btn btn-sm btn-ghost inline-flex items-center gap-1.5">
              <Droplets size={16} />
              <span>{t("checkWaterQuality")}</span>
              <ArrowRight size={14} />
            </Link>
            <Link href="/weather" className="btn btn-sm btn-secondary inline-flex items-center gap-1.5">
              <CloudSun size={16} />
              <span>{pick("আবহাওয়া দেখুন", "View weather")}</span>
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

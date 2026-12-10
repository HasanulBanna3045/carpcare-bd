/**
 * Shared logic for the dashboard overview: safe ranges, health scoring and
 * the 24-hour task list. Kept framework-free so both the API route and the
 * client can use it (the client needs it to rebuild tasks while offline).
 */

import { getMoonPhase } from "./bangla-calendar";

export type TaskPriority = "urgent" | "due" | "upcoming";

export type Lang = "bn" | "en";

/** Short bilingual helper so generated text follows the chosen language. */
const L = (lang: Lang, bn: string, en: string) => (lang === "en" ? en : bn);

export interface FarmTask {
  id: string;
  title: string;
  detail: string;
  href: string;
  priority: TaskPriority;
  /** Hours since the related activity last happened (null = never done). */
  hoursSince: number | null;
}

/** Recommended intervals, in hours. */
export const INTERVALS = {
  water: 24,
  disease: 24,
  biosecurity: 72,
} as const;

/** Safe ranges for carp culture; used for charts and warnings. */
export const SAFE_RANGES: Record<
  string,
  { min: number; max: number; label: string; labelEn: string; unit: string }
> = {
  ph: { min: 6.5, max: 8.5, label: "pH", labelEn: "pH", unit: "" },
  dissolvedOxygen: { min: 5, max: 12, label: "দ্রবীভূত অক্সিজেন", labelEn: "Dissolved oxygen", unit: "mg/L" },
  temperatureC: { min: 25, max: 32, label: "তাপমাত্রা", labelEn: "Temperature", unit: "°C" },
  ammoniaMgL: { min: 0, max: 0.5, label: "অ্যামোনিয়া", labelEn: "Ammonia", unit: "mg/L" },
  nitriteMgL: { min: 0, max: 0.5, label: "নাইট্রাইট", labelEn: "Nitrite", unit: "mg/L" },
  transparencyCm: { min: 25, max: 40, label: "স্বচ্ছতা", labelEn: "Transparency", unit: "cm" },
};

/** Parameter label in the requested language. */
export function rangeLabel(key: string, lang: Lang = "bn"): string {
  const r = SAFE_RANGES[key];
  if (!r) return key;
  return lang === "en" ? r.labelEn : r.label;
}

export function hoursSince(date: string | Date | null | undefined): number | null {
  if (!date) return null;
  const t = new Date(date).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, (Date.now() - t) / 36e5);
}

export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Is a measured parameter outside its safe band? */
export function isOutOfRange(key: string, value: number | null): boolean {
  const r = SAFE_RANGES[key];
  if (!r || value === null) return false;
  return value < r.min || value > r.max;
}

export interface HealthInput {
  lastWaterAt: string | Date | null;
  lastDiseaseAt: string | Date | null;
  lastBiosecurityAt: string | Date | null;
  activeDiseaseCount: number;
  outOfRangeCount: number;
  biosecurityDonePct: number | null;
  pondCount: number;
}

export interface HealthResult {
  score: number; // 0-100
  label: string;
  tone: "good" | "watch" | "risk";
  reasons: string[];
}

/**
 * Overall farm health. Starts at 100 and subtracts for stale monitoring,
 * active disease, unsafe water readings and weak biosecurity.
 */
export function computeHealth(i: HealthInput, lang: Lang = "bn"): HealthResult {
  const reasons: string[] = [];
  let score = 100;

  if (i.pondCount === 0) {
    return {
      score: 0,
      label: L(lang, "পুকুর যোগ করুন", "Add a pond"),
      tone: "watch",
      reasons: [L(lang, "এখনো কোনো পুকুর যোগ করা হয়নি", "No pond has been added yet")],
    };
  }

  const wh = hoursSince(i.lastWaterAt);
  if (wh === null) {
    score -= 20;
    reasons.push(L(lang, "পানির গুণমান কখনো রেকর্ড করা হয়নি", "Water quality has never been recorded"));
  } else if (wh > 72) {
    score -= 18;
    reasons.push(L(lang, `${Math.floor(wh / 24)} দিন ধরে পানির রেকর্ড নেই`, `No water record for ${Math.floor(wh / 24)} days`));
  } else if (wh > INTERVALS.water) {
    score -= 8;
    reasons.push(L(lang, "আজকের পানির রেকর্ড বাকি", "Today\u2019s water record is pending"));
  }

  if (i.activeDiseaseCount > 0) {
    score -= Math.min(35, 15 + i.activeDiseaseCount * 7);
    reasons.push(L(lang, `${i.activeDiseaseCount}টি সাম্প্রতিক রোগের রেকর্ড`, `${i.activeDiseaseCount} recent disease record(s)`));
  }

  if (i.outOfRangeCount > 0) {
    score -= Math.min(25, i.outOfRangeCount * 9);
    reasons.push(L(lang, `${i.outOfRangeCount}টি পানির মান নিরাপদ সীমার বাইরে`, `${i.outOfRangeCount} water reading(s) outside the safe range`));
  }

  if (i.biosecurityDonePct === null) {
    score -= 12;
    reasons.push(L(lang, "বায়োসিকিউরিটি চেকলিস্ট পূরণ করা হয়নি", "Biosecurity checklist not completed"));
  } else if (i.biosecurityDonePct < 60) {
    score -= 12;
    reasons.push(L(lang, "বায়োসিকিউরিটি দুর্বল", "Biosecurity is weak"));
  } else if (i.biosecurityDonePct < 85) {
    score -= 5;
    reasons.push(L(lang, "বায়োসিকিউরিটি আরও ভালো করা যায়", "Biosecurity could be improved"));
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const tone: HealthResult["tone"] = score >= 75 ? "good" : score >= 50 ? "watch" : "risk";
  const label =
    tone === "good"
      ? L(lang, "ভালো আছে", "Doing well")
      : tone === "watch"
      ? L(lang, "নজর রাখুন", "Keep watching")
      : L(lang, "ঝুঁকিতে আছে", "At risk");
  if (!reasons.length) reasons.push(L(lang, "সব নিয়মিত কাজ ঠিকমতো হচ্ছে", "All routine work is on track"));
  return { score, label, tone, reasons };
}

export interface TaskInput {
  lastWaterAt: string | Date | null;
  lastDiseaseCheckAt: string | Date | null;
  lastBiosecurityAt: string | Date | null;
  activeDiseaseCount: number;
  outOfRange: { label: string; value: number; unit: string }[];
  pondCount: number;
  rainProb?: number | null;
  currentDate?: Date | null;
}

/**
 * Builds the farmer's "what to do now" list. Anything overdue past its
 * interval becomes a task; the 24-hour reminder simply re-reads this.
 */
export function buildTasks(i: TaskInput, lang: Lang = "bn"): FarmTask[] {
  const tasks: FarmTask[] = [];

  if (i.pondCount === 0) {
    return [
      {
        id: "setup-pond",
        title: L(lang, "প্রথম পুকুর যোগ করুন", "Add your first pond"),
        detail: L(
          lang,
          "পুকুর যোগ করলে পানির মান ও রোগের হিসাব রাখা শুরু করতে পারবেন।",
          "Once you add a pond you can start tracking water quality and disease."
        ),
        href: "/my-farm",
        priority: "due",
        hoursSince: null,
      },
    ];
  }

  const wh = hoursSince(i.lastWaterAt);
  if (wh === null || wh >= INTERVALS.water) {
    tasks.push({
      id: "water-check",
      title: L(lang, "পানির গুণমান দেখুন", "Check water quality"),
      detail:
        wh === null
          ? L(
              lang,
              "আজই প্রথম রেকর্ড করুন — রং, গন্ধ ও মাছের আচরণ দেখলেই হবে।",
              "Record it today — colour, smell and fish behaviour are enough."
            )
          : L(
              lang,
              `শেষ রেকর্ড ${Math.floor(wh / 24) || 1} দিন আগে। রং, গন্ধ ও মাছ খাচ্ছে কিনা দেখুন।`,
              `Last record was ${Math.floor(wh / 24) || 1} day(s) ago. Check colour, smell and feeding.`
            ),
      href: "/water-quality",
      priority: wh !== null && wh > 72 ? "urgent" : "due",
      hoursSince: wh,
    });
  }

  if (i.outOfRange.length) {
    tasks.push({
      id: "water-out-of-range",
      title: L(lang, "পানির মান নিরাপদ সীমার বাইরে", "Water readings outside the safe range"),
      detail:
        i.outOfRange.map((o) => `${o.label} ${o.value}${o.unit}`).join(", ") +
        L(lang, " — দ্রুত ব্যবস্থা নিন।", " — act quickly."),
      href: "/water-quality",
      priority: "urgent",
      hoursSince: 0,
    });
  }

  if (i.activeDiseaseCount > 0) {
    tasks.push({
      id: "disease-followup",
      title: L(lang, "রোগের ফলোআপ করুন", "Follow up on disease"),
      detail: L(
        lang,
        `${i.activeDiseaseCount}টি রোগের রেকর্ড আছে। চিকিৎসা ও মাছের অবস্থা আপডেট করুন।`,
        `${i.activeDiseaseCount} disease record(s). Update treatment and the fish condition.`
      ),
      href: "/disease",
      priority: "urgent",
      hoursSince: 0,
    });
  } else {
    const dh = hoursSince(i.lastDiseaseCheckAt);
    if (dh === null || dh >= INTERVALS.disease) {
      tasks.push({
        id: "disease-check",
        title: L(lang, "মাছে রোগ আছে কিনা দেখুন", "Check the fish for disease"),
        detail: L(
          lang,
          "ঘা, লাল দাগ, পাখনা ক্ষয় বা ভেসে ওঠা আছে কিনা পরীক্ষা করুন।",
          "Look for ulcers, red spots, fin rot or fish gasping at the surface."
        ),
        href: "/disease",
        priority: "due",
        hoursSince: dh,
      });
    }
  }

  const bh = hoursSince(i.lastBiosecurityAt);
  if (bh === null || bh >= INTERVALS.biosecurity) {
    tasks.push({
      id: "biosecurity-check",
      title: L(lang, "বায়োসিকিউরিটি চেকলিস্ট পূরণ করুন", "Complete the biosecurity checklist"),
      detail: L(
        lang,
        "নতুন মাছ কোয়ারেন্টাইন, সরঞ্জাম জীবাণুমুক্ত ও মৃত মাছ সরানো হয়েছে কিনা দেখুন।",
        "Check quarantine of new fish, disinfected equipment and removal of dead fish."
      ),
      href: "/biosecurity",
      priority: bh !== null && bh > 168 ? "urgent" : "due",
      hoursSince: bh,
    });
  }

  if (typeof i.rainProb === "number" && i.rainProb >= 70) {
    tasks.push({
      id: "rain-alert",
      title: L(lang, "ভারী বৃষ্টির সম্ভাবনা", "Heavy rain likely"),
      detail: L(
        lang,
        `বৃষ্টির সম্ভাবনা ${i.rainProb}%। পাড় ও জাল পরীক্ষা করুন, খাবার কমিয়ে দিন।`,
        `${i.rainProb}% chance of rain. Check banks and nets, and reduce feeding.`
      ),
      href: "/weather",
      priority: "due",
      hoursSince: 0,
    });
  }

  /* ---------- Lunar Phase / তিথি সতর্কতা (আমাবস্যা ও পূর্ণিমা) ---------- */
  const moon = getMoonPhase(i.currentDate ? new Date(i.currentDate) : new Date());
  if (moon.alert) {
    tasks.push({
      id: `lunar-${moon.alert.type}`,
      title: lang === "en" ? moon.alert.titleEn : moon.alert.titleBn,
      detail: `${lang === "en" ? moon.alert.messageEn : moon.alert.messageBn} ${lang === "en" ? moon.alert.actionEn : moon.alert.actionBn}`,
      href: "/water-quality",
      priority: moon.alert.priority === "urgent" ? "urgent" : "due",
      hoursSince: 0,
    });
  }

  const order: Record<TaskPriority, number> = { urgent: 0, due: 1, upcoming: 2 };
  return tasks.sort((a, b) => order[a.priority] - order[b.priority]);
}

/**
 * Bangla Calendar (বঙ্গাব্দ) & Lunar Phase (চন্দ্র তিথি) System
 *
 * Implements:
 * 1. Bangladesh Official Revised Bengali Calendar (Bangla Academy 2019 standard)
 * 2. Astronomical Lunar Phase, Tithi & Synodic Lunation calculation
 * 3. Specific Aquaculture / Fish Farming Guidance per Lunar Phase (অমাবস্যা ও পূর্ণিমা সতর্কতা)
 */

export type Lang = "bn" | "en";

export interface BanglaDate {
  day: number;
  dayBn: string;
  monthIndex: number;
  monthBn: string;
  monthEn: string;
  year: number;
  yearBn: string;
  seasonBn: string;
  seasonEn: string;
  formattedBn: string; // e.g. "৩১ আশ্বিন ১৪৩৩ বঙ্গাব্দ (শরৎকাল)"
  formattedEn: string; // e.g. "31 Ashwin 1433 BS (Autumn)"
  shortBn: string; // e.g. "৩১ আশ্বিন ১৪৩৩"
  shortEn: string; // e.g. "31 Ashwin 1433"
}

export type LunarAlertPriority = "urgent" | "due" | "info";
export type LunarAlertType =
  | "purnima_today"
  | "amavasya_today"
  | "purnima_upcoming"
  | "amavasya_upcoming"
  | "ekadashi"
  | "normal";

export interface LunarAlert {
  type: LunarAlertType;
  priority: LunarAlertPriority;
  titleBn: string;
  titleEn: string;
  messageBn: string;
  messageEn: string;
  actionBn: string;
  actionEn: string;
  daysRemaining: number;
}

export interface MoonPhaseInfo {
  cycleFraction: number; // 0.0 to 1.0
  ageDays: number; // 0 to 29.53
  illumination: number; // 0 to 100%
  phaseIcon: string; // 🌕, 🌑, 🌓, etc.
  phaseNameBn: string;
  phaseNameEn: string;
  tithiIndex: number; // 0 to 29
  tithiNameBn: string; // e.g. "পূর্ণিমা তিথি", "অমাবস্যা তিথি", "শুক্লা একাদশী"
  tithiNameEn: string;
  pakshaBn: string; // "শুক্লপক্ষ" or "কৃষ্ণপক্ষ"
  pakshaEn: string; // "Shukla Paksha" or "Krishna Paksha"
  daysToFullMoon: number;
  daysToNewMoon: number;
  isFullMoonToday: boolean;
  isNewMoonToday: boolean;
  isUpcomingFullMoon: boolean;
  isUpcomingNewMoon: boolean;
  farmingAdviceBn: string;
  farmingAdviceEn: string;
  alert: LunarAlert | null;
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

const BN_MONTHS_BN = [
  "বৈশাখ",
  "জ্যৈষ্ঠ",
  "আষাঢ়",
  "শ্রাবণ",
  "ভাদ্র",
  "আশ্বিন",
  "কার্তিক",
  "অগ্রহায়ণ",
  "পৌষ",
  "মাঘ",
  "ফাল্গুন",
  "চৈত্র",
] as const;

const BN_MONTHS_EN = [
  "Baishakh",
  "Jaishtha",
  "Asharh",
  "Srabon",
  "Bhadro",
  "Ashwin",
  "Kartik",
  "Agrahayan",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

const SEASONS_BN = [
  "গ্রীষ্মকাল",
  "বর্ষাকাল",
  "শরৎকাল",
  "হেমন্তকাল",
  "শীতকাল",
  "বসন্তকাল",
] as const;

const SEASONS_EN = [
  "Summer",
  "Monsoon",
  "Autumn",
  "Late Autumn",
  "Winter",
  "Spring",
] as const;

/**
 * Bangladesh Revised Bengali Calendar (Bangla Academy 2019 Specification):
 * - New Year begins on 14 April = 1 Baishakh.
 * - First 6 months (বৈশাখ to আশ্বিন) have 31 days each.
 * - Next 5 months (কার্তিক, অগ্রহায়ণ, পৌষ, মাঘ) have 30 days each.
 * - Falgun has 29 days (30 in leap year).
 * - Chaitra has 30 days.
 */
export function getBanglaDate(date: Date = new Date()): BanglaDate {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth(); // 0 to 11
  const day = d.getDate();

  const isBeforeNewYear = month < 3 || (month === 3 && day < 14);
  const bnYear = isBeforeNewYear ? year - 594 : year - 593;

  const startYear = isBeforeNewYear ? year - 1 : year;
  const newYearDate = new Date(startYear, 3, 14); // Apr 14 of that Bengali year start
  const currentDate = new Date(year, month, day);

  const diffTime = currentDate.getTime() - newYearDate.getTime();
  let dayOfYear = Math.round(diffTime / (1000 * 60 * 60 * 24)); // 0-indexed day from Apr 14

  // In case of slight timezone discrepancies, clamp to non-negative
  if (dayOfYear < 0) dayOfYear = 0;

  const falgunDays = isLeapYear(startYear + 1) ? 30 : 29;
  const bnMonthDays = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let mIndex = 0;
  let remainingDays = dayOfYear;
  for (let i = 0; i < 12; i++) {
    if (remainingDays < bnMonthDays[i]) {
      mIndex = i;
      break;
    }
    remainingDays -= bnMonthDays[i];
  }

  const bnDay = remainingDays + 1;
  const seasonIndex = Math.min(5, Math.floor(mIndex / 2));

  const monthBn = BN_MONTHS_BN[mIndex] ?? "বৈশাখ";
  const monthEn = BN_MONTHS_EN[mIndex] ?? "Baishakh";
  const seasonBn = SEASONS_BN[seasonIndex] ?? "গ্রীষ্মকাল";
  const seasonEn = SEASONS_EN[seasonIndex] ?? "Summer";
  const dayBn = toBanglaDigits(bnDay);
  const yearBn = toBanglaDigits(bnYear);

  return {
    day: bnDay,
    dayBn,
    monthIndex: mIndex,
    monthBn,
    monthEn,
    year: bnYear,
    yearBn,
    seasonBn,
    seasonEn,
    formattedBn: `${dayBn} ${monthBn} ${yearBn} বঙ্গাব্দ (${seasonBn})`,
    formattedEn: `${bnDay} ${monthEn} ${bnYear} BS (${seasonEn})`,
    shortBn: `${dayBn} ${monthBn} ${yearBn}`,
    shortEn: `${bnDay} ${monthEn} ${bnYear}`,
  };
}

/* ------------------------------------------------------------------ */
/* Astronomical Moon Phase & Tithi Calculation                         */
/* ------------------------------------------------------------------ */

// Synodic month average length in days
const SYNODIC_MONTH = 29.530588853;
// Known Reference New Moon: Jan 6, 2000, 18:14:00 UTC (J2000 epoch)
const REF_NEW_MOON = new Date("2000-01-06T18:14:00Z").getTime();

const TITHI_NAMES_BN = [
  // Shukla Paksha (0 to 14)
  "শুক্লা প্রতিপদ",
  "শুক্লা দ্বিতীয়া",
  "শুক্লা তৃতীয়া",
  "শুক্লা চতুর্থী",
  "শুক্লা পঞ্চমী",
  "শুক্লা ষষ্ঠী",
  "শুক্লা সপ্তমী",
  "শুক্লা অষ্টমী",
  "শুক্লা নবমী",
  "শুক্লা দশমী",
  "শুক্লা একাদশী",
  "শুক্লা দ্বাদশী",
  "শুক্লা ত্রয়োদশী",
  "শুক্লা চতুর্দশী",
  "পূর্ণিমা তিথি",
  // Krishna Paksha (15 to 29)
  "কৃষ্ণা প্রতিপদ",
  "কৃষ্ণা দ্বিতীয়া",
  "কৃষ্ণা তৃতীয়া",
  "কৃষ্ণা চতুর্থী",
  "কৃষ্ণা পঞ্চমী",
  "কৃষ্ণা ষষ্ঠী",
  "কৃষ্ণা সপ্তমী",
  "কৃষ্ণা অষ্টমী",
  "কৃষ্ণা নবমী",
  "কৃষ্ণা দশমী",
  "কৃষ্ণা একাদশী",
  "কৃষ্ণা দ্বাদশী",
  "কৃষ্ণা ত্রয়োদশী",
  "কৃষ্ণা চতুর্দশী",
  "অমাবস্যা তিথি",
] as const;

const TITHI_NAMES_EN = [
  "Shukla Pratipada",
  "Shukla Dwitiya",
  "Shukla Tritiya",
  "Shukla Chaturthi",
  "Shukla Panchami",
  "Shukla Shashthi",
  "Shukla Saptami",
  "Shukla Ashtami (First Quarter)",
  "Shukla Navami",
  "Shukla Dashami",
  "Shukla Ekadashi",
  "Shukla Dwadashi",
  "Shukla Trayodashi",
  "Shukla Chaturdashi",
  "Purnima (Full Moon)",
  "Krishna Pratipada",
  "Krishna Dwitiya",
  "Krishna Tritiya",
  "Krishna Chaturthi",
  "Krishna Panchami",
  "Krishna Shashthi",
  "Krishna Saptami",
  "Krishna Ashtami (Last Quarter)",
  "Krishna Navami",
  "Krishna Dashami",
  "Krishna Ekadashi",
  "Krishna Dwadashi",
  "Krishna Trayodashi",
  "Krishna Chaturdashi",
  "Amavasya (New Moon)",
] as const;

export function getMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const d = new Date(date);
  const diffMs = d.getTime() - REF_NEW_MOON;
  const cycles = diffMs / (SYNODIC_MONTH * 86400000);
  const cycleFraction = cycles - Math.floor(cycles); // 0.0 to 1.0
  const ageDays = cycleFraction * SYNODIC_MONTH;

  // Illumination % (0 to 100%)
  const illumination = Math.round(
    ((1 - Math.cos(cycleFraction * 2 * Math.PI)) / 2) * 100
  );

  // Tithi calculation (30 Tithis per lunar month)
  const tithiIndex = Math.min(29, Math.max(0, Math.floor(cycleFraction * 30)));
  const isShukla = tithiIndex < 15;
  const pakshaBn = isShukla ? "শুক্লপক্ষ" : "কৃষ্ণপক্ষ";
  const pakshaEn = isShukla ? "Shukla Paksha (Waxing)" : "Krishna Paksha (Waning)";

  // Days to next Full Moon (fraction = 0.5)
  let daysToFullMoon: number;
  if (cycleFraction <= 0.5) {
    daysToFullMoon = (0.5 - cycleFraction) * SYNODIC_MONTH;
  } else {
    daysToFullMoon = (1.5 - cycleFraction) * SYNODIC_MONTH;
  }

  // Days to next New Moon (fraction = 1.0 / 0.0)
  const daysToNewMoon = (1.0 - cycleFraction) * SYNODIC_MONTH;

  // Full Moon window: tithiIndex === 14 or fraction very close to 0.5 (within ~1 day)
  const isFullMoonToday =
    tithiIndex === 14 || Math.abs(cycleFraction - 0.5) * SYNODIC_MONTH <= 0.9;

  // New Moon window: tithiIndex === 29 or fraction very close to 0.0 / 1.0
  const isNewMoonToday =
    tithiIndex === 29 ||
    cycleFraction * SYNODIC_MONTH <= 0.9 ||
    (1 - cycleFraction) * SYNODIC_MONTH <= 0.9;

  const isUpcomingFullMoon =
    !isFullMoonToday && daysToFullMoon > 0.8 && daysToFullMoon <= 3.4;
  const isUpcomingNewMoon =
    !isNewMoonToday && daysToNewMoon > 0.8 && daysToNewMoon <= 3.4;

  // Phase Name & Icon
  let phaseIcon = "🌓";
  let phaseNameBn = "শুক্লপক্ষ";
  let phaseNameEn = "Waxing Moon";

  if (isNewMoonToday) {
    phaseIcon = "🌑";
    phaseNameBn = "অমাবস্যা (New Moon)";
    phaseNameEn = "New Moon";
  } else if (isFullMoonToday) {
    phaseIcon = "🌕";
    phaseNameBn = "পূর্ণিমা (Full Moon)";
    phaseNameEn = "Full Moon";
  } else if (cycleFraction < 0.23) {
    phaseIcon = "🌒";
    phaseNameBn = "শুক্লপক্ষীয় ক্রিসেন্ট";
    phaseNameEn = "Waxing Crescent";
  } else if (cycleFraction < 0.27) {
    phaseIcon = "🌓";
    phaseNameBn = "শুক্লা অষ্টমী (প্রথম চতুর্থাংশ)";
    phaseNameEn = "First Quarter";
  } else if (cycleFraction < 0.47) {
    phaseIcon = "🌔";
    phaseNameBn = "শুক্লপক্ষীয় গিব্বাস";
    phaseNameEn = "Waxing Gibbous";
  } else if (cycleFraction < 0.73) {
    phaseIcon = "🌖";
    phaseNameBn = "কৃষ্ণপক্ষীয় গিব্বাস";
    phaseNameEn = "Waning Gibbous";
  } else if (cycleFraction < 0.77) {
    phaseIcon = "🌗";
    phaseNameBn = "কৃষ্ণা অষ্টমী (শেষ চতুর্থাংশ)";
    phaseNameEn = "Last Quarter";
  } else {
    phaseIcon = "🌘";
    phaseNameBn = "কৃষ্ণপক্ষীয় ক্রিসেন্ট";
    phaseNameEn = "Waning Crescent";
  }

  // Aquaculture Advice tailored to current phase
  let farmingAdviceBn =
    "স্বাভাবিক খাদ্য প্রয়োগ ও নিয়মিত পানির গুণমান তদারকি বজায় রাখুন।";
  let farmingAdviceEn =
    "Maintain standard feeding and regular water quality monitoring.";

  if (isFullMoonToday) {
    farmingAdviceBn =
      "পূর্ণিমার ভরা কটালে মাছের চঞ্চলতা ও ক্ষুধা বাড়ে। শেষ রাতে ও ভোরে শেওলার শ্বসনে দ্রবীভূত অক্সিজেন দ্রুত কমে যায়। ভোরে এরেটর চালান এবং খাবার অতিরিক্ত দেবেন না।";
    farmingAdviceEn =
      "Spring tide active. Fish activity increases. Dissolved oxygen drops sharply at dawn. Run aerator early morning and regulate feed.";
  } else if (isNewMoonToday) {
    farmingAdviceBn =
      "অমাবস্যার রাতে আলোর অভাবে মাছ আলোড়িত হতে পারে। ভোরের দিকে মারাত্মক অক্সিজেন ঘাটতির ঝুঁকি থাকে। ভোরে পানি পরীক্ষা ও আলোড়ন করুন।";
    farmingAdviceEn =
      "New moon darkness stresses fish with higher dawn oxygen drop risk. Aerate before sunrise and test dissolved oxygen.";
  } else if (isUpcomingFullMoon) {
    farmingAdviceBn = `আর ${toBanglaDigits(
      Math.ceil(daysToFullMoon)
    )} দিন পর পূর্ণিমা। জোয়ারের তীব্রতা বাড়বে, ভোরের অক্সিজেন নিয়ন্ত্রণের জন্য এরেটর ও পাম্প প্রস্তুত রাখুন।`;
    farmingAdviceEn = `Full moon in ${Math.ceil(
      daysToFullMoon
    )} day(s). Prepare aerators for dawn oxygen management during spring tide.`;
  } else if (isUpcomingNewMoon) {
    farmingAdviceBn = `আর ${toBanglaDigits(
      Math.ceil(daysToNewMoon)
    )} দিন পর অমাবস্যা। কটাল শুরুর আগে পুকুরের পাড় ও জাল চেক করুন, ভোরের অক্সিজেন প্রস্তুতি নিন।`;
    farmingAdviceEn = `New moon in ${Math.ceil(
      daysToNewMoon
    )} day(s). Inspect banks and nets, prepare dawn aeration.`;
  } else if (tithiIndex === 10 || tithiIndex === 25) {
    farmingAdviceBn =
      "একাদশী তিথি: জোয়ার-ভাটার গতিপ্রকৃতি পরিবর্তনশীল। মাছের খাদ্য গ্রহণ পর্যবেক্ষণ করুন।";
    farmingAdviceEn =
      "Ekadashi tithi: Tidal fluctuations changing. Monitor fish feeding behavior.";
  }

  // Formulate Notification Alert if within alert window
  let alert: LunarAlert | null = null;

  if (isFullMoonToday) {
    alert = {
      type: "purnima_today",
      priority: "urgent",
      titleBn: "🌕 আজ পূর্ণিমা তিথি — বিশেষ মৎস্য সতর্কতা",
      titleEn: "🌕 Full Moon Today — Critical Aquaculture Alert",
      messageBn:
        "পূর্ণিমার প্রভাবে মাছ চঞ্চল থাকে ও খাবার খোঁজে। কিন্তু ভোরের দিকে শেওলার শ্বসনে দ্রবীভূত অক্সিজেন (DO) মারাত্মক কমতে পারে।",
      messageEn:
        "Full Moon spring tide. Fish activity rises, but dawn dissolved oxygen drops sharply due to algal respiration.",
      actionBn:
        "ভোর ৪টা-৬টায় এরেটর চালান বা পানি আলোড়ন করুন। আজ বিকেলে অতিরিক্ত খাবার দেবেন না।",
      actionEn:
        "Aerate pond at 4 AM - 6 AM. Avoid overfeeding this evening.",
      daysRemaining: 0,
    };
  } else if (isNewMoonToday) {
    alert = {
      type: "amavasya_today",
      priority: "urgent",
      titleBn: "🌑 আজ অমাবস্যা তিথি — কটাল ও অক্সিজেন সতর্কতা",
      titleEn: "🌑 New Moon Today — Tide & Oxygen Alert",
      messageBn:
        "অমাবস্যার রাতে অন্ধকারের কারণে মাছ আলোড়িত হয় এবং ভোরে মারাত্মক অক্সিজেন ক্র্যাশের উচ্চ ঝুঁকি থাকে।",
      messageEn:
        "Dark new moon night stresses fish. Extreme risk of dawn oxygen crash.",
      actionBn:
        "সূর্যোদয়ের আগে অবশ্যই অক্সিজেন মাপুন বা এরেটর চালান। অতিরিক্ত খাবার পরিহার করুন।",
      actionEn:
        "Test oxygen before sunrise, run aerators, and avoid surplus feeding.",
      daysRemaining: 0,
    };
  } else if (isUpcomingFullMoon) {
    const days = Math.ceil(daysToFullMoon);
    alert = {
      type: "purnima_upcoming",
      priority: days <= 1 ? "urgent" : "due",
      titleBn: `🌕 আসন্ন পূর্ণিমা তিথি (আর ${toBanglaDigits(days)} দিন বাকি)`,
      titleEn: `🌕 Upcoming Full Moon (${days} day${days > 1 ? "s" : ""} left)`,
      messageBn: `আর ${toBanglaDigits(
        days
      )} দিন পর পূর্ণিমার ভরা কটাল শুরু হবে। মাছের খাদ্য গ্রহণ ও অক্সিজেন ব্যবহারে দ্রুত পরিবর্তন ঘটবে।`,
      messageEn: `Full moon spring tide in ${days} day(s). Fish feeding behavior and oxygen consumption will shift.`,
      actionBn:
        "ভোরের এরেটর ও পানির প্রস্তুতি নিন। পোনা ছাড়ার উপযুক্ত সময় ও আবহাওয়া বিবেচনা করুন।",
      actionEn:
        "Prepare dawn aerator and test equipment. Plan stocking schedule carefully.",
      daysRemaining: days,
    };
  } else if (isUpcomingNewMoon) {
    const days = Math.ceil(daysToNewMoon);
    alert = {
      type: "amavasya_upcoming",
      priority: days <= 1 ? "urgent" : "due",
      titleBn: `🌑 আসন্ন অমাবস্যা তিথি (আর ${toBanglaDigits(days)} দিন বাকি)`,
      titleEn: `🌑 Upcoming New Moon (${days} day${days > 1 ? "s" : ""} left)`,
      messageBn: `আর ${toBanglaDigits(
        days
      )} দিন পর অমাবস্যার কটাল শুরু হবে। গভীর রাত ও ভোরের দিকে অক্সিজেন ঘাটতির ঝুঁকি তৈরি হবে।`,
      messageEn: `New moon spring tide in ${days} day(s). Oxygen drop risk will increase in late night hours.`,
      actionBn:
        "পুকুরের তলার গ্যাস ও পানির মান পর্যবেক্ষণ করুন। এরেটর প্রস্তুত রাখুন।",
      actionEn:
        "Monitor bottom gas and water quality. Keep aerators fueled and ready.",
      daysRemaining: days,
    };
  }

  return {
    cycleFraction: +cycleFraction.toFixed(4),
    ageDays: +ageDays.toFixed(2),
    illumination,
    phaseIcon,
    phaseNameBn,
    phaseNameEn,
    tithiIndex,
    tithiNameBn: TITHI_NAMES_BN[tithiIndex] ?? "পূর্ণিমা তিথি",
    tithiNameEn: TITHI_NAMES_EN[tithiIndex] ?? "Full Moon",
    pakshaBn,
    pakshaEn,
    daysToFullMoon: +daysToFullMoon.toFixed(1),
    daysToNewMoon: +daysToNewMoon.toFixed(1),
    isFullMoonToday,
    isNewMoonToday,
    isUpcomingFullMoon,
    isUpcomingNewMoon,
    farmingAdviceBn,
    farmingAdviceEn,
    alert,
  };
}

/**
 * Format a comprehensive combined date display with Gregorian date,
 * Bangla date & lunar phase.
 */
export function getFullDateAndMoonSummary(
  date: Date = new Date(),
  lang: Lang = "bn"
): {
  gregorian: string;
  bangla: string;
  banglaShort: string;
  season: string;
  moonIcon: string;
  tithi: string;
  paksha: string;
  lunarSummary: string;
} {
  const d = new Date(date);
  const bg = getBanglaDate(d);
  const mp = getMoonPhase(d);

  const gregorian = d.toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const bangla = lang === "en" ? bg.formattedEn : bg.formattedBn;
  const banglaShort = lang === "en" ? bg.shortEn : bg.shortBn;
  const season = lang === "en" ? bg.seasonEn : bg.seasonBn;
  const tithi = lang === "en" ? mp.tithiNameEn : mp.tithiNameBn;
  const paksha = lang === "en" ? mp.pakshaEn : mp.pakshaBn;

  const lunarSummary = `${mp.phaseIcon} ${tithi} (${paksha})`;

  return {
    gregorian,
    bangla,
    banglaShort,
    season,
    moonIcon: mp.phaseIcon,
    tithi,
    paksha,
    lunarSummary,
  };
}

export interface CalendarDayInfo {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  banglaDate: BanglaDate;
  moonPhase: MoonPhaseInfo;
}

/**
 * Builds full day grid for a Gregorian month (aligned from Sunday to Saturday),
 * calculating each day's exact Bangla Date and Moon Phase / Tithi.
 */
export function getMonthCalendarDays(
  year: number,
  monthIndex: number
): CalendarDayInfo[] {
  const today = new Date();
  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const firstDay = new Date(year, monthIndex, 1);
  const startDayOfWeek = firstDay.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: CalendarDayInfo[] = [];

  // Previous month trailing days
  const prevMonthLastDate = new Date(year, monthIndex, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayNum = prevMonthLastDate - i;
    const dt = new Date(year, monthIndex - 1, dayNum, 12, 0, 0);
    cells.push({
      date: dt,
      dayNumber: dayNum,
      isCurrentMonth: false,
      isToday: isSameDay(dt, today),
      banglaDate: getBanglaDate(dt),
      moonPhase: getMoonPhase(dt),
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d, 12, 0, 0);
    cells.push({
      date: dt,
      dayNumber: d,
      isCurrentMonth: true,
      isToday: isSameDay(dt, today),
      banglaDate: getBanglaDate(dt),
      moonPhase: getMoonPhase(dt),
    });
  }

  // Next month leading days to complete full grid row (35 or 42 cells)
  const remaining = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const dt = new Date(year, monthIndex + 1, i, 12, 0, 0);
    cells.push({
      date: dt,
      dayNumber: i,
      isCurrentMonth: false,
      isToday: isSameDay(dt, today),
      banglaDate: getBanglaDate(dt),
      moonPhase: getMoonPhase(dt),
    });
  }

  return cells;
}

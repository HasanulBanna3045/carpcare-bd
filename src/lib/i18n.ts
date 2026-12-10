// Bilingual dictionary for the Bangla-first interface.
export type Lang = "bn" | "en";

type Entry = { bn: string; en: string };

const dict = {
  /* ---------- brand / generic ---------- */
  appName: { bn: "CarpCare BD", en: "CarpCare BD" },
  tagline: {
    bn: "বাংলাদেশের মাছ চাষিদের স্মার্ট সহকারী",
    en: "Smart Fish Farming Assistant for Bangladesh",
  },
  farmerAssistant: { bn: "কৃষক সহকারী", en: "Farmer Assistant" },
  login: { bn: "লগইন", en: "Login" },
  logout: { bn: "লগআউট", en: "Logout" },
  save: { bn: "সংরক্ষণ করুন", en: "Save" },
  saving: { bn: "সংরক্ষণ হচ্ছে...", en: "Saving..." },
  cancel: { bn: "বাতিল", en: "Cancel" },
  delete: { bn: "মুছে ফেলুন", en: "Delete" },
  edit: { bn: "এডিট", en: "Edit" },
  add: { bn: "যোগ করুন", en: "Add" },
  open: { bn: "খুলুন", en: "Open" },
  back: { bn: "ফিরে যান", en: "Back" },
  close: { bn: "বন্ধ করুন", en: "Close" },
  listen: { bn: "শুনুন", en: "Listen" },
  loading: { bn: "লোড হচ্ছে...", en: "Loading..." },
  noData: { bn: "এখনো কোনো তথ্য নেই", en: "No data yet" },
  menu: { bn: "মেনু", en: "Menu" },
  more: { bn: "আরও", en: "More" },
  yes: { bn: "হ্যাঁ", en: "Yes" },
  confidence: { bn: "নিশ্চয়তা", en: "Confidence" },

  /* ---------- navigation ---------- */
  dashboard: { bn: "ড্যাশবোর্ড", en: "Dashboard" },
  myFarm: { bn: "আমার খামার", en: "My Farm" },
  diseaseManagement: { bn: "রোগ ব্যবস্থাপনা", en: "Disease Management" },
  waterQuality: { bn: "পানির গুণমান", en: "Water Quality" },
  aiFish: { bn: "AI Fish", en: "AI Fish" },
  aiScanner: { bn: "AI Fish", en: "AI Fish" },
  aiScannerTitle: { bn: "AI Scanner (রোগ পরীক্ষা)", en: "AI Scanner (Disease Test)" },
  aiChatbotTitle: { bn: "AI Chatbot (পরামর্শক)", en: "AI Chatbot (Advisor)" },
  learning: { bn: "শিক্ষা", en: "Learning" },
  economicLoss: { bn: "আর্থিক ক্ষতি", en: "Economics" },
  biosecurity: { bn: "বায়োসিকিউরিটি", en: "Biosecurity" },
  weather: { bn: "আবহাওয়া", en: "Weather" },
  helpLine: { bn: "হেল্প লাইন", en: "Help Line" },
  emergency: { bn: "জরুরি সহায়তা", en: "Emergency" },
  voiceGuide: { bn: "ভয়েস গাইড", en: "Voice Guide" },
  notepad: { bn: "নোটপ্যাড", en: "Notepad" },
  survey: { bn: "পাইলট সমীক্ষা", en: "Pilot Survey" },
  settings: { bn: "সেটিংস", en: "Settings" },

  /* ---------- dashboard ---------- */
  goodMorning: { bn: "শুভ সকাল", en: "Good morning" },
  goodNoon: { bn: "শুভ দুপুর", en: "Good afternoon" },
  goodAfternoon: { bn: "শুভ বিকাল", en: "Good evening" },
  goodEvening: { bn: "শুভ সন্ধ্যা", en: "Good evening" },
  farmStatus: { bn: "খামারের অবস্থা", en: "Farm Status" },
  score: { bn: "স্কোর", en: "Score" },
  todaysTasks: { bn: "আজকের করণীয়", en: "Today's Tasks" },
  tasksCount: { bn: "টি কাজ", en: " task(s)" },
  allTasksDone: { bn: "সব নিয়মিত কাজ শেষ", en: "All routine tasks are done" },
  remindIn24h: {
    bn: "আগামী ২৪ ঘণ্টায় আবার মনে করিয়ে দেওয়া হবে।",
    en: "You will be reminded again within 24 hours.",
  },
  waterTrend: { bn: "পানির অবস্থা (৩০ দিন)", en: "Water Quality (30 days)" },
  diseaseStats: { bn: "রোগের হিসাব (৩০ দিন)", en: "Disease Records (30 days)" },
  noDiseaseGood: {
    bn: "গত ৩০ দিনে কোনো রোগ রেকর্ড করা হয়নি — ভালো খবর!",
    en: "No disease recorded in the last 30 days — good news!",
  },
  tapPointHint: {
    bn: "বিন্দুতে চাপ দিলে ওই দিনের মান দেখা যাবে।",
    en: "Tap a point to see that day's reading.",
  },
  totalDeadFish: { bn: "মোট মৃত মাছ", en: "Total dead fish" },
  openDisease: { bn: "রোগ ব্যবস্থাপনা খুলুন", en: "Open disease management" },
  servicesTitle: { bn: "সেবা সমূহ", en: "Services" },
  pondStatus: { bn: "পুকুরের অবস্থা", en: "Pond Status" },
  govResources: { bn: "সরকারি তথ্য ও সেবা", en: "Government Information" },
  govResourcesSub: {
    bn: "সর্বশেষ নির্দেশনা ও তথ্যের জন্য সরকারি ওয়েবসাইট (ইন্টারনেট প্রয়োজন)",
    en: "Official websites for the latest guidance (internet required)",
  },
  totalFarms: { bn: "মোট খামার", en: "Total farms" },
  totalPonds: { bn: "মোট পুকুর", en: "Total ponds" },
  pondsLabel: { bn: "পুকুর", en: "Ponds" },
  waterRecords: { bn: "পানির রেকর্ড", en: "Water records" },
  diseaseRecords: { bn: "রোগ রেকর্ড", en: "Disease records" },
  disease30d: { bn: "৩০ দিনে রোগ", en: "Disease (30d)" },
  emergencyTitle: { bn: "জরুরি: মাছ মারা যাচ্ছে?", en: "Emergency: fish dying?" },
  emergencySub: {
    bn: "তাৎক্ষণিক পদক্ষেপ ও সহায়তার জন্য চাপ দিন",
    en: "Tap for immediate steps and help",
  },
  todaysWeather: { bn: "আজকের আবহাওয়া", en: "Today's weather" },
  tomorrow: { bn: "আগামীকাল", en: "Tomorrow" },
  rainChance: { bn: "বৃষ্টির সম্ভাবনা", en: "Chance of rain" },
  noPondYet: { bn: "এখনো কোনো পুকুর নেই", en: "No pond added yet" },
  noPondHelp: {
    bn: "প্রথমে একটি খামার ও পুকুর যোগ করুন, তারপর মজুদ ও পানির হিসাব রাখতে পারবেন।",
    en: "Add a farm and pond first, then you can track stocking and water quality.",
  },
  addPond: { bn: "পুকুর যোগ করুন", en: "Add pond" },
  lastWaterRecord: { bn: "শেষ পানির রেকর্ড", en: "Last water record" },
  noWaterRecord: { bn: "পানির রেকর্ড নেই", en: "No water record" },
  areaNotSet: { bn: "আয়তন দেওয়া হয়নি", en: "Area not set" },
  bigha: { bn: "বিঘা", en: "bigha" },
  statusGood: { bn: "ভালো", en: "Good" },
  statusNoData: { bn: "তথ্য নেই", en: "No data" },
  statusWatch: { bn: "নজর দিন", en: "Needs attention" },
  diseaseRecordsCount: { bn: "টি রোগের রেকর্ড", en: " disease record(s)" },
  refresh: { bn: "নতুন তথ্য আনুন", en: "Refresh" },
  notifications: { bn: "নোটিফিকেশন", en: "Notifications" },

  /* ---------- lunar phase & bangla calendar ---------- */
  banglaCalendar: { bn: "বাংলা পঞ্জিকা", en: "Bangla Calendar" },
  calendar: { bn: "পঞ্জিকা", en: "Calendar" },
  lunarPhase: { bn: "চন্দ্র তিথি", en: "Lunar Phase" },
  lunarCardTitle: { bn: "চন্দ্র তিথি ও কটাল পর্যবেক্ষণ", en: "Lunar Phase & Tide Watch" },
  lunarAdvice: { bn: "মাছ চাষে চন্দ্র তিথির করণীয়", en: "Aquaculture Guidance" },
  nextPurnima: { bn: "পরবর্তী পূর্ণিমা", en: "Next Full Moon" },
  nextAmavasya: { bn: "পরবর্তী অমাবস্যা", en: "Next New Moon" },
  daysLater: { bn: "দিন পর", en: "days later" },
  daysRemaining: { bn: "দিন বাকি", en: "days remaining" },
  illumination: { bn: "আলোকিত", en: "Illumination" },
  shuklaPaksha: { bn: "শুক্লপক্ষ", en: "Shukla Paksha" },
  krishnaPaksha: { bn: "কৃষ্ণপক্ষ", en: "Krishna Paksha" },
  tideAlert: { bn: "কটাল ও অক্সিজেন সতর্কতা", en: "Tide & Oxygen Alert" },
  checkWaterQuality: { bn: "পানির অক্সিজেন পরীক্ষা করুন", en: "Check Dissolved Oxygen" },
  todayPurnimaBadge: { bn: "আজ পূর্ণিমা তিথি", en: "Full Moon Today" },
  todayAmavasyaBadge: { bn: "আজ অমাবস্যা তিথি", en: "New Moon Today" },
  upcomingPurnimaBadge: { bn: "আসন্ন পূর্ণিমা", en: "Upcoming Full Moon" },
  upcomingAmavasyaBadge: { bn: "আসন্ন অমাবস্যা", en: "Upcoming New Moon" },

  /* ---------- tiles ---------- */
  tileFarmDesc: { bn: "পুকুর, মজুদ ও কালচার", en: "Ponds, stocking & culture" },
  tileDiseaseDesc: {
    bn: "লক্ষণ থেকে শনাক্ত ও চিকিৎসা",
    en: "Identify from symptoms & treat",
  },
  tileWaterDesc: { bn: "দৈনিক রেকর্ড ও পরামর্শ", en: "Daily records & advice" },
  tileScannerDesc: { bn: "AI স্ক্যানার ও চ্যাটবট", en: "AI Scanner & Chatbot" },
  tileLearningDesc: { bn: "মাছ চাষের সহজ গাইড", en: "Simple fish farming guides" },
  tileEconomicDesc: { bn: "খরচ, বিক্রয় ও লাভ", en: "Costs, sales & profit" },
  tileBiosecurityDesc: { bn: "রোগ প্রতিরোধ চেকলিস্ট", en: "Disease prevention checklist" },
  tileWeatherDesc: { bn: "আজ ও আগামীকাল", en: "Today & tomorrow" },
  tileHelplineDesc: { bn: "মৎস্য অফিসে যোগাযোগ", en: "Contact fisheries office" },
  tileNotepadDesc: { bn: "দৈনিক কাজের দ্রুত নোট ও হিসাব", en: "Daily quick notes & logs" },

  /* ---------- settings ---------- */
  settingsSub: {
    bn: "অ্যাকাউন্ট, ভাষা, নোটিফিকেশন ও ডেটা",
    en: "Account, language, notifications & data",
  },
  profile: { bn: "প্রোফাইল", en: "Profile" },
  farmerId: { bn: "কৃষক আইডি", en: "Farmer ID" },
  name: { bn: "নাম", en: "Name" },
  mobile: { bn: "মোবাইল", en: "Mobile" },
  email: { bn: "ইমেইল", en: "Email" },
  district: { bn: "জেলা", en: "District" },
  upazila: { bn: "উপজেলা", en: "Upazila" },
  choose: { bn: "নির্বাচন করুন", en: "Choose" },
  appSettings: { bn: "অ্যাপ সেটিংস", en: "App Settings" },
  language: { bn: "ভাষা", en: "Language" },
  languageHint: {
    bn: "ভাষা বেছে নিলে সঙ্গে সঙ্গেই বদলে যাবে",
    en: "The interface changes as soon as you pick a language",
  },
  voiceGuidance: { bn: "ভয়েস গাইডেন্স", en: "Voice guidance" },
  myData: { bn: "আমার ডেটা", en: "My Data" },
  exportHint: {
    bn: "আপনার সব তথ্য একটি ফাইলে নামিয়ে রাখুন।",
    en: "Download all your records as a file.",
  },
  exportData: { bn: "ডেটা এক্সপোর্ট করুন", en: "Export data" },
  preparing: { bn: "তৈরি হচ্ছে...", en: "Preparing..." },
  support: { bn: "সহায়তা", en: "Support" },
  version: { bn: "ভার্সন ১.০.০", en: "Version 1.0.0" },
  account: { bn: "অ্যাকাউন্ট", en: "Account" },
  deleteAccount: { bn: "অ্যাকাউন্ট মুছে ফেলুন", en: "Delete account" },
  logoutQuestion: { bn: "লগআউট করবেন?", en: "Log out?" },
  logoutBody: {
    bn: "আপনার তথ্য মুছে যাবে না। পরে আবার লগইন করলেই সব ফিরে পাবেন।",
    en: "Your data will not be deleted. Everything returns when you log in again.",
  },
  stay: { bn: "থাক", en: "Stay" },
  yesLogout: { bn: "হ্যাঁ, লগআউট", en: "Yes, log out" },
  deleteAccountQuestion: { bn: "অ্যাকাউন্ট মুছে ফেলবেন?", en: "Delete your account?" },
  deleteAccountBody: {
    bn: "আপনার খামার, পুকুর ও সব রেকর্ড স্থায়ীভাবে মুছে যাবে। এটি ফিরিয়ে আনা যাবে না।",
    en: "Your farms, ponds and all records will be permanently deleted. This cannot be undone.",
  },
  confirmPassword: { bn: "নিশ্চিত করতে পাসওয়ার্ড দিন", en: "Enter your password to confirm" },
  savedOk: { bn: "সংরক্ষণ হয়েছে ✓", en: "Saved ✓" },
  languageChanged: { bn: "ভাষা পরিবর্তন হয়েছে", en: "Language changed" },

  /* ---------- offline / sync ---------- */
  offlineTitle: { bn: "ইন্টারনেট নেই — অফলাইনে চলছে", en: "No internet — working offline" },
  offlineCanRecord: {
    bn: "আপনি রেকর্ড রাখা চালিয়ে যেতে পারেন।",
    en: "You can keep recording your data.",
  },
  offlineQueued: {
    bn: "টি রেকর্ড ফোনে জমা আছে। সংযোগ পেলে নিজে থেকেই পাঠানো হবে।",
    en: " record(s) saved on this phone. They will upload automatically.",
  },
  pendingUpload: { bn: "টি রেকর্ড পাঠানো বাকি", en: " record(s) waiting to upload" },
  dataSafeOnPhone: { bn: "আপনার তথ্য নিরাপদে ফোনে আছে।", en: "Your data is safe on this phone." },
  sendNow: { bn: "এখনই পাঠান", en: "Send now" },
  sending: { bn: "পাঠানো হচ্ছে...", en: "Sending..." },
  allSynced: { bn: "সব তথ্য সার্ভারে পাঠানো হয়েছে", en: "All records uploaded" },
  showingSaved: {
    bn: "ইন্টারনেট নেই — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে",
    en: "No internet — showing your last saved data",
  },
  willUpdate: {
    bn: "সংযোগ ফিরলে নিজে থেকেই আপডেট হবে।",
    en: "It will update automatically when the connection returns.",
  },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof dict;

/** Translate a key. Falls back to Bangla, then to the key itself. */
export function t(key: TKey, lang: Lang = "bn"): string {
  const entry = dict[key];
  if (!entry) return key;
  return entry[lang] ?? entry.bn;
}

/** Pick between two inline strings without adding a dictionary entry. */
export function pick(lang: Lang, bn: string, en: string): string {
  return lang === "en" ? en : bn;
}

// Voice guidance texts per section
export const VOICE_TEXTS: Record<string, Entry> = {
  dashboard: {
    bn: "স্বাগতম! এটি আপনার ড্যাশবোর্ড। এখান থেকে আপনি আপনার পুকুর, রোগ ব্যবস্থাপনা, পানির গুণমান, AI স্ক্যানার, শিক্ষা, আর্থিক হিসাব, বায়োসিকিউরিটি, আবহাওয়া এবং হেল্পলাইনে যেতে পারবেন।",
    en: "Welcome! This is your dashboard. From here you can access your ponds, disease management, water quality, AI scanner, learning, economic tracking, biosecurity, weather, and helpline.",
  },
  disease: {
    bn: "এই অংশে আপনি আপনার পুকুর বেছে নিয়ে মাছের লক্ষণ নির্বাচন করুন। এক বা একাধিক লক্ষণ বেছে নিলে সম্ভাব্য সমস্যা ও করণীয় দেখানো হবে।",
    en: "In this section select your pond, then the fish species, then symptoms. Based on symptoms you will see possible problems and actions.",
  },
  water: {
    bn: "এখানে পানির গুণমানের তথ্য রাখুন। আপনি চাইলে শুধু রঙ, গন্ধ, মাছ খাবার খাচ্ছে কিনা—এই সাধারণ তথ্য দিয়েও রেকর্ড করতে পারেন। অ্যাপ আপনাকে সম্ভাব্য সমস্যা বলে দেবে।",
    en: "Record water quality here. You can record just color, smell, and fish feeding behavior if you don't have meter readings. The app will suggest possible issues.",
  },
  scanner: {
    bn: "এখানে মাছের ছবি তুলে বা গ্যালারি থেকে বেছে নিয়ে AI দিয়ে রোগ শনাক্ত করতে পারবেন। স্পষ্ট ছবি দিন—ঝাপসা ছবিতে ফলাফল ভুল হতে পারে।",
    en: "Here you can take or choose a fish photo for AI disease detection. Use a clear photo—blurry photos may produce inaccurate results.",
  },
  farm: {
    bn: "এখানে আপনার খামার, পুকুর, মাছের মজুদ এবং কালচার চক্র দেখতে ও ব্যবস্থাপনা করতে পারবেন।",
    en: "Here you can manage your farm, ponds, fish stocking, and culture cycles.",
  },
};

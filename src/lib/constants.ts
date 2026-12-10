// Bangladesh districts and upazilas (abbreviated list of common ones)
export const DISTRICTS: Record<string, string[]> = {
  "সাতক্ষীরা": ["সাতক্ষীরা সদর", "কলারোয়া", "দেবহাটা", "আশাশুনি", "কালিগঞ্জ", "শ্যামনগর", "তালা"],
  "খুলনা": ["খুলনা সদর", "কয়রা", "দাকোপ", "বটিয়াঘাটা", "ডুমুরিয়া", "তেরখাদা", "ফুলতলা", "রূপসা", "পাইকগাছা", "দিঘলিয়া"],
  "বাগেরহাট": ["বাগেরহাট সদর", "মোড়েলগঞ্জ", "মোংলা", "শরণখোলা", "রামপাল", "ফকিরহাট", "কচুয়া", "মোল্লাহাট", "চিতলমারী"],
  "যশোর": ["যশোর সদর", "ঝিকরগাছা", "বাঘারপাড়া", "চৌগাছা", "অভয়নগর", "কেশবপুর", "মণিরামপুর", "শার্শা"],
  "নড়াইল": ["নড়াইল সদর", "লোহাগড়া", "কালিয়া"],
  "পটুয়াখালী": ["পটুয়াখালী সদর", "দুমকি", "মির্জাগঞ্জ", "বাউফল", "গলাচিপা", "দশমিনা", "কলাপাড়া", "রাঙ্গাবালী"],
  "বরগুনা": ["বরগুনা সদর", "আমতলী", "বেতাগী", "পাথরঘাটা", "বামনা"],
  "পিরোজপুর": ["পিরোজপুর সদর", "নাজিরপুর", "কাউখালী", "ভান্ডারিয়া", "মঠবাড়িয়া", "নেছারাবাদ", "জিয়ানগর"],
  "বরিশাল": ["বরিশাল সদর", "বাকেরগঞ্জ", "বাবুগঞ্জ", "উজিরপুর", "বানারীপাড়া", "গৌরনদী", "আগৈলঝাড়া", "মেহেন্দিগঞ্জ", "মুলাদী", "হিজলা"],
  "ভোলা": ["ভোলা সদর", "বোরহানউদ্দিন", "চরফ্যাশন", "দৌলতখান", "মনপুরা", "তজুমদ্দিন", "লালমোহন"],
  "ঢাকা": ["ঢাকা সদর", "সাভার", "নবাবগঞ্জ", "দোহার", "কেরানীগঞ্জ"],
  "ময়মনসিংহ": ["ময়মনসিংহ সদর", "ত্রিশাল", "ভালুকা", "মুক্তাগাছা", "ফুলবাড়ীয়া", "ফুলপুর", "হালুয়াঘাট", "গফরগাঁও", "ঈশ্বরগঞ্জ", "নান্দাইল", "তারাকান্দা"],
  "রাজশাহী": ["রাজশাহী সদর", "পবা", "মোহনপুর", "বাঘমারা", "দুর্গাপুর", "পুঠিয়া", "গোদাগাড়ী", "চারঘাট", "বাঘা", "তানোর"],
  "চট্টগ্রাম": ["চট্টগ্রাম সদর", "আনোয়ারা", "বাঁশখালী", "বোয়ালখালী", "ফটিকছড়ি", "হাটহাজারী", "লোহাগাড়া", "মীরসরাই", "পটিয়া", "রাঙ্গুনিয়া", "রাউজান", "সন্দ্বীপ", "সাতকানিয়া", "সীতাকুণ্ড"],
  "কুমিল্লা": ["কুমিল্লা সদর", "বরুড়া", "ব্রাহ্মণপাড়া", "চান্দিনা", "চৌদ্দগ্রাম", "দাউদকান্দি", "দেবীদ্বার", "হোমনা", "লাকসাম", "মুরাদনগর", "নাঙ্গলকোট", "মেঘনা"],
  "সিলেট": ["সিলেট সদর", "বিয়ানীবাজার", "বিশ্বনাথ", "কোম্পানীগঞ্জ", "ফেঞ্চুগঞ্জ", "গোলাপগঞ্জ", "গোয়াইনঘাট", "জকিগঞ্জ", "কানাইঘাট", "জৈন্তাপুর", "মৌলভীবাজার", "দক্ষিণ সুরমা"],
};

// Districts in English (keys in Bengali -> English mapping for API use)
export const DISTRICT_EN: Record<string, string> = {
  "সাতক্ষীরা": "Satkhira",
  "খুলনা": "Khulna",
  "বাগেরহাট": "Bagerhat",
  "যশোর": "Jessore",
  "নড়াইল": "Narail",
  "পটুয়াখালী": "Patuakhali",
  "বরগুনা": "Barguna",
  "পিরোজপুর": "Pirojpur",
  "বরিশাল": "Barisal",
  "ভোলা": "Bhola",
  "ঢাকা": "Dhaka",
  "ময়মনসিংহ": "Mymensingh",
  "রাজশাহী": "Rajshahi",
  "চট্টগ্রাম": "Chittagong",
  "কুমিল্লা": "Comilla",
  "সিলেট": "Sylhet",
};

/**
 * Species groups used to tailor the disease library.
 * Polyculture support: carp, tilapia, shrimp, pabda, tengra, pangash and more.
 */
export const SPECIES_GROUPS = [
  { id: "carp", bn: "কার্প জাতীয়", en: "Carp" },
  { id: "tilapia", bn: "তেলাপিয়া", en: "Tilapia" },
  { id: "shrimp", bn: "চিংড়ি", en: "Shrimp" },
  { id: "pabda", bn: "পাবদা", en: "Pabda" },
  { id: "tengra", bn: "টেংরা", en: "Tengra" },
  { id: "pangash", bn: "পাঙ্গাশ", en: "Pangash" },
  { id: "other", bn: "অন্যান্য", en: "Other" },
] as const;

export type SpeciesGroup = (typeof SPECIES_GROUPS)[number]["id"];

/** Look up the group a species belongs to from its Bangla or English name. */
export function speciesGroupOf(name: string | null | undefined): SpeciesGroup {
  const n = (name || "").toLowerCase().trim();
  if (!n) return "other";
  const has = (...words: string[]) => words.some((w) => n.includes(w));

  if (has("চিংড়ি", "চিংলি", "shrimp", "prawn", "চিংরী")) return "shrimp";
  if (has("তেলাপিয়া", "তিলাপিয়া", "নিলোটিকা", "tilapia", "টেলাপিয়া")) return "tilapia";
  if (has("পাবদা", "pabda", "বাটার ক্যাটফিশ")) return "pabda";
  if (has("টেংরা", "ট্যাংরা", "tengra", "mystus", "গুজ্জা")) return "tengra";
  if (has("পাঙ্গাশ", "পাঙ্গাস", "pangash", "pangas", "basa")) return "pangash";
  if (
    has("কার্প", "carp", "রুই", "কাতলা", "মৃগেল", "বাটা", "কালিবাউস",
      "মিরকা", "মহাশোল", "বিগহেড", "নন্দিনা", "চাপিলা") ||
    has("rohu", "catla", "mrigal", "kalibaus", "bata", "bigh")
  ) return "carp";
  // Anything unrecognised stays generic — the universal diseases still apply.
  return "other";
}

export const DEFAULT_SPECIES = [
  { name: "Rui", nameBn: "রুই", group: "carp" },
  { name: "Catla", nameBn: "কাতলা", group: "carp" },
  { name: "Mrigal", nameBn: "মৃগেল", group: "carp" },
  { name: "Grass Carp", nameBn: "গ্রাস কার্প", group: "carp" },
  { name: "Silver Carp", nameBn: "সিলভার কার্প", group: "carp" },
  { name: "Common Carp", nameBn: "কমন কার্প", group: "carp" },
  { name: "Kalibaus", nameBn: "কালিবাউস", group: "carp" },
  { name: "Tilapia", nameBn: "তেলাপিয়া", group: "tilapia" },
  { name: "Shrimp", nameBn: "চিংড়ি", group: "shrimp" },
  { name: "Pabda", nameBn: "পাবদা", group: "pabda" },
  { name: "Tengra", nameBn: "টেংরা", group: "tengra" },
  { name: "Pangash", nameBn: "পাঙ্গাশ", group: "pangash" },
];

// Fingerling sources
export const FINGERLING_SOURCES = ["হ্যাচারি", "ফিশ ফার্ম", "নার্সারি", "স্থানীয় মাছের বাজার", "অন্যান্য"];

// Pond types
export const POND_TYPES = ["নার্সারি পুকুর", "রিয়ারিং পুকুর", "স্টকিং পুকুর", "ব্রুড পুকুর", "অন্যান্য"];

// Water sources
export const WATER_SOURCES = ["নদী/খাল", "বৃষ্টির পানি", "গভীর নলকূপ", "অগভীর নলকূপ", "পুকুর ভরা পানি", "অন্যান্য"];

// Common symptoms
export const COMMON_SYMPTOMS = [
  { bn: "ঘা / আলসার", en: "Ulcer", key: "ulcer" },
  { bn: "লাল দাগ", en: "Red spots", key: "red_spots" },
  { bn: "পাখনা ক্ষয়", en: "Fin rot", key: "fin_rot" },
  { bn: "শরীরে সাদা/ধূসর আস্তরণ", en: "White/grey coating", key: "white_coating" },
  { bn: "ছত্রাকের মতো বৃদ্ধি", en: "Fungal growth", key: "fungal_growth" },
  { bn: "অতিরিক্ত মিউকাস", en: "Excess mucus", key: "excess_mucus" },
  { bn: "ফুলকা সমস্যা", en: "Gill problem", key: "gill_issue" },
  { bn: "মাছ পানির উপরে ভেসে থাকা", en: "Fish gasping at surface", key: "surface_gasping" },
  { bn: "অস্বাভাবিক সাঁতার", en: "Abnormal swimming", key: "abnormal_swim" },
  { bn: "খাদ্য গ্রহণ কমে যাওয়া", en: "Reduced feeding", key: "reduced_feeding" },
  { bn: "হঠাৎ মৃত্যু", en: "Sudden mortality", key: "sudden_mortality" },
  { bn: "রক্তক্ষরণের চিহ্ন", en: "Hemorrhagic signs", key: "hemorrhagic" },
  { bn: "চোখ ফুলে গেছে", en: "Bulging eyes", key: "eye_swelling" },
  { bn: "পেট ফুলে গেছে / আঁশ উঁচু", en: "Swollen belly / raised scales", key: "belly_swelling" },
  { bn: "গোলাকার ঘুরে পড়া সাঁতার", en: "Spiralling swimming", key: "spiraling_swim" },
  { bn: "গায়ের রং ফ্যাকাসে", en: "Pale body colour", key: "pale_body" },
];

/** Extra options shown only when a shrimp pond is selected. */
export const SHRIMP_SYMPTOMS = [
  { bn: "খোলসে সাদা দাগ", en: "White spots on the shell", key: "shell_white_spots" },
  { bn: "খোলসে কালো দাগ/উচ্ছস", en: "Black spots / shell ulcer", key: "shell_black_spots" },
  { bn: "খোলা নরম", en: "Soft shell", key: "soft_shell" },
  { bn: "শুই ছাঁটা / শুই নষ্ট", en: "Antenna cut or missing", key: "antenna_damage" },
  { bn: "তলায় ঘুমকাতুরে থাকা", en: "Lethargic at the bottom", key: "shrimp_lethargy" },
];

// Water qualitative observations
export const WATER_COLORS = ["স্বাভাবিক সবুজ", "গাঢ় সবুজ", "কালো", "লালচে", "দুধের মতো সাদা", "বাদামি", "পরিষ্কার", "অন্যান্য"];
export const WATER_SMELLS = ["কোনো গন্ধ নেই", "হালকা গন্ধ", "পচা গন্ধ", "বাজে গন্ধ", "অ্যামোনিয়ার গন্ধ"];
export const FISH_FEEDING = ["স্বাভাবিক", "কম খাচ্ছে", "একদম খাচ্ছে না", "অসময়ে খাচ্ছে"];
export const FISH_BEHAVIOR = ["স্বাভাবিক", "পানির উপরে ভাসছে", "ঝাঁক বেঁধে ঘুরছে", "একা ঘুরছে", "পাথরে ঘষছে", "অস্থির", "দুর্বল"];
export const OVERALL_CONDITIONS = ["ভালো", "মাঝারি", "খারাপ", "অত্যন্ত খারাপ"];

// Qualitative inference logic (what observations imply)
export const QUALITATIVE_INFERENCES: Record<string, { bn: string; param: string; severity: string }[]> = {
  "বাজে গন্ধ": [{ bn: "অ্যামোনিয়ার মাত্রা বেশি হতে পারে", param: "NH3", severity: "warning" }],
  "পচা গন্ধ": [{ bn: "পানিতে জৈব পদার্থ পচছে, অক্সিজেন কম ও অ্যামোনিয়া বেশি হতে পারে", param: "DO/NH3", severity: "danger" }],
  "অ্যামোনিয়ার গন্ধ": [{ bn: "অ্যামোনিয়া খুব বেশি", param: "NH3", severity: "danger" }],
  "কালো": [{ bn: "হাইড্রোজেন সালফাইড থাকতে পারে, পানি খারাপ", param: "H2S", severity: "danger" }],
  "দুধের মতো সাদা": [{ bn: "পানি দূষিত, তাৎক্ষণিক ব্যবস্থা নিন", param: "turbidity", severity: "warning" }],
  "গাঢ় সবুজ": [{ bn: "অতিরিক্ত শৈবাল, রাতে অক্সিজেন কমে যেতে পারে", param: "DO", severity: "warning" }],
  "লালচে": [{ bn: "লোহা বা প্লাঙ্কটন সমস্যা হতে পারে", param: "iron", severity: "info" }],
  "একদম খাচ্ছে না": [
    { bn: "পানির গুণমান খারাপ হতে পারে", param: "general", severity: "warning" },
    { bn: "অক্সিজেন কম থাকলে মাছ খায় না", param: "DO", severity: "warning" },
    { bn: "রোগের লক্ষণ হতে পারে", param: "disease", severity: "warning" },
  ],
  "কম খাচ্ছে": [{ bn: "পানির গুণমান বা রোগ পরীক্ষা করুন", param: "general", severity: "info" }],
  "পানির উপরে ভাসছে": [{ bn: "দ্রবীভূত অক্সিজেন কম, এরেটর চালান", param: "DO", severity: "danger" }],
  "অস্থির": [{ bn: "অক্সিজেন কম বা বিষাক্ত পদার্থ থাকতে পারে", param: "DO/toxic", severity: "warning" }],
  "পাথরে ঘষছে": [{ bn: "পরজীবী বা চর্ম রোগ হতে পারে", param: "parasite", severity: "warning" }],
};

// Ownership
export const OWNERSHIP_OPTIONS = ["নিজস্ব পুকুর", "লিজ পুকুর"];

// Culture status
export const CULTURE_STATUS = [
  { v: "preparation", bn: "প্রস্তুতি চলছে" },
  { v: "stocked", bn: "মাছ ছাড়া হয়েছে" },
  { v: "growing", bn: "চাষ চলছে" },
  { v: "harvesting", bn: "আহরণ চলছে" },
  { v: "harvested", bn: "আহরণ সম্পন্ন" },
  { v: "fallow", bn: "পতিত" },
];

// Biosecurity checklist items
export const BIOSECURITY_ITEMS = [
  { key: "newFishQuarantined", label: "নতুন মাছ কোয়ারেন্টাইন করা হয়েছে?", labelEn: "New fish quarantined?" },
  { key: "sickFishIsolated", label: "অসুস্থ মাছ আলাদা করা হয়েছে?", labelEn: "Sick fish isolated?" },
  { key: "equipmentDisinfected", label: "সরঞ্জাম জীবাণুমুক্ত করা হয়েছে?", labelEn: "Equipment disinfected?" },
  { key: "externalWaterRisk", label: "বাইরের পানির ঝুঁকি বিবেচনা করা হয়েছে?", labelEn: "External water risk assessed?" },
  { key: "deadFishDisposed", label: "মৃত মাছ সঠিকভাবে অপসারণ করা হয়েছে?", labelEn: "Dead fish properly disposed?" },
  { key: "visitorControl", label: "দর্শনার্থী নিয়ন্ত্রণ আছে?", labelEn: "Visitor control in place?" },
  { key: "fingerlingSourceVerified", label: "পোনার উৎস যাচাই করা হয়েছে?", labelEn: "Fingerling source verified?" },
];

// Help lines (official/general Bangladesh fisheries contacts)
export const HELP_LINES = [
  {
    name: "মৎস্য অধিদপ্তর (Department of Fisheries)",
    number: "16186",
    description: "সরকারি মৎস্য সেবা হটলাইন",
  },
  {
    name: "জাতীয় মৎস্য সপ্তাহ / কৃষি তথ্য সার্ভিস",
    number: "16123",
    description: "কৃষি ও মৎস্য বিষয়ক তথ্য",
  },
  {
    name: "আপনার উপজেলা মৎস্য কর্মকর্তা",
    number: "",
    description: "স্থানীয় উপজেলা মৎস্য অফিসে যোগাযোগ করুন",
  },
];

// Common disease library (for Disease Management - evidence-based guidance)
export type DiseaseEntry = {
  id: string;
  nameBn: string;
  nameEn: string;
  /** Which species groups this applies to. "all" = every fish/shrimp. */
  groups: ("all" | "carp" | "tilapia" | "shrimp" | "pabda" | "tengra" | "pangash" | "other")[];
  symptomsKey: string[];
  symptomsBn: string[];
  causeBn: string;
  immediateActionBn: string;
  pondManagement: string;
  treatmentBn: string;
  warningBn: string;
  urgencyBn: string;
};

export const DISEASE_LIBRARY: DiseaseEntry[] = [
  {
    id: "epizootic_ulcerative",
    nameBn: "এপিজুটিক আলসারেটিভ সিন্ড্রোম (EUS)",
    nameEn: "Epizootic Ulcerative Syndrome",
    groups: ["all"],
    symptomsKey: ["ulcer", "red_spots", "sudden_mortality"],
    symptomsBn: ["শরীরে লাল ও কালো ঘা", "মাছ পানির উপরে ভেসে থাকা", "হঠাৎ মৃত্যু"],
    causeBn: "ফাংগাস (Aphanomyces) ও ব্যাকটেরিয়ার সংমিশ্রণ, সাধারণত শীতকালে ও পানির গুণমান খারাপ হলে হয়। রুই, কাতলা, পাবদা, টেংরা, চিংড়িসহ সব মাছে হতে পারে।",
    immediateActionBn: "আক্রান্ত মাছ দ্রুত আলাদা করুন; মৃত মাছ পুঁতে ফেলুন; পানি পরীক্ষা করুন; লবণ (১ কেজি/শতক) ব্যবহার করে দেখতে পারেন; দ্রুত মৎস্য কর্মকর্তার সাথে কথা বলুন।",
    pondManagement: "পুকুরে লাইমিং (১ কেজি/শতক); অতিরিক্ত কাদা সরান; পানি পরিবর্তন করুন; পোনা সুস্থ উৎস থেকে সংগ্রহ করুন।",
    treatmentBn: "বিশেষজ্ঞের পরামর্শ অনুযায়ী CIFAX/সমপর্যায়ের ওষুধ; লবণ স্নান; পানিতে লবণ ও চুন প্রয়োগ।",
    warningBn: "অপ্রয়োজনে অ্যান্টিবায়োটিক ব্যবহার করবেন না।",
    urgencyBn: "অতি জরুরি — দ্রুত ব্যবস্থা নিন।",
  },
  {
    id: "fin_tail_rot",
    nameBn: "ফিন ও টেইল রট (পাখনা ও লেজ ক্ষয়)",
    nameEn: "Fin and Tail Rot",
    groups: ["all"],
    symptomsKey: ["fin_rot", "red_spots"],
    symptomsBn: ["পাখনার ক্ষয়", "পাখনার গোড়া লাল", "সাদা প্রান্ত"],
    causeBn: "ব্যাকটেরিয়া (Aeromonas, Pseudomonas) সংক্রমণ — দূষিত পানি ও আঘাতজনিত কারণে হয়।",
    immediateActionBn: "পানির গুণমান উন্নত করুন; লবণ প্রয়োগ (১-৩ গ্রাম/লিটার); আক্রান্ত মাছ আলাদা করুন।",
    pondManagement: "পানি পরিবর্তন; চুন প্রয়োগ; পোনার ঘনত্ব কমান; জীবাণুমুক্ত সরঞ্জাম ব্যবহার।",
    treatmentBn: "মৎস্য বিশেষজ্ঞের পরামর্শে পটাসিয়াম পারম্যাঙ্গানেট বা নিরাপদ অ্যান্টিব্যাকটেরিয়াল চিকিৎসা।",
    warningBn: "নিজে অ্যান্টিবায়োটিক কিনে প্রয়োগ করবেন না।",
    urgencyBn: "জরুরি — ১-২ দিনের মধ্যে ব্যবস্থা নিন।",
  },
  {
    id: "gill_rot",
    nameBn: "ফুলকা পচা রোগ (Gill Rot)",
    nameEn: "Gill Rot",
    groups: ["all"],
    symptomsKey: ["gill_issue", "surface_gasping", "reduced_feeding"],
    symptomsBn: ["ফুলকা লাল বা কালো", "শ্বাস-প্রশ্বাস ত্বরান্বিত", "পানির উপরে হাঁফান"],
    causeBn: "ব্যাকটেরিয়া বা ছত্রাক সংক্রমণ; দূষিত পানি বা কম অক্সিজেন।",
    immediateActionBn: "এরেটর চালান; পানি পরিবর্তন; লবণ প্রয়োগ; বিশেষজ্ঞের পরামর্শ নিন।",
    pondManagement: "মজুদ ঘনত্ব কমান; পানি পরিবর্তন; লাইমিং; জৈব পদার্থ কমান।",
    treatmentBn: "বিশেষজ্ঞের পরামর্শে কপার সালফেট বা অনুমোদিত ওষুধ।",
    warningBn: "ভুল মাত্রায় ওষুধ সব মাছ মেরে ফেলতে পারে।",
    urgencyBn: "অতি জরুরি — দ্রুত পদক্ষেপ নিন।",
  },
  {
    id: "fungal_infection",
    nameBn: "ছত্রাক সংক্রমণ (Fungal Infection)",
    nameEn: "Fungal Infection (Saprolegniasis)",
    groups: ["all"],
    symptomsKey: ["fungal_growth", "white_coating"],
    symptomsBn: ["শরীরে সাদা সুতার মতো ছত্রাক", "আস্তরণ", "আঘাতের স্থানে ছত্রাক"],
    causeBn: "সাধারণত আঘাত বা অন্য রোগের পর Saprolegnia ছত্রাকের সংক্রমণ।",
    immediateActionBn: "আক্রান্ত মাছ আলাদা করে লবণ স্নান (২-৩% লবণ); পানির গুণমান ঠিক করুন।",
    pondManagement: "পানি পরিবর্তন; মৃত মাছ অপসারণ; অতিরিক্ত জৈব পদার্থ সরান।",
    treatmentBn: "পটাসিয়াম পারম্যাঙ্গানেট বা ম্যালাকাইট গ্রিন (বিশেষজ্ঞের মাত্রা অনুযায়ী)।",
    warningBn: "ম্যালাকাইট গ্রিন খাদ্য মাছে নিষিদ্ধ — বিশেষজ্ঞের পরামর্শ নিন।",
    urgencyBn: "মাঝারি জরুরি।",
  },
  {
    id: "white_spots",
    nameBn: "হোয়াইট স্পট (ইচ/Ich)",
    nameEn: "White Spot Disease (Ichthyophthirius)",
    groups: ["all"],
    symptomsKey: ["white_coating", "abnormal_swim"],
    symptomsBn: ["শরীরে সাদা দানা", "পাথরে/দেওয়ালে ঘষা", "অস্থিরতা"],
    causeBn: "Ichthyophthirius multifiliis নামক পরজীবী।",
    immediateActionBn: "লবণ প্রয়োগ; তাপমাত্রা বাড়ানো (সম্ভব হলে); আক্রান্ত মাছ আলাদা করুন।",
    pondManagement: "নতুন মাছ কোয়ারেন্টাইন; সরঞ্জাম জীবাণুমুক্ত; পানির গুণমান বজায় রাখুন।",
    treatmentBn: "ফরমালিন বা পটাসিয়াম পারম্যাঙ্গানেট — বিশেষজ্ঞের নির্দেশে মাত্রা নির্ধারণ।",
    warningBn: "ভুল চিকিৎসায় সমস্ত মাছ মারা যেতে পারে।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "argulus",
    nameBn: "আর্গুলাস / উকুন (Fish Louse)",
    nameEn: "Argulus (Fish Louse)",
    groups: ["all"],
    symptomsKey: ["fungal_growth", "abnormal_swim", "reduced_feeding"],
    symptomsBn: ["শরীরে জীবাণু দেখা যায়", "ঘষা", "অস্থিরতা", "রক্তক্ষরণ"],
    causeBn: "Argulus পরজীবী।",
    immediateActionBn: "আক্রান্ত মাছ পৃথক করুন; পুকুরের সব মাছ পরীক্ষা করুন।",
    pondManagement: "কোয়ারেন্টাইন; পুরো পুকুর চিকিৎসা; পোনার উৎস যাচাই।",
    treatmentBn: "Butox বা অন্যান্য অনুমোদিত ওষুধ — মৎস্য বিশেষজ্ঞের মাত্রা অনুযায়ী।",
    warningBn: "মাত্রা বেশি হলে সব মাছ মারা যাবে।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "pop_eye",
    nameBn: "পপ-আই / চোখ ফোলা রোগ (Pop-eye)",
    nameEn: "Pop-eye / Exophthalmia",
    groups: ["all"],
    symptomsKey: ["eye_swelling", "red_spots", "belly_swelling"],
    symptomsBn: ["এক বা দুই চোখ ফুলে বেরিয়ে আসা", "চোখ লাল হওয়া", "দৃষ্টি কমে যাওয়া"],
    causeBn: "ব্যাকটেরিয়া সংক্রমণ বা পানির গুণমান খারাপ (নাইট্রোজেন গ্যাস/অ্যামোনিয়া), কখনো কখনো শুধু এক চোখে।",
    immediateActionBn: "আক্রান্ত মাছ আলাদা করুন; পানির ৩০% পরিবর্তন করুন; লবণ প্রয়োগ (১-২ গ্রাম/লিটার)।",
    pondManagement: "নিয়মিত পানি পরিবর্তন; খাবার কমানো; চুন প্রয়োগ (প্রয়োজনে প্রোবায়োটিক)।",
    treatmentBn: "বিশেষজ্ঞের পরামর্শে অ্যান্টিব্যাকটেরিয়াল চিকিৎসা বা লবণ স্নান।",
    warningBn: "সময় নষ্ট করলে চোখ নষ্ট হয়ে যেতে পারে।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "dropsy",
    nameBn: "ড্রপসি / পেট ফোলা রোগ (Dropsy)",
    nameEn: "Dropsy (Ascites)",
    groups: ["carp", "tilapia", "pabda", "tengra", "pangash"],
    symptomsKey: ["belly_swelling", "eye_swelling", "surface_gasping"],
    symptomsBn: ["পেট ফুলে যাওয়া", "আঁশ উঁচু হওয়া (শামুক পীড়িতের মতো)", "চোখ ফোলা"],
    causeBn: "অভ্যন্তরীণ অঙ্গের প্রদাহ বা ব্যাকটেরিয়া — পুরো শরীরে পানি জমে যাওয়া। প্রায় সবসয় পরিচ্ছন্ন পানি পোষণার সাথে জড়িত।",
    immediateActionBn: "আক্রান্ত মাছ দ্রুত আলাদা করুন; খাবার কমান বা বন্ধ করুন; পানি উন্নত করুন।",
    pondManagement: "পানির গুণমান রক্ষণাবেক্ষণ; অতিরিক্ত খাবার না দেওয়া; নিয়মিত পরীক্ষা।",
    treatmentBn: "বিশেষজ্ঞের পরামর্শে চিকিৎসা। প্রায় সবসয় মরণযোগ্য তাই আগে থেকে প্রতিরোধই মূল।",
    warningBn: "এই অবস্থায় মাছ বাঁচার সম্ভাবনা কম — আক্রান্ত মাছ তাড়াতাড়ি সরিয়ে ফেলুন।",
    urgencyBn: "অতি জরুরি।",
  },
  {
    id: "spiral_or_neuro",
    nameBn: "স্নায়ুজনিত ঘোর সাঁতার / স্ট্রেপ্টোককোসিস",
    nameEn: "Streptococcosis (spiral swimming)",
    groups: ["tilapia", "carp"],
    symptomsKey: ["spiraling_swim", "eye_swelling", "abnormal_swim", "hemorrhagic"],
    symptomsBn: ["গোলাকার ঘুরে পড়া সাঁতার", "চোখ ফোলা", "শরীরে রক্তক্ষরণ", "অস্থিরতা"],
    causeBn: "Streptococcus agalactiae ব্যাকটেরিয়া — বিশেষ করে তেলাপিয়ায় বেশি দেখা যায়।",
    immediateActionBn: "আক্রান্ত মাছ সঙ্গে সঙ্গে আলাদা করুন; পুকুর থেকে মাছ অন্য জায়গায় নেওয়া বন্ধ রাখুন; পাখা/হাত জীবাণুমুক্ত করুন।",
    pondManagement: "মজুদ ঘনত্ব কমান; নতুন পোনা না ছাড়া; সরঞ্জাম পৃথক রাখুন।",
    treatmentBn: "বিশেষজ্ঞের কড়া পরামর্শ ছাড়া কোনো ওষুধ নয় — ছড়ানো বন্ধ করাই মুখ্য ব্যবস্থা।",
    warningBn: "দ্রুত ছড়ায় — স্থানীয় মৎস্য অফিসকে জানান।",
    urgencyBn: "অতি জরুরি।",
  },
  {
    id: "catfish_hemorrhagic",
    nameBn: "ক্যাটফিশের লাল রোগ (Aeromonas সেপ্টিসেমিয়া)",
    nameEn: "Catfish hemorrhagic septicemia",
    groups: ["pabda", "tengra", "pangash"],
    symptomsKey: ["red_spots", "hemorrhagic", "ulcer", "sudden_mortality"],
    symptomsBn: ["শরীরে লাল প্যাচ", "রক্তক্ষরণ", "ঘা", "হঠাৎ মরণ"],
    causeBn: "Aeromonas hydrophila — মাটিতে কাদাময় জায়গায় আঘাতের পর; পাবদা/টেংরা/পাঙ্গাশে বেশি দেখা যায় কারণ এদের শরীরে আঁশ নেই।",
    immediateActionBn: "আক্রান্ত মাছ আলাদা করুন, ধরা সাবধানে করুন যাতে আঘাত না হয়; পানি পরিবর্তন; লবণ স্নান।",
    pondManagement: "তলা পরিষ্কার রাখুন; পোনার ঘনত্ব সহনীয় রাখুন; হাত ও সরঞ্জাম জীবাণুমুক্ত রাখুন।",
    treatmentBn: "বিশেষজ্ঞের পরামর্শে পটাসিয়াম পারম্যাঙ্গানেট বা অনুমোদিত অ্যান্টিব্যাকটেরিয়াল পদক্ষেপ।",
    warningBn: "এই মাছেদের শরীর নরম — পাথুরে সরঞ্জাম ব্যবহারে আঘাত বাড়ে।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "parasite_worm",
    nameBn: "পরজীবীজনিত সমস্যা (কৃমি/পরজীবী)",
    nameEn: "Parasitic infection",
    groups: ["all"],
    symptomsKey: ["abnormal_swim", "reduced_feeding", "excess_mucus"],
    symptomsBn: ["পাথরে ঘষে চলা", "কম খাওয়া", "অতিরিক্ত মিউকাস", "শরীর দুর্বল হওয়া"],
    causeBn: "ভেতরে বা বাইরে পরজীবী (উকুন, কৃমি, ফুলকার পরজীবী) — প্রায়ই নতুন পোনা থেকে ছড়ায়।",
    immediateActionBn: "নতুন পোনার উৎস যাচাই করুন; কয়েকটি মাছ পর্যবেক্ষণে রেখে পরজীবী খুঁজুন।",
    pondManagement: "কোয়ারেন্টাইন; পাখি সংখ্যা কমান; পুকুর শুকানোর সুযোগ পেলে শুকিয়ে রোদে দিন।",
    treatmentBn: "পরজীবী অনুযায়ী ওষুধ — বিশেষজ্ঞ ছাড়া ভুল ধরনের পরজীবীনাশক দেবেন না।",
    warningBn: "মাত্রা মাছের প্রজাতি অনুযায়ী আলাদা — চিংড়ি/ক্যাটফিশ বেশি সংবেদনশীল।",
    urgencyBn: "মাঝারি।",
  },
  {
    id: "shrimp_wssv",
    nameBn: "চিংড়ির সাদা দাগ রোগ (WSSV)",
    nameEn: "White Spot Syndrome Virus",
    groups: ["shrimp"],
    symptomsKey: ["shell_white_spots", "shrimp_lethargy", "reduced_feeding", "sudden_mortality"],
    symptomsBn: ["মাথার খোলসে/শরীরে সাদা দাগ", "তলায় লাগা/অসক্রিয়", "খাবার বন্ধ", "ব্যাপক মরণ"],
    causeBn: "White Spot Syndrome Virus — ভাইরাসজনিত; দ্রুত ছড়িত হয়; দুর্বল পোনা বা তাপমাত্রা বদল হলে বাড়ে।",
    immediateActionBn: "অন্যান্য চিংড়ি কোথাও সরান না; মৃত চিংড়ি শুঁড়ে ফেলা/পোড়ানো; পুকুরে নতুন পোনা যোগ করা বন্ধ করুন; অঞ্চলের মৎস্য অফিসকে অবিলম্বে জানান।",
    pondManagement: "পুকুর সম্পূর্ণ শুকিয়ে রোদে শুকান; লাইমিং; পরের চক্রে নমুনানুসারী সুস্থ পোনা।",
    treatmentBn: "ভাইরাস — কোনো প্রত্যক্ষ ওষুধ নেই। প্রতিরোধই মূল ব্যবস্থা: সুস্থ পোনা, জৈবনিরাপত্তা।",
    warningBn: "যে কোনো ব্যাপক মরণে স্থানীয় মৎস্য কর্মকর্তা/উপজেলা কার্যালয়কে অবশ্যই জানান।",
    urgencyBn: "অতি জরুরি — অঞ্চলজুড়ে ছড়াতে পারে।",
  },
  {
    id: "shrimp_soft_shell",
    nameBn: "চিংড়ির নরম খোসা রোগ",
    nameEn: "Soft Shell Syndrome",
    groups: ["shrimp"],
    symptomsKey: ["soft_shell", "pale_body", "reduced_feeding"],
    symptomsBn: ["খোলা নরম/চামড়ার মতো", "গা ফ্যাকাসে", "ধীর বৃদ্ধি", "খাবার কম খাওয়া"],
    causeBn: "মিনারেল/ক্যাল্সিয়ামের অভাব, দূষিত পানি, বা ভাইরাস/ব্যাকটেরিয়া। খোলাবদ্ধ অবস্থায় দুর্বল চিংড়ি দ্রুত মরে।",
    immediateActionBn: "পানি পরীক্ষা করুন; মিনারেল সম্পন্ন খাবার দিন; পুকুরে লাইমিং করুন (বিশেষজ্ঞের মাত্রা অনুযায়ী)।",
    pondManagement: "পানির ক্ষারত্ব/গভীরতা বজায় রাখুন; জৈব পদার্থ কমান; নিয়মিত মাটি ঝুড়ে দেওয়া এড়ান।",
    treatmentBn: "মিনারেল মিশ্রণ/প্রোবায়োটিক — মৎস্য কর্মকর্তার পরামর্শে।",
    warningBn: "রাসায়নিক মিনারেল ভুল মাত্রায় দিলে ক্ষতি বাড়ে।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "shrimp_black_spot",
    nameBn: "চিংড়ির কালো দাগ / খোলা উচ্ছস (Black Spot)",
    nameEn: "Black spot / shell disease",
    groups: ["shrimp"],
    symptomsKey: ["shell_black_spots", "antenna_damage", "reduced_feeding"],
    symptomsBn: ["খোলসে কালো দাগ/বিন্দু", "শুই ক্ষয়", "খাবার কম খাওয়া"],
    causeBn: "Bacillus/Vibrio ব্যাকটেরিয়া বা রাসায়নিক অবক্ষয় — দূষিত তলা বা পানি।",
    immediateActionBn: "পানির গুণমান উন্নত করুন; মৃতজীবী সরান; পুকুরে চুন প্রয়োগ (বিশেষজ্ঞের মাত্রা অনুযায়ী)।",
    pondManagement: "তলা জীবাণুমুক্ত; জৈব বর্জ্য সরান; মজুদ ঘনত্ব কমান।",
    treatmentBn: "সাহায্য কর্মকর্তার পরামর্শে সমস্যা নির্ধারণ করে পদক্ষেপ।",
    warningBn: "শুই কেতে ফেলার রাসায়নিক ব্যবস্থা এড়ান — পর্যাপ্ত নয়।",
    urgencyBn: "জরুরি।",
  },
  {
    id: "water_quality_stress",
    nameBn: "পানির গুণমানজনিত সমস্যা",
    nameEn: "Water Quality Stress",
    groups: ["all"],
    symptomsKey: ["surface_gasping", "reduced_feeding", "sudden_mortality"],
    symptomsBn: ["হাঁফান", "কম খাওয়া", "হঠাৎ মৃত্যু", "অস্বাভাবিক সাঁতার"],
    causeBn: "কম দ্রবীভূত অক্সিজেন; বেশি অ্যামোনিয়া; নাইট্রাইট বিষক্রিয়া; বিষাক্ত গ্যাস।",
    immediateActionBn: "দ্রুত এরেটর চালান; পানি পরিবর্তন করুন (৩০%); অবিলম্বে অক্সিজেন বাড়ান; চুন প্রয়োগ (১ কেজি/শতক)।",
    pondManagement: "রোজ পানির রঙ/গন্ধ/মাছের আচরণ লক্ষ্য করুন; নিয়মিত লাইমিং; অতিরিক্ত খাবার দেবেন না।",
    treatmentBn: "জিওলাইট, লবণ, চুন, প্রোবায়োটিক — বিশেষজ্ঞের পরামর্শ অনুযায়ী।",
    warningBn: "রাসায়নিকের ব্যবহার অত্যন্ত সতর্কতার সাথে করতে হবে।",
    urgencyBn: "অতি জরুরি — মাত্রা বিপদজনক।",
  },
];

/* Driving-time type-in */

/**
 * Very small Bengali keyword → symptom key map so typed/spoken symptoms can be
 * matched locally before spending an AI request. Keys match the symptom ids
 * used above (COMMON_SYMPTOMS + shrimp extras).
 */
export const SYMPTOM_KEYWORDS: Record<string, string[]> = {
  ulcer: ["ঘা ", "ঘা,", "আলসার", "উপচা", "উপচে", "ulcer", "sore"],
  red_spots: ["লাল দাগ", "লালকরা", "লাল দাগা", "লাল গন্ধ", "red spot", "লাল চিহ্ন"],
  fin_rot: ["পাখনা ক্ষয়", "পাখনা পচা", "পাখনা পচছে", "ลেজ ", "ลেজপচা", "fin rot", "পাখনা নষ্ট", "লেজ ক্ষয়"],
  white_coating: ["সাদা আস্তরণ", "ধূসর আস্তরণ", "সাদা কোট", "white coating", "দুধের মতো", "সাদা পাতা"],
  fungal_growth: ["ছত্রাক", "fungus", "সুতার মতো", "ঢ ঢ ঢ", "হয়ে যাচ্ছে ঢাই"],
  excess_mucus: ["মিউকাস", "লাসা", "ঝিল্লি", "mucus", "ঢাকা আস্তরণ"],
  gill_issue: ["ফুলকা", "গিলি", "gill", "রক্তক্ষরণ ফুলকা", "শ্বাসকষ্ট"],
  surface_gasping: ["ভেসে থাকা", "উপরে ভাছে", "হ্যঁচা", "হাঁ ফান", "পানির উপরে হাঁছছে", "gasp", " অক্সিজেন ", "উপরে ভেসে"],
  abnormal_swim: ["অস্বাভাবিক সাঁতার", "খীর সাঁতার", "ঘুমকাতুরে সাঁতার", "অস্থির সাঁতার", "abnormal swim"],
  reduced_feeding: ["কম খাচ্ছে", "খাচ্ছে না", "খাবার খাচ্ছে না", "not eating", "not feeding", "খাওয়া কমেছে", "খাবার কম"],
  sudden_mortality: ["মরে গেছে", "মরছে", "হঠাৎ মরছে", "ব্যাপক মরণ", "mortality", "মাছ মরছে", "মাছ মারছে", "মরছে অনেক"],
  hemorrhagic: ["রক্তক্ষরণ", "রক্তক্ষরি", "রক্ত ঝরছে", "bleed", "রক্ত বের হচ্ছে"],
  eye_swelling: ["চোখ ফুলে", "চোখ বেড়িয়ে", "পপ আই", "পপ-আই", "eye swell", "চক্ষু ফোলা", "চোখ ফোলা", "চোখ মোটা"],
  belly_swelling: ["পেট ফুলে", "পেট মোটা", "ড্রপসি", "dropsy", "পেট বড় হয়ে", "শরীর ফুলে", "আঁশ উঁচু"],
  spiraling_swim: ["ঘুরে পড়া সাঁতার", "সর্প সাঁতার", "spiral", "ঘুরঘুর সাঁতার", "গোল হয়ে সাঁতার"],
  pale_body: ["গা ফ্যাকাসে", "রং ফ্যাকাসে", "pale", "শরীর ফ্যাকাসে", "সাদাটে গা"],
  shell_white_spots: ["খোলসে সাদা দাগ", "খোসায় সাদা বিন্দু", "খোসায় সাদা দানা", "WSSV", "সাদা স্পট চিংড়ি"],
  shell_black_spots: ["খোলসে কালো দাগ", "খোসায় কালো বিন্দু", "উচ্ছস", "black spot খোলসা"],
  soft_shell: ["খোলা নরম", "নরম খোসা", "পাতা খোলা নেই কিন্তু নরম", "soft shell", "খোলা শক্ত না"],
  antenna_damage: ["শুই ছাঁটা", "শুই নষ্ট", "শুই কেটে গেছে", "পরকলা শুই নেই"],
  shrimp_lethargy: ["তলায় ঘুমকাতুরে", "অসক্রিয় চিংড়ি", "শুই ছাঁটা অসক্রিয়", "lethargy চিংড়ি", " বিবে গুঁজে আছে"],
};

/** Match typed/spoken Bengali text to local symptom keys (no AI call needed). */
export function matchTextToSymptoms(text: string): string[] {
  const norm = (" " + (text || "").toLowerCase() + " ").replace(/[,।.;:!?()\[\]{}]/g, " ");
  if (!text || !text.trim()) return [];
  const hits: string[] = [];
  for (const [key, words] of Object.entries(SYMPTOM_KEYWORDS)) {
    for (const w of words) {
      const needle = w.toLowerCase();
      if (needle.length >= 3 && norm.includes(needle)) {
        hits.push(key);
        break;
      }
    }
  }
  return hits;
}

/** Filter the disease library for a species group ("other" keeps everything). */
export function diseasesForGroup(
  group: DiseaseEntry["groups"][number] | null | undefined
): DiseaseEntry[] {
  if (!group || group === "other") return DISEASE_LIBRARY;
  return DISEASE_LIBRARY.filter(
    (d) => d.groups.includes("all") || d.groups.includes(group)
  );
}


// Learning categories
export const LEARNING_CATEGORIES = [
  { id: "carp", bn: "কার্প মাছ চাষ", en: "Carp Culture" },
  { id: "pond_prep", bn: "পুকুর প্রস্তুতি", en: "Pond Preparation" },
  { id: "stocking", bn: "মজুদ ব্যবস্থাপনা", en: "Stocking" },
  { id: "feeding", bn: "খাদ্য ব্যবস্থাপনা", en: "Feeding" },
  { id: "water", bn: "পানির গুণমান", en: "Water Quality" },
  { id: "disease", bn: "রোগ ব্যবস্থাপনা", en: "Disease Management" },
  { id: "biosecurity", bn: "বায়োসিকিউরিটি", en: "Biosecurity" },
  { id: "harvest", bn: "আহরণ", en: "Harvesting" },
  { id: "economics", bn: "অর্থনীতি", en: "Farm Economics" },
];

/** Verified official Bangladesh Government fisheries & agriculture resources */
export const GOV_RESOURCES = [
  {
    name: "মৎস্য অধিদপ্তর (DoF)",
    nameEn: "Department of Fisheries (DoF)",
    desc: "প্রধান সরকারি মৎস্য পোর্টাল, কৃষক প্রশিক্ষণ, সেবা ও প্রণোদনা কার্যক্রম",
    descEn: "Official fisheries portal, farmer training, citizen services & subsidies",
    badge: "মূল অধিদপ্তর",
    badgeEn: "Main Dept",
    category: "department",
    url: "https://fisheries.gov.bd",
  },
  {
    name: "BSMIS — মৎস্য তথ্য ব্যবস্থাপনা সিস্টেম",
    nameEn: "BSMIS Fisheries Database",
    desc: "বায়োলজিক্যাল সেন্সাস, খামারি তথ্য, পোনা ও জলাশয়ভিত্তিক জাতীয় পরিসংখ্যান",
    descEn: "Biological census, farmer database, seed & waterbody national statistics",
    badge: "তথ্য ও পরিসংখ্যান",
    badgeEn: "Census & Data",
    category: "statistics",
    url: "https://bsmis.fisheries.gov.bd",
  },
  {
    name: "মৎস্য ও প্রাণিসম্পদ মন্ত্রণালয় (MoFL)",
    nameEn: "Ministry of Fisheries and Livestock (MoFL)",
    desc: "জাতীয় মৎস্য নীতিমালা, সরকারি প্রজ্ঞাপন ও জাতীয় উন্নয়ন প্রকল্প",
    descEn: "National policies, official gazettes & development projects",
    badge: "মন্ত্রণালয়",
    badgeEn: "Ministry",
    category: "ministry",
    url: "https://mofl.gov.bd",
  },
  {
    name: "বাংলাদেশ মৎস্য গবেষণা ইনস্টিটিউট (BFRI)",
    nameEn: "Bangladesh Fisheries Research Institute (BFRI)",
    desc: "কার্প ও দেশীয় মাছের জাত উন্নয়ন, রোগ প্রতিরোধ গবেষণা ও চাষ গাইড",
    descEn: "Fish breed improvement, disease prevention research & farming manuals",
    badge: "গবেষণা",
    badgeEn: "Research",
    category: "research",
    url: "https://bfri.gov.bd",
  },
  {
    name: "কৃষি তথ্য সার্ভিস (AIS)",
    nameEn: "Agriculture Information Service (AIS)",
    desc: "কৃষি ও মৎস্য তথ্য প্রকাশনা, কৃষক রেডিও অনুষ্ঠান ও বিশেষজ্ঞ পরামর্শ",
    descEn: "Agriculture & fisheries publications, radio broadcast & expert advice",
    badge: "কৃষক তথ্য",
    badgeEn: "Farmer Info",
    category: "info",
    url: "https://ais.gov.bd",
  },
  {
    name: "মৎস্য ই-সার্টিফিকেট পোর্টাল",
    nameEn: "Fisheries e-Certificate Portal",
    desc: "হ্যাচারি ও খামার নিবন্ধন, গুণগত পোনা ও মৎস্য পণ্য সনদপত্র সেবা",
    descEn: "Hatchery/farm licensing and quality seed certification services",
    badge: "ডিজিটাল সেবা",
    badgeEn: "e-Services",
    category: "service",
    url: "https://ecertificate.fisheries.gov.bd",
  },
  {
    name: "মৎস্য ও প্রাণিসম্পদ তথ্য দপ্তর (FLID)",
    nameEn: "Fisheries & Livestock Info Dept",
    desc: "মাছ চাষ প্রযুক্তি, খামারিদের নির্দেশিকা ও সচেতনতামূলক প্রকাশনা",
    descEn: "Aquaculture technology, farmer bulletins & awareness publications",
    badge: "প্রকাশনা",
    badgeEn: "Bulletins",
    category: "info",
    url: "https://flid.gov.bd",
  },
  {
    name: "বাংলাদেশ জাতীয় তথ্য বাতায়ন",
    nameEn: "National Web Portal of Bangladesh",
    desc: "উপজেলা মৎস্য দপ্তর ও মাঠপর্যায়ের সকল সরকারি সেবা বাতায়ন",
    descEn: "Upazila and district fisheries offices and public service directory",
    badge: "জাতীয় পোর্টাল",
    badgeEn: "National Portal",
    category: "national",
    url: "https://bangladesh.gov.bd",
  },
] as const;

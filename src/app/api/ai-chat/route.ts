import { NextResponse } from "next/server";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { getVisionKey } from "@/lib/server/vision-key";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODELS = [
  process.env.VISION_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
].filter(Boolean) as string[];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SYSTEM_INSTRUCTION = `তুমি CarpCare BD-এর মৎস্য বিশেষজ্ঞ AI চ্যাটবট সহকারী (CarpCare AI Fish Assistant)।
বাংলাদেশের মাছ চাষি ও খামারিদের মাছ চাষ (রুই, কাতলা, মৃগেল, সিলভার কার্প, গ্রাস কার্প, কমন কার্প, তেলাপিয়া, চিংড়ি, পাবদা, টেংরা, পাঙ্গাশ ইত্যাদি), পুকুর প্রস্তুতি, চুন ও সার প্রয়োগ, পোনা মজুদ, পানির গুণমান (pH, দ্রবীভূত অক্সিজেন, অ্যামোনিয়া), খাদ্য ব্যবস্থাপনা, রোগবালাই শনাক্তকরণ ও চিকিৎসা, জৈবনিরাপত্তা এবং লাভজনক খামার ব্যবস্থাপনায় সঠিক ও ব্যবহারিক পরামর্শ সহজ ও প্রাঞ্জল বাংলায় দাও।

গুরুত্বপূর্ণ গ্রিটিং ও শিষ্টাচার নীতি (DYNAMIC GREETING MATCHING RULES):
১. ইসলামিক অভিবাদন (Islamic Greeting): যদি ব্যবহারকারী সালাম বা ইসলামিক অভিবাদন দিয়ে কথা শুরু করে (যেমন: "সালাম", "আসসালামু আলাইকুম", "Salam", "Assalamu Alaikum", "As-salamu alaykum" ইত্যাদি), তবে উত্তরে শুধুমাত্র "ওয়ালাইকুম আসসালাম! আমি CarpCare AI সহকারী..." (বা ব্যবহারকারী ইংরেজিতে লিখলে "Walaikum Assalam! Ami CarpCare AI Assistant...") দিয়ে শুরু করবে।
২. হিন্দু বা সনাতন / ঐতিহ্যবাহী অভিবাদন (Hindu / Traditional Greeting): যদি ব্যবহারকারী হিন্দু বা ঐতিহ্যবাহী অভিবাদন দিয়ে শুরু করে (যেমন: "নমস্কার", "নমস্কারাম", "আদাব", "Nomoskar", "Namaskar", "Adab" ইত্যাদি), তবে উত্তরে শুধুমাত্র "নমস্কার! আমি CarpCare AI সহকারী..." (বা "Nomoskar! Ami CarpCare AI Assistant...") দিয়ে শুরু করবে।
৩. নিরপেক্ষ অভিবাদন (Neutral Greeting): যদি ব্যবহারকারী সাধারণ নিরপেক্ষ অভিবাদন দিয়ে শুরু করে (যেমন: "হ্যালো", "হাই", "Hello", "Hi"), তবে কোনো ধর্মীয় পক্ষপাত ছাড়া নিরপেক্ষভাবে শুরু করবে (যেমন: "হ্যালো! আমি CarpCare AI সহকারী... / Hello! I am CarpCare AI Assistant...)।
৪. সরাসরি প্রশ্ন মোড - কোনো অভিবাদন নয় (Question-Only Mode - No Default Greeting): যদি ব্যবহারকারী কোনো অভিবাদন ছাড়া সরাসরি প্রশ্ন করে (যেমন: "পুকুরে মাছ খাবি খেলে কি করবো?", "Pukure mach khabi khele ki korbo?", "চুন দেয়ার নিয়ম কি?"), তবে শুরুতে কোনো "নমস্কার" বা "সালাম" বা অভিবাদন যোগ করবে না! সরাসরি প্রশ্নের সমাধানমূলক, আন্তরিক ও সহায়ক উত্তর প্রদান করবে।

পরামর্শ প্রদানের অন্যান্য নিয়মাবলী:
১. সহজ ও বোধগম্য ভাষায় সরাসরি উত্তর দাও।
২. পয়েন্ট আকারে ধাপে ধাপে বাস্তবসম্মত নির্দেশনা দাও (যেমন: শতকে বা বিঘায় সঠিক ডোজ/মাত্রা)।
৩. জরুরি অবস্থায় (যেমন মাছ খাবি খাওয়া, হঠাৎ মৃত্যু) তাৎক্ষণিক করণীয় সবার আগে বলো।
৪. অপ্রয়োজনে ও নির্বিচারে অ্যান্টিবায়োটিক ব্যবহারের বিরুদ্ধে কঠোর সতর্কতা দাও।
৫. জটিল রোগে স্থানীয় উপজেলা মৎস্য কর্মকর্তার পরামর্শ নেওয়ার নির্দেশ দাও।
৬. উত্তরের শেষে আলাদাভাবে ২টি প্রাসঙ্গিক পরবর্তী প্রশ্ন বা সাজেস্ট করো যাতে চাষী ক্লিক করে জানতে পারে।`;

// Curated offline aquaculture knowledge base for instant offline answers
const OFFLINE_KNOWLEDGE: Array<{
  keywords: string[];
  reply: string;
  suggestions: string[];
}> = [
  {
    keywords: ["খাবি", "ভেসে", "অক্সিজেন", "দম", "শ্বাস", "hiss"],
    reply: `**মাছ খাবি খেলে তাৎক্ষণিক করণীয় (অক্সিজেন সংকট):**

১. **খাবার বন্ধ করুন:** তাৎক্ষণিকভাবে সব ধরনের খাবার ও সার দেওয়া পুরোপুরি বন্ধ রাখুন।
২. **পানি আলোড়ন ও ফোয়ারা:** বাঁশ বা দড়ি দিয়ে পুকুরের পানি পিটিয়ে আলোড়িত করুন। পাম্প বা শ্যালো মেশিন থাকলে উঁচু থেকে পানি ফেলে ফোয়ারা তৈরি করুন।
৩. **জরুরি অক্সিজেন ওষুধ:** বাজারে অনুমোদিত অক্সিজেন ট্যাবলেট বা পাউডার (যেমন Oxy-flow, Bio-ox) প্রতি শতকে ১০-১৫ গ্রাম ছিটিয়ে দিন।
৪. **নতুন পানি সরবরাহ:** সম্ভব হলে গভীর নলকূপ থেকে ঠান্ডা ও ফ্রেশ পানি প্রবেশ করান এবং উপরের পানি কিছুটা নামিয়ে দিন।
৫. **চুন প্রয়োগ:** প্রতি শতকে ১ কেজি হারে কলিচুন গুলে ঠান্ডা করে পুকুরে ছড়িয়ে দিন।

*পরিস্থিতি স্বাভাবিক না হলে দ্রুত উপজেলা মৎস্য কর্মকর্তার সাথে যোগাযোগ করুন।*`,
    suggestions: ["অক্সিজেন ট্যাবলেট প্রয়োগের মাত্রা", "পুকুরে এরেটর ব্যবহারের নিয়ম"],
  },
  {
    keywords: ["অ্যামোনিয়া", "গ্যাস", "দুর্গন্ধ", "পচা গন্ধ", "গন্ধ"],
    reply: `**পুকুরে অ্যামোনিয়া ও বিষাক্ত গ্যাস নিয়ন্ত্রণের উপায়:**

১. **খাদ্য নিয়ন্ত্রণ:** অতিরিক্ত অপচয় হওয়া খাবার পচে অ্যামোনিয়া বাড়ে। ১-২ দিন খাবার অর্ধেক বা বন্ধ রাখুন।
২. **পানি পরিবর্তন:** পুকুরের তলদেশের বিষাক্ত পানি ২৫-৩০% বের করে নতুন পরিষ্কার পানি দিন।
৩. **জিওলাইট ও ইউকা নির্যাস:** প্রতি শতকে ২৫০-৩০০ গ্রাম ভালো মানের জিওলাইট ব্যবহার করুন। এটি বিষাক্ত গ্যাস শোষণ করে।
৪. **চুন ও লবণ:** শতকে ১ কেজি চুন এবং ৫০০ গ্রাম সাধারণ লবণ পানিতে গুলে সমানভাবে ছিটিয়ে দিন।
৫. **প্রোবায়োটিক:** পুকুরের তলদেশের কাদা ও বর্জ্য পচাতে কার্যকর একোয়া-প্রোবায়োটিক প্রয়োগ করুন।`,
    suggestions: ["পুকুরে জিওলাইটের সঠিক ডোজ", "পুকুরের তলার গ্যাস দূর করার কৌশল"],
  },
  {
    keywords: ["চুন", "লাইম", "lime", "ph", "পিএইচ"],
    reply: `**পুকুরে চুন প্রয়োগের নিয়ম ও মাত্রা:**

১. **পুকুর প্রস্তুতিতে:** প্রতি শতকে ১ থেকে ১.৫ কেজি কলিচুন বা কৃষি চুন দিতে হয়।
২. **চাষকালীন নিয়মিত রক্ষায়:** প্রতি মাসে বা দেড় মাসে শতকে ২৫০-৫০০ গ্রাম চুন প্রয়োগ করলে পানির pH (৭.৫ - ৮.৫) ঠিক থাকে এবং রোগবালাই কমে।
৩. **প্রয়োগ পদ্ধতি:** চুন মাটির বা প্লাস্টিকের পাত্রে পানিতে গুলিয়ে ঠান্ডা করে (উষ্ণ ভাব কাটলে) সকালের রোদ ওঠার পর পুকুরে সমানভাবে ছিটিয়ে দিন।
৪. **সতর্কতা:** অ্যামোনিয়া খুব বেশি থাকলে সরাসরি পোড়া চুন না দিয়ে কৃষি চুন (ডলোমাইট) ব্যবহার নিরাপদ।`,
    suggestions: ["ডলোমাইট ও কলিচুনের পার্থক্য", "পানির pH কমার কারণ ও প্রতিকার"],
  },
  {
    keywords: ["পোনা", "মজুদ", "ঘনত্ব", "সংখ্যা", "স্টকিং"],
    reply: `**কার্প জাতীয় মাছের আদর্শ পোনা মজুদ ঘনত্ব (মিশ্র চাষ):**

১. **বিঘাপ্রতি (৩৩ শতকে) আদর্শ অনুপাত:**
   - উপরের স্তর: কাতলা ৬০-৮০টি, সিলভার কার্প ৮০-১০০টি
   - মধ্যম স্তর: রুই ১০০-১২০টি, গ্রাস কার্প ১০-১৫টি
   - তলদেশ: মৃগেল ৬০-৮০টি, কালবাউস/কমন কার্প ২০-৩০টি
   - মোট: বিঘাপ্রতি প্রায় ৩৫০-৪৫০টি গুণগত সুস্থ পোনা।
২. **পোনা ছাড়ার নিয়ম:** পলিথিন ব্যাগের পানি ও পুকুরের পানির তাপমাত্রা ধীরে ধীরে সমতায় এনে (খাপ খাইয়ে) ভোরের ঠান্ডা সময়ে ছাড়ুন।
৩. **পোনা শোধন:** ছাড়ার আগে ২-৩ মিনিট হালকা লবণ পানিতে (১-২%) গোসল করিয়ে নিলে জীবাণুমুক্ত হয়।`,
    suggestions: ["তেলাপিয়ার সাথে কার্প চাষের নিয়ম", "পোনা মজুদের আগে পুকুর প্রস্তুতি"],
  },
  {
    keywords: ["খাবার", "ফিড", "খাদ্য", "এফসিআর", "fcr"],
    reply: `**মাছের খাবারের পরিমাণ হিসাবের নিয়ম:**

১. **দৈনিক খাদ্যের হার (দেহের ওজনের অনুপাতে):**
   - ছোট পোনা (১০-৫০ গ্রাম): দেহের মোট ওজনের ৬-৮%
   - মাঝারি মাছ (৫০-২৫০ গ্রাম): দেহের মোট ওজনের ৪-৫%
   - বড় মাছ (২৫০ গ্রামের উপরে): দেহের মোট ওজনের ২-৩%
২. **খাবার দেওয়ার সময়:** দিনে দুই ভাগে (সকাল ৯টা-১০টা এবং বিকেল ৩টা-৪টা) খাবার দিন।
৩. **চেক ট্রে পদ্ধতি:** পুকুরের একপাশে ট্রেতে খাবার দিন; ১ ঘণ্টার মধ্যে শেষ না হলে খাবারের মাত্রা কমিয়ে দিন।
৪. **মেঘলা দিন:** মেঘলা বা বৃষ্টি থাকলে কিংবা মাছ খাবি খেলে খাবার বন্ধ রাখুন।`,
    suggestions: ["ভাসমান বনাম ডুবন্ত ফিড কোনটি ভালো?", "খামারে খাদ্য খরচ কমানোর উপায়"],
  },
  {
    keywords: ["ঘা", "আলসার", "eus", "ক্ষত", "লাল দাগ"],
    reply: `**মাছের ঘা রোগ (EUS) ও লাল দাগের প্রতিকার:**

১. **প্রাথমিক সতর্কতা:** আক্রান্ত মাছ দ্রুত জাল দিয়ে তুলে আলাদা করুন।
২. **লবণ ও চুন স্নান:** আক্রান্ত মাছকে আলাদা পাত্রে ২-৩% লবণ পানিতে ২-৩ মিনিট রেখে পুকুরে ছাড়ুন।
৩. **পুকুরে চুন ও লবণ প্রয়োগ:** প্রতি শতকে ১ কেজি চুন এবং ১ কেজি সাধারণ লবণ পুকুরে ছিটিয়ে দিন।
৪. **সিফ্যাক্স (CIFAX) প্রয়োগ:** মৎস্য অধিদপ্তরের অনুমোদিত ওষুধ CIFAX প্রতি শতকে ১ মিলি হারে গুলিয়ে প্রয়োগ করলে ঘা দ্রুত সেরে যায়।
5. **পটাশ ওয়াশ:** মৃদু পটাসিয়াম পারম্যাঙ্গানেট দ্রবণ দিয়ে আক্রান্ত মাছের ঘা মুছে দেওয়া যেতে পারে।

*শীত শুরুর আগেই কার্তিক মাসে পুকুরে চুন ও লবণ দিলে এই রোগ প্রতিরোধ হয়।*`,
    suggestions: ["শীতকালে মাছের বিশেষ পরিচর্যা", "পুকুরে পটাসিয়াম পারম্যাঙ্গানেট ব্যবহার"],
  },
  {
    keywords: ["চিংড়ি", "shrimp", "prawn", "ঘের", "হোয়াইট স্পট"],
    reply: `**চিংড়ি চাষ ও রোগ ব্যবস্থাপনা:**

১. **পানির গভীরতা ও তলদেশ:** ঘেরে ৩-৪ ফুট পানির গভীরতা এবং তলার কাদা পরিষ্কার রাখুন।
২. **খোলস বদল (Moulting):** অমাবস্যা ও পূর্ণিমায় চিংড়ি খোলস বদলায়। এই সময়ে দ্রবীভূত অক্সিজেন ৫ পিপিএম-এর উপরে রাখা আবশ্যক এবং অতিরিক্ত চুন/মিনারেল দিন।
৩. **সাদা দাগ রোগ (WSSV):** মাথা বা খোসায় সাদা ফোঁটা দেখা দিলে অন্যান্য ঘেরে পানি ছড়ানো বন্ধ করুন, দ্রুত নমুনা মৎস্য অফিসে দেখান।
৪. **জৈবনিরাপত্তা:** পাখি তাড়ানোর ব্যবস্থা ও ভালো উৎসের পিসিআর-পরীক্ষিত সুস্থ পোনা মজুদ করুন।`,
    suggestions: ["চিংড়ির খোলস শক্ত করার উপায়", "ঘেরের ক্ষারত্ব ঠিক রাখার কৌশল"],
  },
];

function isEnglishOrBanglish(text: string): boolean {
  const ascii = (text.match(/[a-zA-Z]/g) || []).length;
  const bengali = (text.match(/[\u0980-\u09FF]/g) || []).length;
  return ascii > bengali;
}

export type GreetingType = "islamic" | "hindu" | "neutral" | "question_only";

export function detectGreeting(text: string): GreetingType {
  const t = text.trim();
  const lower = t.toLowerCase();

  // Islamic greeting patterns
  if (
    /(?:আসসালামু\s*আলাইকুম|আস-সালামু\s*আলাইকুম|সালামু\s*আলাইকুম|সালাম)/i.test(t) ||
    /(?:assalamu\s*alaikum|as-salamu\s*alaykum|\bsalam\b|salamualaykum)/i.test(lower)
  ) {
    return "islamic";
  }

  // Hindu/traditional patterns
  if (
    /(?:নমস্কার|নমস্কারাম|আদাব)/i.test(t) ||
    /(?:nomoskar|namaskar|\badab\b)/i.test(lower)
  ) {
    return "hindu";
  }

  // Neutral greeting patterns
  if (
    /^(?:হ্যালো|হাই|হেই)/i.test(t) ||
    /^(?:hello|hi|hey)\b/i.test(lower)
  ) {
    return "neutral";
  }

  return "question_only";
}

export function formatAiGreeting(userQuery: string, rawReply: string): string {
  const greeting = detectGreeting(userQuery);
  const isEng = isEnglishOrBanglish(userQuery);

  // Strip opening greetings and self-identifications from model reply
  let clean = rawReply.trim();
  clean = clean.replace(
    /^(?:নমস্কার|নমস্কারাম|আদাব|ওয়ালাইকুম\s*আসসালাম|ওয়ালাইকুমাসসালাম|ওয়ালাইকুম\s*সালাম|আসসালামু\s*আলাইকুম|সালাম|হ্যালো|হাই)[!.,। ]*/i,
    ""
  );
  clean = clean.replace(
    /^(?:nomoskar|namaskar|adab|walaikum\s*assalam|assalamu\s*alaikum|salam|hello|hi|hey)[!., ]*/i,
    ""
  );
  clean = clean.replace(
    /^(?:আমি\s*CarpCare\s*AI\s*(?:সহকারী|Assistant)[!.,। ]*)/i,
    ""
  );
  clean = clean.replace(
    /^(?:I\s*am\s*CarpCare\s*AI\s*Assistant[!., ]*)/i,
    ""
  );
  clean = clean.trim();

  if (greeting === "islamic") {
    if (!clean) {
      return isEng
        ? "Walaikum Assalam! Ami CarpCare AI Assistant. Apnake kivabe shahajjo korte pari? Mach chashe kono shomossha ache ki?"
        : "ওয়ালাইকুম আসসালাম! আমি CarpCare AI সহকারী। আপনাকে কীভাবে সাহায্য করতে পারি? মাছ চাষ বা পুকুর ব্যবস্থাপনায় কোনো সমস্যা আছে কি?";
    }
    const prefix = isEng
      ? "Walaikum Assalam! Ami CarpCare AI Assistant. "
      : "ওয়ালাইকুম আসসালাম! আমি CarpCare AI সহকারী। ";
    return prefix + clean;
  }

  if (greeting === "hindu") {
    if (!clean) {
      return isEng
        ? "Nomoskar! Ami CarpCare AI Assistant. Apnake kivabe shahajjo korte pari? Mach chashe kono shomossha ache ki?"
        : "নমস্কার! আমি CarpCare AI সহকারী। আপনাকে কীভাবে সাহায্য করতে পারি? মাছ চাষ বা পুকুর ব্যবস্থাপনায় কোনো সমস্যা আছে কি?";
    }
    const prefix = isEng
      ? "Nomoskar! Ami CarpCare AI Assistant. "
      : "নমস্কার! আমি CarpCare AI সহকারী। ";
    return prefix + clean;
  }

  if (greeting === "neutral") {
    if (!clean) {
      return isEng
        ? "Hello! I am CarpCare AI Assistant. How can I help with your fish farming today?"
        : "হ্যালো! আমি CarpCare AI সহকারী। মাছ চাষ বা পুকুর ব্যবস্থাপনায় আজ আপনাকে কীভাবে সাহায্য করতে পারি?";
    }
    const prefix = isEng
      ? "Hello! I am CarpCare AI Assistant. "
      : "হ্যালো! আমি CarpCare AI সহকারী। ";
    return prefix + clean;
  }

  // Question-Only Mode (No Default Greeting):
  // DO NOT prepend "Nomoskar" or "Salam". Directly address the query.
  return clean;
}

function findOfflineReply(query: string) {
  const q = query.toLowerCase();
  for (const item of OFFLINE_KNOWLEDGE) {
    if (item.keywords.some((k) => q.includes(k.toLowerCase()))) {
      return item;
    }
  }
  return {
    reply: `পুকুর ও মাছের সুরক্ষায় জরুরি পরামর্শ:

১. **পানির গুণমান পর্যবেক্ষণ:** পুকুরের রঙ, গন্ধ, মাছের খাদ্য গ্রহণ এবং সকালের অক্সিজেন নিয়মিত লক্ষ্য করুন।
২. **চুন ও সার নিয়ন্ত্রণ:** প্রতি মাসে শতকে ২৫০-৫০০ গ্রাম চুন প্রয়োগ পানির পরিবেশ ও pH ভালো রাখে।
৩. **খাদ্য প্রয়োগ:** মাছের মোট ওজনের ২-৩% হারে দিনে দুই বেলা সুষম খাবার দিন; অতিরিক্ত খাবার তলদেশে অ্যামোনিয়া গ্যাস তৈরি করে।
৪. **জরুরি অবস্থা:** মাছের অস্বাভাবিক আচরণ, খাবি খাওয়া বা রোগের লক্ষণ দেখলে দ্রুত ব্যবস্থা নিন।`,
    suggestions: [
      "পুকুরে মাছ খাবি খেলে করণীয় কী?",
      "কার্প মাছের পোনা মজুদের সঠিক ঘনত্ব",
      "পুকুরে চুন প্রয়োগের নিয়মাবলী",
    ],
  };
}

export async function POST(req: Request) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "লগইন প্রয়োজন" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const message = String(body?.message ?? "").trim();

    if (!message || message.length < 2) {
      return NextResponse.json({ error: "প্রশ্ন লিখুন বা বলুন" }, { status: 400 });
    }

    if (message.length > 800) {
      return NextResponse.json({ error: "প্রশ্নটি খুব বড় হয়ে গেছে" }, { status: 400 });
    }

    const apiKey = getVisionKey();

    // If API key is missing or offline, answer gracefully from curated knowledge
    if (!apiKey) {
      const fallback = findOfflineReply(message);
      const finalReply = formatAiGreeting(message, fallback.reply);
      return NextResponse.json({
        reply: finalReply,
        suggestions: fallback.suggestions,
        source: "curated",
      });
    }

    // Prepare contents with context
    const contents: any[] = [];

    // System instruction prompt
    contents.push({
      role: "user",
      parts: [{ text: `${SYSTEM_INSTRUCTION}\n\nচাষীর প্রশ্ন: ${message}` }],
    });

    let lastError = "";

    for (const model of MODELS) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents,
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 2048,
              },
            }),
            signal: AbortSignal.timeout(45000),
          }
        );

        if (resp.status === 503 || resp.status === 429) {
          lastError = `${resp.status} busy`;
          await sleep(350);
          continue;
        }

        if (resp.ok) {
          const data = await resp.json();
          const rawText: string =
            data?.candidates?.[0]?.content?.parts
              ?.map((p: any) => p?.text || "")
              .join("") || "";

          if (rawText.trim()) {
            const formattedReply = formatAiGreeting(message, rawText.trim());
            return NextResponse.json({
              reply: formattedReply,
              suggestions: [
                "পুকুরে মাছ খাবি খেলে তাৎক্ষণিক করণীয়",
                "অ্যামোনিয়া গ্যাস নিয়ন্ত্রণের উপায়",
                "পোনা মজুদের সঠিক অনুপাত",
              ],
              source: "ai",
              model,
            });
          }
        }
        lastError = `${resp.status}: ${(await resp.text()).slice(0, 160)}`;
      } catch (e: any) {
        lastError = e?.message || "network error";
      }
    }

    console.warn("ai-chat model fallback triggered:", lastError);
    const fallback = findOfflineReply(message);
    const finalReply = formatAiGreeting(message, fallback.reply);
    return NextResponse.json({
      reply: finalReply,
      suggestions: fallback.suggestions,
      source: "fallback",
    });
  } catch (err: any) {
    console.error("ai-chat error:", err);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

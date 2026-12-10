export interface LearningItem {
  title: string;
  titleBn: string;
  category: string;
  categoryBn: string;
  content: string;
  contentBn: string;
  voiceTextBn: string;
  icon: string;
}

export const LEARNING_DATA: LearningItem[] = [
  {
    title: "Introduction to Carp Polyculture",
    titleBn: "কার্প মিশ্র চাষ পরিচিতি",
    category: "carp",
    categoryBn: "কার্প মাছ চাষ",
    icon: "fish",
    content:
      "Polyculture of major carp (Rui, Catla, Mrigal) with Silver Carp, Grass Carp, and Common Carp is the traditional and most productive system in Bangladesh. Different species use different feeding niches in the pond.",
    contentBn:
      "বাংলাদেশে রুই, কাতলা, মৃগেল প্রভৃতি প্রধান কার্প মাছের সাথে সিলভার কার্প, গ্রাস কার্প ও কমন কার্পের মিশ্র চাষ সবচেয়ে বেশি প্রচলিত ও উৎপাদনশীল। প্রতিটি মাছ পুকুরের ভিন্ন ভিন্ন স্তরে বাস করে এবং ভিন্ন খাদ্য গ্রহণ করে, ফলে পুকুরের প্রাকৃতিক খাদ্যের সুষ্ঠু ব্যবহার হয়।",
    voiceTextBn:
      "কার্প মিশ্র চাষে রুই, কাতলা, মৃগেল, সিলভার কার্প, গ্রাস কার্প ও কমন কার্প একসাথে পালন করা হয়। এতে পুকুরের উপর, মাঝ ও নিচ—তিন স্তরের খাদ্য ব্যবহার হয়ে উৎপাদন বেশি হয়।",
  },
  {
    title: "Rui (Rohu) — Labeo rohita",
    titleBn: "রুই — Labeo rohita",
    category: "carp",
    categoryBn: "কার্প মাছ চাষ",
    icon: "fish",
    content:
      "Rui is a column feeder that eats phytoplankton and submerged plants. It is the most popular eating fish in Bangladesh. Stocking rate is typically 30-40% in polyculture.",
    contentBn:
      "রুই পানির মাঝের স্তরে বাস করে এবং শ্যাওলা ও অন্যান্য প্রাকৃতিক কণা খেয়ে থাকে। বাংলাদেশে এটি সবচেয়ে জনপ্রিয় মাছ। মিশ্র চাষে ৩০-৪০% হারে মজুদ করা হয়।",
    voiceTextBn:
      "রুই মাঝের স্তরের মাছ। এটি শ্যাওলা খায়। মিশ্র চাষে ৩০ থেকে ৪০ শতাংশ হারে ছাড়ুন।",
  },
  {
    title: "Catla — Gibelion catla",
    titleBn: "কাতলা — Catla catla",
    category: "carp",
    categoryBn: "কার্প মাছ চাষ",
    icon: "fish",
    content:
      "Catla is a surface and upper-column feeder eating zooplankton. Stocking 20-30% in polyculture. Fast growth, market size 1-2 kg within 1 year.",
    contentBn:
      "কাতলা পানির উপরের স্তরে বাস করে এবং প্রাণিকণা (জুপ্ল্যাঙ্কটন) খায়। এটি দ্রুত বৃদ্ধি পায়। ১ বছরে ১-২ কেজি ওজনের হয়। মিশ্র চাষে ২০-৩০% হারে ছাড়ুন।",
    voiceTextBn:
      "কাতলা উপরের স্তরের মাছ, দ্রুত বাড়ে। ২০ থেকে ৩০ শতাংশ হারে মজুদ করুন।",
  },
  {
    title: "Mrigal — Cirrhinus cirrhosus",
    titleBn: "মৃগেল — Cirrhinus cirrhosus",
    category: "carp",
    categoryBn: "কার্প মাছ চাষ",
    icon: "fish",
    content: "Mrigal is a bottom feeder eating detritus. Stocking 20-30%.",
    contentBn:
      "মৃগেল পুকুরের নিচের স্তরে বাস করে এবং পচা জৈব পদার্থ খায়। মিশ্র চাষে ২০-৩০% হারে ছাড়ুন।",
    voiceTextBn: "মৃগেল নিচের স্তরে থাকে ও পচা জিনিস খায়। ২০-৩০ শতাংশ ছাড়ুন।",
  },
  {
    title: "Pond Preparation",
    titleBn: "পুকুর প্রস্তুতি",
    category: "pond_prep",
    categoryBn: "পুকুর প্রস্তুতি",
    icon: "shovel",
    content:
      "Pond preparation includes: drying the pond, removing predators, liming (1 kg/bigha to 1 kg/shotok depending on pH), and fertilization to grow plankton before stocking.",
    contentBn:
      "পুকুর প্রস্তুতির ধাপ: পুকুর শুকানো, রাক্ষুসে মাছ সরানো, চুন প্রয়োগ (১ কেজি/শতক), পানি ভরার পর গোবর/সার দিয়ে প্লাঙ্কটন তৈরি করা। পোনা ছাড়ার আগে পানির রঙ সবুজ হয়ে গেলে বুঝবেন তৈরি।",
    voiceTextBn:
      "পুকুর প্রস্তুতিতে পুকুর শুকান, রাক্ষুসে মাছ সরান, চুন দিন, পানি ভরে সার দিন। পানি হালকা সবুজ হলে পোনা ছাড়ুন।",
  },
  {
    title: "Stocking Best Practices",
    titleBn: "মজুদের সঠিক নিয়ম",
    category: "stocking",
    categoryBn: "মজুদ ব্যবস্থাপনা",
    icon: "layers",
    content:
      "Stock healthy fingerlings (3-5 inch) in the morning or evening. Acclimatize fry to pond water for 30 minutes before release. Density: 300-500 per bigha for semi-intensive polyculture.",
    contentBn:
      "সুস্থ সবল ৩-৫ ইঞ্চি পোনা সকাল বা বিকেলে ছাড়ুন। পোনার ব্যাগ পুকুরের পানিতে ৩০ মিনিট ভাসিয়ে তাপমাত্রা মিলিয়ে নিন, তারপর ছেড়ে দিন। আধা-নিবিড় চাষে প্রতি বিঘায় ৩০০-৫০০ টি পোনা ছাড়ুন।",
    voiceTextBn:
      "৩-৫ ইঞ্চি সুস্থ পোনা সকাল বা বিকেলে ছাড়ুন। ৩০ মিনিট ব্যাগ ভাসিয়ে পানির তাপমাত্রা মিলিয়ে নিন।",
  },
  {
    title: "Feeding Management",
    titleBn: "খাদ্য ব্যবস্থাপনা",
    category: "feeding",
    categoryBn: "খাদ্য ব্যবস্থাপনা",
    icon: "cookie",
    content:
      "Use supplementary feed (rice bran, mustard oil cake, floating pellets) at 2-5% body weight daily. Feed in one or two fixed locations. Check if fish are feeding normally.",
    contentBn:
      "সম্পূরক খাদ্য হিসেবে চালের কুঁড়া, সরিষার খৈল, অথবা ফ্লোটিং পেলেট দিন। দৈনিক দেহের ওজনের ২-৫% পরিমাণ খাদ্য দিন। নির্দিষ্ট জায়গায় দিন এবং মাছ খাচ্ছে কিনা লক্ষ্য করুন।",
    voiceTextBn:
      "দিনে দুবার নির্দিষ্ট জায়গায় খাবার দিন—দেহের ওজনের ২-৫%। মাছ না খেলে বুঝবেন সমস্যা আছে।",
  },
  {
    title: "Water Quality Basics",
    titleBn: "পানির গুণমানের মূল বিষয়",
    category: "water",
    categoryBn: "পানির গুণমান",
    icon: "droplet",
    content:
      "Good water: pH 6.5-8.5, DO 5+ mg/L, Ammonia < 0.05 mg/L, Transparency 25-40 cm. Check water color, smell, and fish behavior daily.",
    contentBn:
      "ভালো পানির লক্ষণ: পিএইচ ৬.৫-৮.৫, দ্রবীভূত অক্সিজেন ৫ মিলিগ্রাম/লিটারের বেশি, অ্যামোনিয়া ০.০৫-এর নিচে, স্বচ্ছতা ২৫-৪০ সেন্টিমিটার। রোজ পানির রঙ, গন্ধ ও মাছের আচরণ লক্ষ্য করুন।",
    voiceTextBn:
      "পানির রঙ হালকা সবুজ, কোনো গন্ধ নেই—এটা ভালো। বাজে গন্ধ হলে বুঝবেন অ্যামোনিয়া বাড়ছে।",
  },
  {
    title: "Recognizing Diseases Early",
    titleBn: "রোগ প্রাথমিকভাবে চেনা",
    category: "disease",
    categoryBn: "রোগ ব্যবস্থাপনা",
    icon: "stethoscope",
    content:
      "Look for: reduced feeding, abnormal swimming, gasping, rubbing, spots, ulcers, frayed fins, excess mucus, sudden deaths. Early action saves the stock.",
    contentBn:
      "মাছ কম খাওয়া, অস্বাভাবিক সাঁতার, পানির উপর হাঁফান, পাথরে ঘষা, দাগ-ঘা, পাখনা ক্ষয়, অতিরিক্ত মিউকাস, হঠাৎ মৃত্যু—এগুলো রোগের প্রাথমিক লক্ষণ। দ্রুত ব্যবস্থা নিলে অনেক মাছ বাঁচানো যায়।",
    voiceTextBn:
      "প্রতিদিন খাবার দেওয়ার সময় লক্ষ্য করুন—মাছ ঠিকমতো খাচ্ছে কিনা, উপরে ভাসছে কিনা, ঘষছে কিনা।",
  },
  {
    title: "Biosecurity on the Farm",
    titleBn: "খামারে বায়োসিকিউরিটি",
    category: "biosecurity",
    categoryBn: "বায়োসিকিউরিটি",
    icon: "shield-check",
    content:
      "Quarantine new fish for 7-14 days. Disinfect equipment and nets. Restrict visitors. Dispose of dead fish away from the pond. Source fingerlings from trusted hatcheries.",
    contentBn:
      "নতুন মাছ ৭-১৪ দিন আলাদা রাখুন। জাল-সরঞ্জাম পটাস/ব্লিচিং দিয়ে ধুয়ে ব্যবহার করুন। বাইরের লোককে পুকুরের পানিতে নামতে দেবেন না। মৃত মাছ পুঁতে ফেলুন। স্বীকৃত হ্যাচারি থেকে পোনা নিন।",
    voiceTextBn:
      "নতুন মাছ আলাদা রাখুন, জাল জীবাণুমুক্ত করুন, মৃত মাছ পুঁতে ফেলুন, ভালো হ্যাচারি থেকে পোনা নিন।",
  },
  {
    title: "Harvesting & Marketing",
    titleBn: "আহরণ ও বিক্রি",
    category: "harvest",
    categoryBn: "আহরণ",
    icon: "shopping-bag",
    content:
      "Harvest partially (seining) or fully when fish reach market size (0.5-2 kg depending on species). Use proper nets; harvest during cool hours; plan sale before harvesting.",
    contentBn:
      "মাছ বাজার আকারের (০.৫-২ কেজি) হলে জাল টেনে আংশিক বা সম্পূর্ণ আহরণ করুন। ঠাণ্ডা সময়ে (সকাল/বিকেল) আহরণ করুন। আহরণের আগে বিক্রির ব্যবস্থা করে রাখুন যাতে মাছ বেশিক্ষণ বাইরে না থাকে।",
    voiceTextBn:
      "মাছ বাজার আকারের হলে সকাল বা বিকেলে জাল টানুন। আহরণের আগেই বিক্রির ব্যবস্থা রাখুন।",
  },
  {
    title: "Farm Economics",
    titleBn: "খামারের হিসাব-নিকাশ",
    category: "economics",
    categoryBn: "অর্থনীতি",
    icon: "calculator",
    content:
      "Keep track of: fingerling cost, feed cost, lime/chemical cost, labour cost, lease cost, treatment cost, and sale value. Calculate net profit at harvest.",
    contentBn:
      "প্রতিটি চক্রের খরচ লিখে রাখুন: পোনা, খাদ্য, চুন/ওষুধ, শ্রম, লিজ, চিকিৎসা। বিক্রির পর মোট বিক্রয় থেকে মোট খরচ বাদ দিলে লাভ পাবেন। রোগের কারণে অতিরিক্ত খরচ ও কম বিক্রয়—এটাই ক্ষতির হিসাব।",
    voiceTextBn:
      "সব খরচ লিখে রাখুন এবং বিক্রয়ের হিসাব রাখুন। তাহলে লাভ-ক্ষতি বুঝতে পারবেন।",
  },
];

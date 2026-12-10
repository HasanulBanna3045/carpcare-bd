/**
 * Offline / graceful-degradation analysis for the AI Fish Scanner.
 * Used when the Gemini vision service is unreachable (no internet, expired
 * token, quota). Keeps the farmer's workflow usable without a network and
 * never presents itself as a confirmed diagnosis.
 */
export interface FishAnalysis {
  disease_name: string;
  confidence: string;
  cause: string;
  symptoms: string[];
  treatment: string[];
  medicine: string;
  urgency: string;
  immediate_action: string;
}

export function localFallbackAnalysis(): FishAnalysis {
  return {
    disease_name: "সাধারণ পানির গুণমানজনিত সমস্যা বা ব্যাকটেরিয়াল সংক্রমণ (সম্ভাব্য)",
    confidence: "নিশ্চয়তা নির্ধারণ করা যায়নি",
    cause:
      "ছবি বিশ্লেষণ ছাড়া নিশ্চিত হওয়া যায়নি। সাধারণত পানির গুণমান খারাপ (কম অক্সিজেন, বেশি অ্যামোনিয়া), আঘাত, বা ব্যাকটেরিয়া/ছত্রাক সংক্রমণে মাছের চামড়ায় ঘা, লাল দাগ, পাখনা ক্ষয় দেখা দেয়।",
    symptoms: [
      "শরীরে ঘা বা লাল দাগ",
      "পাখনা ক্ষয় বা সাদা আস্তরণ",
      "মাছ পানির উপরে ভেসে থাকা বা কম খাওয়া",
      "অতিরিক্ত মিউকাস বা ছত্রাকের মতো বৃদ্ধি",
    ],
    treatment: [
      "পুকুরের ২০-৩০% পানি পরিবর্তন করুন",
      "এরেটর/ফোয়ারা চালিয়ে অক্সিজেন বাড়ান",
      "প্রতি শতকে ১ কেজি হারে চুন প্রয়োগ করুন",
      "১-৩ গ্রাম/লিটার হারে লবণ স্নান দিন (আক্রান্ত মাছ আলাদা করে)",
      "আক্রান্ত ও মৃত মাছ দ্রুত আলাদা করে সরান",
    ],
    medicine:
      "নির্দিষ্ট ওষুধ ছবি বিশ্লেষণ ছাড়া নির্ধারণ করা যায়নি — উপজেলা মৎস্য কর্মকর্তার পরামর্শ নিন। অপ্রয়োজনে অ্যান্টিবায়োটিক ব্যবহার করবেন না।",
    urgency: "মাঝারি",
    immediate_action:
      "১) পুকুরের পানির রঙ, গন্ধ ও মাছের আচরণ লক্ষ্য করুন। ২) ২০-৩০% পানি পরিবর্তন করুন ও এরেটর চালান। ৩) আক্রান্ত মাছ আলাদা করুন। ৪) উপজেলা মৎস্য কর্মকর্তার সাথে যোগাযোগ করুন (হটলাইন 16186)।",
  };
}

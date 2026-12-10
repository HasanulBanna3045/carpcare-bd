"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import VoiceGuide from "@/components/VoiceGuide";
import { GOV_RESOURCES } from "@/lib/constants";
import { useLang } from "@/components/LanguageProvider";
import {
  Building2,
  ExternalLink,
  Search,
  CheckCircle2,
  Globe,
  Info,
  ShieldCheck,
} from "lucide-react";

const CATEGORIES = [
  { id: "all", bn: "সকল পোর্টাল", en: "All Portals" },
  { id: "department", bn: "মূল অধিদপ্তর ও মন্ত্রণালয়", en: "Departments & Ministries" },
  { id: "statistics", bn: "তথ্য ও পরিসংখ্যান", en: "Data & Statistics" },
  { id: "research", bn: "মৎস্য গবেষণা", en: "Research & Breeding" },
  { id: "service", bn: "ডিজিটাল সনদ ও সেবা", en: "e-Services & Licenses" },
  { id: "info", bn: "কৃষক তথ্য ও প্রকাশনা", en: "Publications & Extension" },
] as const;

export default function GovResourcesPage() {
  const { lang, pick } = useLang();
  const isEn = lang === "en";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filteredResources = GOV_RESOURCES.filter((r) => {
    const matchesCat =
      activeCategory === "all" ||
      r.category === activeCategory ||
      (activeCategory === "department" && (r.category === "department" || r.category === "ministry" || r.category === "national"));

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.nameEn.toLowerCase().includes(q) ||
      r.desc.toLowerCase().includes(q) ||
      r.descEn.toLowerCase().includes(q) ||
      r.url.toLowerCase().includes(q);

    return matchesCat && matchesSearch;
  });

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-sky text-sky-ink flex items-center justify-center shadow-xs">
              <Building2 size={24} />
            </span>
            <h1 className="text-leaf-deep text-[26px] sm:text-[30px] font-bold">
              {pick("সরকারি তথ্য ও সেবা", "Government Information & Services")}
            </h1>
          </div>
          <p className="text-muted mt-1 text-[17px]">
            {pick(
              "মৎস্য অধিদপ্তর (DoF), BSMIS, মন্ত্রণালয় ও গবেষণা ইনস্টিটিউটের অফিসিয়াল পোর্টাল",
              "Official portals of Department of Fisheries (DoF), BSMIS, MoFL & Research Institutes"
            )}
          </p>
        </div>
        <VoiceGuide
          text={pick(
            "এখানে বাংলাদেশ সরকারের মৎস্য অধিদপ্তর, বিএসএমআইএস, মৎস্য গবেষণা ইনস্টিটিউট এবং মন্ত্রণালয়ের অফিসিয়াল ওয়েবসাইটের সরাসরি লিংক দেওয়া আছে। লিংকে ক্লিক করে আপনি সরকারি প্রণোদনা, প্রশিক্ষণ ও নতুন নির্দেশিকা জানতে পারবেন।",
            "Here you will find official links to Bangladesh Department of Fisheries, BSMIS, research institutes and the Ministry. Click any link to explore services, subsidies and guidelines."
          )}
        />
      </div>

      {/* Official Notice Banner */}
      <div className="card p-4.5 bg-gradient-to-r from-sky via-mint to-leaf-softer border border-sky-200 mb-6 flex items-start gap-3">
        <Globe className="text-sky-ink shrink-0 mt-0.5" size={24} />
        <div className="text-[16px] text-ink-soft leading-relaxed">
          <strong className="text-leaf-deep">
            {pick("নির্ভরযোগ্য সরকারি সূত্র:", "Verified Official Sources:")}{" "}
          </strong>
          {pick(
            "এই পোর্টালগুলো গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের মৎস্য ও প্রাণিসম্পদ মন্ত্রণালয় এবং তথ্য বাতায়নের অংশ। লিংকে ক্লিক করলে ব্রাউজারের নতুন ট্যাবে অফিসিয়াল ওয়েবসাইট খুলবে (ইন্টারনেট সংযোগ প্রয়োজন)।",
            "These portals are verified official resources from the Ministry of Fisheries and Livestock, Government of Bangladesh. Clicking any portal opens the official website in a new tab (requires internet)."
          )}
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="card p-4 mb-6 space-y-3">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            className="input !py-2.5 pl-10 text-[16.5px] rounded-xl"
            placeholder={pick(
              "পোর্টাল বা সেবা খুঁজুন (যেমন: BSMIS, প্রণোদনা, লাইসেন্স, DoF)...",
              "Search portal or service (e.g. BSMIS, license, training, DoF)..."
            )}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`text-[14px] font-semibold px-3 py-1.5 rounded-full whitespace-nowrap transition ${
                activeCategory === cat.id
                  ? "bg-leaf text-white shadow-2xs"
                  : "bg-[#f1f6f3] text-ink-soft hover:bg-leaf-soft"
              }`}
            >
              {isEn ? cat.en : cat.bn}
            </button>
          ))}
        </div>
      </div>

      {/* Portals Grid */}
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        {filteredResources.map((r) => (
          <a
            key={r.url}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card card-hover p-5 flex flex-col justify-between gap-4 border border-emerald-100/90 hover:border-emerald-300 transition group"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="w-11 h-11 rounded-xl bg-sky text-sky-ink grid place-items-center shrink-0 group-hover:bg-mint group-hover:text-mint-ink transition">
                  <ExternalLink size={20} />
                </span>
                <span className="chip chip-teal text-[12px] font-bold py-0.5 px-2">
                  {isEn ? r.badgeEn : r.badge}
                </span>
              </div>

              <h2 className="text-[20px] font-bold text-ink group-hover:text-leaf-deep transition leading-snug">
                {isEn ? r.nameEn : r.name}
              </h2>
              <p className="text-[15.5px] text-ink-soft mt-1.5 leading-snug">
                {isEn ? r.descEn : r.desc}
              </p>
            </div>

            <div className="pt-3 border-t border-soft flex items-center justify-between text-[14px]">
              <span className="text-muted font-mono truncate max-w-[200px]">
                {r.url.replace("https://", "")}
              </span>
              <span className="text-leaf-deep font-bold flex items-center gap-1 group-hover:underline">
                <span>{pick("ওয়েবসাইটে যান", "Visit Portal")}</span>
                <span>→</span>
              </span>
            </div>
          </a>
        ))}
      </div>

      {filteredResources.length === 0 && (
        <div className="card p-10 text-center text-muted">
          <Info size={36} className="mx-auto mb-2 opacity-50" />
          <div className="text-[18px] font-bold text-ink">
            {pick("কোনো পোর্টাল পাওয়া যায়নি", "No portals matched your search")}
          </div>
          <p className="text-[15px] mt-1">
            {pick("অন্য কিওয়ার্ড লিখে চেষ্টা করুন।", "Try searching with different keywords.")}
          </p>
        </div>
      )}
    </AppShell>
  );
}

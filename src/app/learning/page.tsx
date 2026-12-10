"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import VoiceGuide from "@/components/VoiceGuide";
import {
  GraduationCap,
  BookOpen,
  ChevronRight,
  Search,
  Loader2,
} from "lucide-react";

interface Topic {
  id: string;
  title: string;
  titleBn: string;
  category: string;
  categoryBn: string;
  content: string;
  contentBn: string;
  voiceTextBn?: string;
}

export default function LearningPage() {
  const [me, setMe] = useState<any>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("");
  const [openTopic, setOpenTopic] = useState<Topic | null>(null);

  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
    apiGet<any>("/api/learning")
      .then((res) => {
        const d = res.data || {};
        setTopics(d.topics || []);
        setLoading(false);
      });
  }, []);

  const categories = Array.from(new Set(topics.map((t) => t.categoryBn)));
  const filtered = topics.filter((t) => {
    const matchesCat = !activeCat || t.categoryBn === activeCat;
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      t.titleBn.toLowerCase().includes(q) ||
      t.contentBn.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-leaf-deep flex items-center gap-2">
            <GraduationCap size={32} /> শিক্ষা
          </h1>
          <p className="text-muted mt-1 text-[17px]">
            মাছ চাষ বিষয়ক সহজ গাইড
          </p>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={22} />
        <input
          className="input pl-12"
          placeholder="খুঁজুন..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
        <button
          onClick={() => setActiveCat("")}
          className={`px-4 py-2 rounded-full font-semibold text-[16px] whitespace-nowrap ${
            !activeCat ? "bg-leaf text-white" : "bg-white border border-soft"
          }`}
        >
          সব
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCat(c)}
            className={`px-4 py-2 rounded-full font-semibold text-[16px] whitespace-nowrap ${
              activeCat === c
                ? "bg-leaf text-white"
                : "bg-white border border-soft text-ink-soft"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="spin text-leaf" size={40} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center text-muted">
          কোনো টপিক পাওয়া যায়নি
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {filtered.map((t) => (
            <button
              key={t.id}
              onClick={() => setOpenTopic(t)}
              className="card p-4 text-left hover:shadow-md transition flex items-start gap-3"
            >
              <div className="w-12 h-12 rounded-xl bg-leaf-soft text-leaf-deep flex items-center justify-center shrink-0">
                <BookOpen size={22} />
              </div>
              <div className="flex-1">
                <div className="chip chip-aqua text-[13px] mb-1">
                  {t.categoryBn}
                </div>
                <div className="text-[19px] font-bold text-ink leading-snug">
                  {t.titleBn}
                </div>
                <div className="text-[15px] text-muted line-clamp-2 mt-1">
                  {t.contentBn.slice(0, 100)}...
                </div>
              </div>
              <ChevronRight className="text-leaf-deep shrink-0" size={22} />
            </button>
          ))}
        </div>
      )}

      {openTopic && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setOpenTopic(null)}
        >
          <div
            className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="chip chip-aqua mb-2">{openTopic.categoryBn}</div>
                <h2 className="text-[24px] font-bold text-leaf-deep leading-tight">
                  {openTopic.titleBn}
                </h2>
              </div>
              <button
                onClick={() => setOpenTopic(null)}
                className="p-2 rounded-lg hover:bg-leaf-soft"
              >
                ✕
              </button>
            </div>

            <div className="mb-4">
              <VoiceGuide
                text={openTopic.voiceTextBn || openTopic.contentBn}
                size="md"
              />
            </div>

            <div className="text-[18px] leading-[1.7] text-ink whitespace-pre-wrap">
              {openTopic.contentBn}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

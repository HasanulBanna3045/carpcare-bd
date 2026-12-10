"use client";

import { useRef, useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import VoiceGuide from "@/components/VoiceGuide";
import AiChatbotTab from "@/components/AiChatbotTab";
import { VOICE_TEXTS } from "@/lib/i18n";
import {
  ScanLine,
  Camera,
  Image as ImageIcon,
  Loader2,
  AlertTriangle,
  Fish,
  Sparkles,
  Bot,
  MessageSquare,
} from "lucide-react";

interface ScanResult {
  disease_name: string;
  confidence: string;
  cause: string;
  symptoms: string[];
  treatment: string[];
  medicine: string;
  urgency: string;
  immediate_action: string;
}

export default function ScannerPage() {
  const [me, setMe] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"scanner" | "chatbot">("scanner");

  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [source, setSource] = useState<"ai" | "offline">("ai");
  const [note, setNote] = useState("");
  const [ponds, setPonds] = useState<any[]>([]);

  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
    apiGet<any>("/api/ponds").then((r) => setPonds(r.data?.ponds || []));

    // Support deep-linking to chatbot tab via ?tab=chatbot
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (tabParam === "chatbot") {
        setActiveTab("chatbot");
      }
    }
  }, []);

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setImageFile(file);
    setResult(null);
    setError("");
  }

  async function analyze() {
    if (!imageFile) return;
    setAnalyzing(true);
    setError("");
    setResult(null);
    setSource("ai");
    setNote("");
    try {
      const form = new FormData();
      form.append("image", imageFile);
      const res = await fetch("/api/scan-fish", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (res.status === 422 || data.error === "unclear_image") {
        setError(
          "মাছের স্পষ্ট ছবি দিন। আলো ভালো রাখুন, মাছের পুরো শরীর ও ক্ষতস্থান স্পষ্ট দেখা যাক।"
        );
        return;
      }
      if (!res.ok && !data.result) {
        throw new Error(data.error || "বিশ্লেষণ করা যায়নি");
      }
      const r = data.result;
      if (!r || !r.disease_name) {
        setError(
          "মাছের স্পষ্ট ছবি দিন। আলো ভালো রাখুন, মাছের পুরো শরীর ও ক্ষতস্থান স্পষ্ট দেখা যাক।"
        );
        return;
      }
      setResult(r);
      setSource(data.source === "ai" ? "ai" : "offline");
      if (data.note) setNote(data.note);
    } catch (err: any) {
      setError(err?.message || "বিশ্লেষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setAnalyzing(false);
    }
  }

  function reset() {
    setImagePreview(null);
    setImageFile(null);
    setResult(null);
    setError("");
    setNote("");
    setSource("ai");
  }

  function urgencyColor(urg?: string): string {
    if (!urg) return "chip";
    const u = urg.toLowerCase();
    if (u.includes("অতি") || u.includes("high") || u.includes("emergency"))
      return "chip-danger";
    if (u.includes("জরুরি") || u.includes("medium")) return "chip-warn";
    return "chip";
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      {/* ---------- Main Title Header ---------- */}
      <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-leaf text-white flex items-center justify-center shadow-xs">
              <Sparkles size={22} />
            </span>
            <h1 className="text-leaf-deep text-[28px] sm:text-[32px] font-bold">
              AI Fish
            </h1>
          </div>
          <p className="text-muted mt-1 text-[17px]">
            মাছের রোগ স্ক্যানার ও ভয়েস AI চ্যাটবট সহকারী
          </p>
        </div>
        <VoiceGuide text={VOICE_TEXTS.scanner.bn} />
      </div>

      {/* ---------- Sub-Sections / Tabs Navigation Bar ---------- */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white border border-soft shadow-xs mb-5">
        <button
          type="button"
          onClick={() => setActiveTab("scanner")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-[17px] sm:text-[18px] transition ${
            activeTab === "scanner"
              ? "bg-leaf text-white shadow-xs"
              : "text-ink-soft hover:bg-leaf-softer"
          }`}
          aria-selected={activeTab === "scanner"}
        >
          <ScanLine size={20} />
          <span>AI Scanner</span>
          <span className="hidden sm:inline text-[13.5px] opacity-85 font-normal">
            (রোগ ও স্বাস্থ্য পরীক্ষা)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("chatbot")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-[17px] sm:text-[18px] transition ${
            activeTab === "chatbot"
              ? "bg-leaf text-white shadow-xs"
              : "text-ink-soft hover:bg-leaf-softer"
          }`}
          aria-selected={activeTab === "chatbot"}
        >
          <Bot size={20} />
          <span>AI Chatbot</span>
          <span className="hidden sm:inline text-[13.5px] opacity-85 font-normal">
            (প্রশ্ন ও ভয়েস পরামর্শ)
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: AI Scanner (মাছের রোগ ও স্বাস্থ্য পরীক্ষা)           */}
      {/* ========================================================= */}
      {activeTab === "scanner" && (
        <div className="fade-up space-y-5">
          <div className="rounded-2xl bg-gradient-to-br from-sky to-aqua p-5 border border-sky-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-sky-deep shrink-0 mt-0.5" size={24} />
              <div className="text-[16.5px] text-sky-deep leading-snug">
                <strong>গুরুত্বপূর্ণ:</strong> AI-এর ফলাফল শুধুমাত্র সম্ভাব্য পরামর্শ।
                নিশ্চিত চিকিৎসার জন্য মৎস্য বিশেষজ্ঞের সাথে পরামর্শ করুন।
              </div>
            </div>
          </div>

          {!imagePreview && (
            <div className="grid md:grid-cols-2 gap-4">
              <button
                onClick={() => cameraInput.current?.click()}
                className="card p-8 text-center hover:shadow-lg transition hover:-translate-y-1 group"
              >
                <div className="w-20 h-20 mx-auto rounded-2xl bg-leaf text-white flex items-center justify-center mb-4 shadow-sm group-hover:scale-105 transition">
                  <Camera size={40} />
                </div>
                <div className="text-[22px] font-bold text-leaf-deep">
                  ছবি তুলুন
                </div>
                <div className="text-[16px] text-muted mt-2">
                  ক্যামেরা দিয়ে এখনই মাছের ছবি তুলুন
                </div>
              </button>
              <button
                onClick={() => fileInput.current?.click()}
                className="card p-8 text-center hover:shadow-lg transition hover:-translate-y-1 group"
              >
                <div className="w-20 h-20 mx-auto rounded-2xl bg-sky text-sky-deep flex items-center justify-center mb-4 shadow-sm group-hover:scale-105 transition">
                  <ImageIcon size={40} />
                </div>
                <div className="text-[22px] font-bold text-sky-deep">
                  গ্যালারি থেকে বাছুন
                </div>
                <div className="text-[16px] text-muted mt-2">
                  আগের তোলা পরিষ্কার ছবি বাছাই করুন
                </div>
              </button>
            </div>
          )}

          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={pickFile}
          />
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={pickFile}
          />

          {imagePreview && (
            <div className="card p-6">
              <div className="grid md:grid-cols-2 gap-5 items-start">
                <div>
                  <div className="relative rounded-2xl overflow-hidden border border-soft bg-slate-50 aspect-[4/3] flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Uploaded fish"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={analyze}
                      disabled={analyzing}
                      className="btn btn-primary flex-1 btn-lg"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="spin" size={22} />
                          বিশ্লেষণ হচ্ছে...
                        </>
                      ) : (
                        "বিশ্লেষণ করুন"
                      )}
                    </button>
                    <button
                      onClick={reset}
                      disabled={analyzing}
                      className="btn btn-secondary"
                    >
                      পরিবর্তন
                    </button>
                  </div>
                  {analyzing && (
                    <div className="mt-4 p-4 rounded-xl bg-leaf-soft text-leaf-deep text-center text-[16px] flex items-center justify-center gap-2">
                      <Loader2 className="spin" size={20} />
                      <div>
                        <div className="font-bold">AI মাছের রোগ বিশ্লেষণ করছে...</div>
                        <div className="text-[14px] text-muted">কয়েক সেকেন্ড অপেক্ষা করুন</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {error && (
                    <div className="rounded-xl bg-danger-soft text-danger p-4 text-[16px] flex items-start gap-2">
                      <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {!result && !analyzing && !error && (
                    <div className="card p-6 text-center text-muted">
                      <Fish size={40} className="mx-auto mb-2 opacity-50" />
                      <div className="text-[17px] font-semibold text-ink">
                        ছবি তৈরি হয়েছে
                      </div>
                      <div className="text-[15px] mt-1">
                        “বিশ্লেষণ করুন” বোতাম চাপলে AI মাছ শনাক্ত করে রোগ বিশ্লেষণ করবে।
                      </div>
                    </div>
                  )}

                  {result && (
                    <div className="space-y-4 fade-up">
                      {source === "offline" && (
                        <div className="rounded-xl bg-warn-soft text-warn p-3 text-[15px] font-semibold flex gap-2">
                          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                          <span>
                            {note ||
                              "AI সার্ভারে পৌঁছানো যায়নি — সাধারণ পরামর্শ দেখানো হচ্ছে।"}
                          </span>
                        </div>
                      )}

                      {/* Disease Diagnosis Card */}
                      <div className="rounded-2xl bg-leaf-soft p-5 border border-emerald-200">
                        <div className="flex items-start justify-between flex-wrap gap-2">
                          <div>
                            <div className="chip mb-2">
                              <Fish size={14} /> রোগ পর্যবেক্ষণ
                            </div>
                            <h3 className="text-[24px] font-bold text-leaf-deep leading-tight">
                              {result.disease_name}
                            </h3>
                          </div>
                          <span
                            className={`${urgencyColor(result.urgency)} text-[16px]`}
                          >
                            ⚠ {result.urgency || "মাঝারি"}
                          </span>
                        </div>
                        {result.confidence && (
                          <div className="mt-2 text-[16px] text-leaf-deep/80">
                            নিশ্চয়তা: <strong>{result.confidence}</strong>
                          </div>
                        )}
                      </div>

                      {/* Immediate Action */}
                      <div className="rounded-2xl bg-danger-soft p-5 border border-rose-200">
                        <div className="flex items-start gap-2">
                          <AlertTriangle
                            size={24}
                            className="text-danger shrink-0 mt-0.5"
                          />
                          <div>
                            <div className="font-bold text-[19px] text-danger mb-1">
                              তাৎক্ষণিক করণীয়
                            </div>
                            <div className="text-[17px] text-ink leading-snug">
                              {result.immediate_action}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Cause */}
                      <div className="card p-5">
                        <div className="font-bold text-[18px] text-leaf-deep mb-1">
                          সম্ভাব্য কারণ
                        </div>
                        <p className="text-[17px] text-ink-soft leading-snug">
                          {result.cause}
                        </p>
                      </div>

                      {/* Symptoms */}
                      {result.symptoms?.length > 0 && (
                        <div className="card p-5">
                          <div className="font-bold text-[18px] text-leaf-deep mb-2">
                            লক্ষণসমূহ
                          </div>
                          <ul className="list-disc list-inside space-y-1 text-[17px] text-ink-soft">
                            {result.symptoms.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Treatment */}
                      {result.treatment?.length > 0 && (
                        <div className="card p-5">
                          <div className="font-bold text-[18px] text-leaf-deep mb-2">
                            চিকিৎসা
                          </div>
                          <ul className="list-disc list-inside space-y-1 text-[17px] text-ink-soft">
                            {result.treatment.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Medicine */}
                      {result.medicine && (
                        <div className="card p-5">
                          <div className="font-bold text-[18px] text-leaf-deep mb-1">
                            ওষুধ ও প্রয়োগবিধি
                          </div>
                          <p className="text-[17px] text-ink-soft leading-snug">
                            {result.medicine}
                          </p>
                        </div>
                      )}

                      {/* Save to pond */}
                      <div className="card p-5">
                        <div className="font-bold text-[18px] text-leaf-deep mb-2">
                          পুকুরের সাথে সংরক্ষণ করুন
                        </div>
                        {ponds.length > 0 ? (
                          <SaveToPondForm
                            ponds={ponds}
                            diseaseName={result.disease_name}
                            notes={result.immediate_action}
                          />
                        ) : (
                          <p className="text-[16px] text-muted">
                            পুকুর যোগ করা নেই।{" "}
                            <a href="/my-farm" className="link">
                              পুকুর যোগ করুন
                            </a>
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Education Box */}
          <div className="card p-6">
            <h3 className="text-[20px] font-bold text-ink mb-3">
              কী কী রোগ শনাক্ত করা যায়?
            </h3>
            <p className="text-[17px] text-ink-soft leading-relaxed">
              কার্প, তেলাপিয়া, চিংড়ি, পাবদা, টেংরা ও অন্যান্য মাছের EUS (আলসার), ফিন
              রট, ফুলকা পচা, ছত্রাক, হোয়াইট স্পট, আর্গুলাস (উকুন), পপ-আই এবং পানির
              গুণমানজনিত সমস্যা ইত্যাদি।
            </p>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: AI Chatbot (মৎস্য বিশেষজ্ঞ ও ভয়েস পরামর্শক)       */}
      {/* ========================================================= */}
      {activeTab === "chatbot" && (
        <div className="fade-up space-y-4">
          <AiChatbotTab />
        </div>
      )}
    </AppShell>
  );
}

function SaveToPondForm({
  ponds,
  diseaseName,
  notes,
}: {
  ponds: any[];
  diseaseName: string;
  notes: string;
}) {
  const [pondId, setPondId] = useState(ponds[0]?.id || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await fetch("/api/records/disease", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pondId,
          possibleDisease: diseaseName,
          notes,
          severity: "মাঝারি",
        }),
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (saved) {
    return (
      <div className="rounded-xl bg-leaf-soft text-leaf-deep p-3 font-semibold text-[16px]">
        ✓ এই পুকুরে রেকর্ড সংরক্ষণ হয়েছে
      </div>
    );
  }

  return (
    <div className="flex gap-2 flex-wrap sm:flex-nowrap">
      <select
        className="input flex-1"
        value={pondId}
        onChange={(e) => setPondId(e.target.value)}
      >
        {ponds.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <button
        onClick={save}
        disabled={saving}
        className="btn btn-primary shrink-0"
      >
        {saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
      </button>
    </div>
  );
}

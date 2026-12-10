"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet, apiWrite, mergePendingRecords } from "@/lib/offline-api";
import VoiceGuide from "@/components/VoiceGuide";
import { VOICE_TEXTS } from "@/lib/i18n";
import {
  COMMON_SYMPTOMS,
  SHRIMP_SYMPTOMS,
  DISEASE_LIBRARY,
  diseasesForGroup,
  speciesGroupOf,
  matchTextToSymptoms,
  SYMPTOM_KEYWORDS,
} from "@/lib/constants";
import {
  Bug,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  Mic,
  MicOff,
  Sparkles,
  Info,
} from "lucide-react";

/* ----------------------------------------------------------------------------
 * Bangla speech-to-text for symptom input.
 * Uses the browser's built-in SpeechRecognition; bn-IN is the most widely
 * supported Bengali locale. If unavailable we tell the farmer to type instead.
 * -------------------------------------------------------------------------- */
type SpeechSupport = "unknown" | "ready" | "unsupported";

function useBanglaSpeech(onResult: (text: string) => void) {
  const recogRef = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const [support, setSupport] = useState<SpeechSupport>("unknown");
  const [speechError, setSpeechError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSupport(SR ? "ready" : "unsupported");
  }, []);

  function stop() {
    try {
      recogRef.current?.stop();
    } catch {
      /* no-op */
    }
    setListening(false);
  }

  function start() {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    stop();
    const recog = new SR();
    recogRef.current = recog;
    recog.lang = "bn-IN"; // Bengali — broadest support across Android WebViews
    recog.altLangs = ["bn-BD", "en-IN", "en-US"];
    recog.interimResults = false;
    recog.continuous = false;
    recog.maxAlternatives = 1;

    recog.onresult = (e: any) => {
      const text = Array.from(e.results)
        .map((r: any) => r[0])
        .map((r: any) => r.transcript)
        .join(" ");
      if (text?.trim()) onResult(text.trim());
      setListening(false);
    };
    recog.onerror = (e: any) => {
      setListening(false);
      setSpeechError(
        e?.error === "not-allowed" || e?.error === "service-not-allowed"
          ? "মাইক্রোফোনের অনুমতি দরকার। ব্রাউজারে অনুমতি দিন, অথবা লিখে দিন।"
          : "স্বর শনাক্ত করা যায়নি। লিখে দিন।"
      );
    };
    recog.onend = () => setListening(false);

    try {
      recog.start();
      setListening(true);
      setSpeechError("");
    } catch {
      setListening(false);
    }
  }

  return { listening, support, speechError, start, stop };
}

/* Find which group the selected species belongs to. */
interface Diagnosis {
  name: string;
  english_name: string;
  confidence: string;
  matched: string;
  cause: string;
  immediate: string;
  treatment: string;
  urgency: string;
  warning: string;
}

export default function DiseasePage() {
  const [me, setMe] = useState<any>(null);
  const [ponds, setPonds] = useState<any[]>([]);
  const [species, setSpecies] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [pondId, setPondId] = useState<string>("");
  const [speciesId, setSpeciesId] = useState<string>("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [analyzed, setAnalyzed] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [notes, setNotes] = useState("");
  const [mortality, setMortality] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  // Custom symptom text + voice + AI
  const [customText, setCustomText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiNote, setAiNote] = useState("");
  const [aiDiagnoses, setAiDiagnoses] = useState<Diagnosis[] | null>(null);

  useEffect(() => {
    (async () => {
      const [meRes, pondRes] = await Promise.all([
        apiGet<any>("/api/auth/me"),
        apiGet<any>("/api/ponds"),
      ]);
      if (meRes.unauthorized && navigator.onLine) {
        window.location.replace("/login");
        return;
      }
      if (meRes.data) {
        setMe(meRes.data);
        const uid = meRes.data?.user?.id;
        if (uid) localStorage.setItem("ccbd_last_user", uid);
      }
      const list = pondRes.data?.ponds || [];
      setPonds(list);
      const urlPond = new URLSearchParams(window.location.search).get("pondId");
      if (urlPond) setPondId(urlPond);
      else if (list[0]) setPondId(list[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!pondId) return;
    setSelectedSymptoms([]);
    setCustomText("");
    setAnalyzed(false);
    setAiDiagnoses(null);
    setSpeciesId("");
    (async () => {
      const sp = await apiGet<any>(`/api/species?pondId=${pondId}`);
      setSpecies(sp.data?.species || []);
      await refreshRecords(pondId);
    })();
  }, [pondId]);

  const refreshRecords = async (id: string) => {
    const res = await apiGet<any>(`/api/records/disease?pondId=${id}`);
    const names = new Map<string, string>(ponds.map((p: any) => [p.id, p.name]));
    const merged = await mergePendingRecords("disease", res.data?.records || [], names);
    setRecords(merged.filter((r: any) => !r.record?.pondId || r.record.pondId === id));
  };

  useEffect(() => {
    const onSynced = () => pondId && refreshRecords(pondId);
    window.addEventListener("ccbd:synced", onSynced);
    window.addEventListener("online", onSynced);
    return () => {
      window.removeEventListener("ccbd:synced", onSynced);
      window.removeEventListener("online", onSynced);
    };
  }, [pondId, ponds]);

  const { listening, support, speechError, start, stop } =
    useBanglaSpeech((spoken) => {
      setCustomText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      setAiDiagnoses(null);
    });

  /* ---------------- derived selection ---------------- */
  const speciesName = useMemo(() => {
    const item = species.find((s: any) => s.id === speciesId);
    return (item?.nameBn || item?.name || "") as string;
  }, [species, speciesId]);

  const speciesGroup = useMemo(
    () => speciesGroupOf(speciesName),
    [speciesName]
  );

  const typedKeys = useMemo(() => matchTextToSymptoms(customText), [customText]);

  // keys farmers explicitly ticked + whatever their typed/spoken text implies.
  const effectiveKeys = useMemo(() => {
    const set = new Set<string>(selectedSymptoms);
    for (const k of typedKeys) set.add(k);
    return [...set];
  }, [selectedSymptoms, typedKeys]);

  const diseasePool = useMemo(() => diseasesForGroup(speciesGroup), [speciesGroup]);

  // Symptoms row to display: generic + shrimp-specific extras when relevant.
  const symptomOptions = useMemo(
    () =>
      speciesGroup === "shrimp"
        ? [...COMMON_SYMPTOMS, ...SHRIMP_SYMPTOMS]
        : COMMON_SYMPTOMS,
    [speciesGroup]
  );

  const typedNeedsAi = useMemo(
    () => customText.trim().length >= 3 && typedKeys.length === 0,
    [customText, typedKeys]
  );

  const matches = useMemo(() => {
    return diseasePool
      .map((d) => {
        const overlap = d.symptomsKey.filter((k) => effectiveKeys.includes(k));
        return { disease: d, overlap, score: overlap.length };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [diseasePool, effectiveKeys]);

  function toggleSymptom(key: string) {
    setAnalyzed(false);
    setSelectedSymptoms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function analyze() {
    setAnalyzed(true);
  }

  /* ---------------------------- AI fallback ---------------------------- */
  async function runAiAnalysis() {
    if (!customText.trim()) return;
    setAiLoading(true);
    setAiError("");
    setAiDiagnoses(null);
    try {
      const res = await fetch("/api/analyze-symptom", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptoms: customText,
          speciesGroup,
          speciesName,
          selected: selectedSymptoms,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "বিশ্লেষণ করা যায়নি");
      if (!data?.diagnoses?.length) {
        throw new Error(
          data?.note || "এই লক্ষণের ব্যাখ্যা পাওয়া যায়নি। পানির গুণমান ও পুকুরের অবস্থা লিখুন।"
        );
      }
      setAiDiagnoses(data.diagnoses);
      setAiNote(data.note || "");
      setAnalyzed(true);
    } catch (err: any) {
      setAiError(err?.message || "AI বিশ্লেষণ এখন সম্ভব হচ্ছে না। লক্ষণ আরও বিস্তারিত লিখুন।");
    } finally {
      setAiLoading(false);
    }
  }

  /* ---------------------------- save record ---------------------------- */
  const bestGuessName =
    matches[0]?.disease?.nameBn || aiDiagnoses?.[0]?.name || "অজানা";
  const bestGuessSeverity =
    matches[0]?.disease?.urgencyBn || aiDiagnoses?.[0]?.urgency || "মাঝারি";

  async function saveRecord() {
    if (!pondId || !analyzed) return;
    setSavingRecord(true);
    try {
      const allSymptoms = [
        ...selectedSymptoms,
        ...(customText.trim() ? [customText.trim()] : []),
      ];
      const res = await apiWrite({
        url: "/api/records/disease",
        table: "disease",
        body: {
          pondId,
          speciesId: speciesId || null,
          symptoms: allSymptoms,
          possibleDisease: bestGuessName,
          mortalityCount: mortality ? Number(mortality) : 0,
          notes,
          severity: bestGuessSeverity,
        },
        display: {
          pondName: ponds.find((p: any) => p.id === pondId)?.name,
          speciesNameBn: speciesName || null,
        },
      });
      if (!res.ok) throw new Error(res.error || "সংরক্ষণ করা যায়নি");
      setSavedMsg(
        res.queued
          ? "ইন্টারনেট নেই — রেকর্ড ফোনে জমা হলো, সংযোগ পেলে পাঠানো হবে"
          : "রোগের রেকর্ড সংরক্ষণ হয়েছে"
      );
      setTimeout(() => setSavedMsg(""), 4000);
      setShowForm(false);
      setNotes("");
      setMortality("");
      await refreshRecords(pondId);
    } catch (err: any) {
      setSavedMsg(err?.message || "সংরক্ষণ করা যায়নি");
      setTimeout(() => setSavedMsg(""), 4000);
    } finally {
      setSavingRecord(false);
    }
  }

  const infoBlocks = (d: any) => (
    <div className="mt-4 grid md:grid-cols-2 gap-4 text-[17px]">
      <InfoBlock label="সম্ভাব্য কারণ" value={d.causeBn} />
      <InfoBlock label="তাৎক্ষণিক করণীয়" value={d.immediateActionBn} />
      <InfoBlock label="পুকুর ব্যবস্থাপনা" value={d.pondManagement} />
      <InfoBlock label="চিকিৎসা" value={d.treatmentBn} />
    </div>
  );

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-leaf-deep flex items-center gap-2">
            <Bug size={30} /> রোগ ব্যবস্থাপনা
          </h1>
          <p className="text-muted mt-1 text-[17px]">
            লক্ষণ বেছে নিয়ে বা বলে/লিখে সম্ভাব্য সমস্যা দেখুন
          </p>
        </div>
        <VoiceGuide text={VOICE_TEXTS.disease.bn} />
      </div>

      {/* pond + species */}
      <div className="grid md:grid-cols-3 gap-3 mb-5">
        <div>
          <label className="label">পুকুর নির্বাচন *</label>
          <select
            className="input"
            value={pondId}
            onChange={(e) => setPondId(e.target.value)}
          >
            <option value="">— পুকুর —</option>
            {ponds.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">মাছ / প্রজাতি (ঐচ্ছিক)</label>
          <select
            className="input"
            value={speciesId}
            onChange={(e) => {
              setSpeciesId(e.target.value);
              setAnalyzed(false);
              setAiDiagnoses(null);
              setSelectedSymptoms([]);
            }}
            disabled={!pondId}
          >
            <option value="">— সব প্রজাতি —</option>
            {species.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.nameBn || s.name}
              </option>
            ))}
          </select>
          {speciesId && (
            <p className="help mt-1">
              এই প্রজাতিতে সাধারণ যে রোগ হয়, সেগুলো আগে দেখানো হবে।
            </p>
          )}
        </div>
      </div>

      {pondId && (
        <>
          {/* checkbox symptoms */}
          <div className="card p-5 mb-5">
            <h3 className="text-[20px] font-bold mb-3">
              লক্ষণ নির্বাচন করুন (একাধিক)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {symptomOptions.map((s) => {
                const active = selectedSymptoms.includes(s.key);
                return (
                  <button
                    key={s.key}
                    onClick={() => toggleSymptom(s.key)}
                    className={`text-left rounded-xl p-3 border-2 font-semibold flex items-center gap-2 text-[17px] transition ${
                      active
                        ? "border-leaf bg-leaf-soft text-leaf-deep"
                        : "border-soft bg-white text-ink-soft"
                    }`}
                  >
                    {active ? (
                      <CheckCircle2 size={20} className="text-leaf shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded border-2 border-current shrink-0 opacity-60" />
                    )}
                    {s.bn}
                  </button>
                );
              })}
            </div>

            {/* -------- free-text symptom + voice -------- */}
            <div className="mt-4 pt-4 border-t border-soft">
              <label className="label" htmlFor="custom-symptom">
                অন্যান্য লক্ষণ লিখুন বা মুখে বলুন (ঐচ্ছিক)
              </label>
              <div className="flex gap-2 items-start">
                <textarea
                  id="custom-symptom"
                  className="input flex-1 min-h-[56px]"
                  rows={2}
                  style={{ minHeight: 56 }}
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    setAiDiagnoses(null);
                  }}
                  placeholder="যেমন: চোখ ফুলে গেছে, মাছ লাল হয়ে সাঁতার কাটছে, খোলসে সাদা দাগ…"
                />
                <button
                  type="button"
                  onClick={() => (listening ? stop() : start())}
                  disabled={support === "unsupported"}
                  aria-label={listening ? "থামান" : "মুখে বলুন"}
                  title={
                    support === "unsupported"
                      ? "এই ফোনের ব্রাউজারে স্বর সমর্থন নেই — লিখে দিন"
                      : "মুখে বলুন"
                  }
                  className={`shrink-0 w-[56px] h-[56px] rounded-[var(--r-md)] flex items-center justify-center transition ${
                    listening
                      ? "bg-[var(--danger)] text-white animate-pulse-soft"
                      : support === "unsupported"
                      ? "bg-[#eef2ef] text-muted cursor-not-allowed"
                      : "bg-[var(--leaf)] text-white hover:bg-[var(--leaf-deep)]"
                  }`}
                >
                  {listening ? <MicOff size={24} /> : <Mic size={24} />}
                </button>
              </div>

              {listening && (
                <div className="mt-2 flex items-center gap-2 text-[16px] text-danger font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[var(--danger)] animate-pulse-soft" />
                  শুনছি… স্পষ্ট করে বাংলায় বলুন
                </div>
              )}
              {speechError && (
                <div className="alert alert-warn mt-2">{speechError}</div>
              )}
              {support === "unsupported" && (
                <p className="help">এই ব্রাউজার মাইক্রোফোন সমর্থন করে না — লিখে দিন।</p>
              )}

              {/* typed-text local matches */}
              {typedKeys.length > 0 && (
                <div className="mt-3 rounded-xl bg-leaf-soft p-3 text-[15px] text-leaf-deep">
                  <span className="font-semibold">মিলে গেছে:</span>{" "}
                  {typedKeys
                    .map((k) => {
                      const opt = [...COMMON_SYMPTOMS, ...SHRIMP_SYMPTOMS].find(
                        (o) => o.key === k
                      );
                      return opt?.bn || k;
                    })
                    .join(", ")}
                </div>
              )}

              <div className="flex gap-2 mt-3 flex-wrap">
                <button
                  onClick={analyze}
                  disabled={effectiveKeys.length === 0}
                  className="btn btn-primary"
                >
                  <AlertTriangle size={18} /> সম্ভাব্য রোগ দেখুন
                </button>
                <button
                  onClick={() => {
                    setSelectedSymptoms([]);
                    setCustomText("");
                    setAnalyzed(false);
                    setAiDiagnoses(null);
                  }}
                  className="btn btn-secondary"
                >
                  রিসেট
                </button>
                {typedNeedsAi && (
                  <button
                    onClick={runAiAnalysis}
                    disabled={aiLoading}
                    className="btn btn-primary !bg-sky-ink hover:!brightness-110"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="spin" size={18} /> বিশ্লেষণ হচ্ছে...
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} /> AI দিয়ে বিশ্লেষণ করুন
                      </>
                    )}
                  </button>
                )}
              </div>
              {typedNeedsAi && (
                <p className="help mt-2">
                  লিখিত লক্ষণটি স্থানীয় তালিকায় নেই — AI দিয়ে বিশ্লেষণ করুন।
                </p>
              )}
            </div>
          </div>

          {/* -------- local diagnosis -------- */}
          {analyzed && (
            <div className="space-y-3 mb-5">
              <h3 className="text-[22px] font-bold">সম্ভাব্য সমস্যা</h3>
              <div className="rounded-xl bg-warn-soft border-l-4 border-warn p-4 text-[16px] text-warn">
                ⚠ এটি নিশ্চিত চিকিৎসা নয়। বিশেষজ্ঞের পরামর্শ নিন।
              </div>

              {matches.length === 0 && !aiDiagnoses && (
                <div className="card p-5 text-center text-ink-soft text-[17px]">
                  এই লক্ষণগুলোর সাথে স্থানীয় তালিকায় সাধারণ রোগ মিলছে না। পানির
                  গুণমান পরীক্ষা করুন এবং মৎস্য কর্মকর্তার সাথে যোগাযোগ করুন।
                </div>
              )}

              {matches.map((m) => (
                <div key={m.disease.id} className="card p-5">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-[14px] font-semibold text-sky-ink uppercase tracking-wide">
                        {speciesName || "সব মাছ"} · সম্ভাব্য মিল
                      </div>
                      <h4 className="text-[22px] font-bold text-leaf-deep mt-0.5">
                        🐟 {m.disease.nameBn}
                      </h4>
                    </div>
                    <span
                      className={`chip shrink-0 ${
                        m.disease.urgencyBn.includes("অতি")
                          ? "chip-danger"
                          : m.disease.urgencyBn.includes("জরুরি")
                            ? "chip-warn"
                            : ""
                      }`}
                    >
                      {m.disease.urgencyBn}
                    </span>
                  </div>

                  <p className="text-[16px] text-muted mt-1 leading-snug">
                    মিলে যাওয়া লক্ষণ:{" "}
                    {m.overlap
                      .map(
                        (k) =>
                          [...COMMON_SYMPTOMS, ...SHRIMP_SYMPTOMS].find(
                            (s) => s.key === k
                          )?.bn || k
                      )
                      .join(", ")}
                  </p>

                  {infoBlocks(m.disease)}

                  <div className="mt-3 rounded-xl bg-danger-soft text-danger p-3 text-[16px]">
                    ⚠ {m.disease.warningBn}
                  </div>
                </div>
              ))}

              {/* -------- AI diagnosis (non-indexed symptoms) -------- */}
              {aiDiagnoses && aiDiagnoses.length > 0 && (
                <>
                  <div className="rounded-xl bg-sky p-4 flex gap-2.5">
                    <Sparkles size={20} className="text-sky-ink shrink-0 mt-0.5" />
                    <div className="text-[16px] text-sky-ink leading-snug">
                      <strong>AI বিশ্লেষণ — লিখিত লক্ষণের জন্য</strong>
                      {aiNote && <div className="mt-0.5 opacity-90">{aiNote}</div>}
                    </div>
                  </div>
                  {aiDiagnoses.map((d, i) => (
                    <div key={i} className="card p-5 border-l-4 border-[var(--sky-ink)]">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-sky-ink uppercase tracking-wide">
                            AI সম্ভাব্য রোগ
                          </div>
                          <h4 className="text-[22px] font-bold text-ink mt-0.5 break-words">
                            {d.name}
                          </h4>
                          {d.english_name && (
                            <div className="text-[15px] text-muted">
                              {d.english_name}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="chip chip-sky">
                            {d.urgency === "অতি" ? "অতি জরুরি" : d.urgency}
                          </span>
                          {d.confidence && (
                            <span className="chip chip-muted">
                              নিশ্চয়তা {d.confidence}
                            </span>
                          )}
                        </div>
                      </div>

                      {d.matched && (
                        <p className="text-[16px] text-ink-soft mt-2 leading-snug">
                          {d.matched}
                        </p>
                      )}

                      <div className="mt-4 grid md:grid-cols-2 gap-4 text-[17px]">
                        {d.cause && <InfoBlock label="সম্ভাব্য কারণ" value={d.cause} />}
                        {d.immediate && (
                          <InfoBlock label="এখনই করুন" value={d.immediate} />
                        )}
                        {d.treatment && (
                          <InfoBlock label="ব্যবস্থা" value={d.treatment} />
                        )}
                        {d.warning && (
                          <InfoBlock label="সাবধানতা" value={d.warning} />
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {aiError && (
                <div className="alert alert-danger">
                  <Info size={19} className="shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              <button
                onClick={() => setShowForm(true)}
                className="btn btn-primary btn-block btn-lg mt-3"
              >
                <Plus size={20} /> এই রেকর্ডটি সংরক্ষণ করুন
              </button>
            </div>
          )}

          {/* save form */}
          {showForm && (
            <div className="card p-5 mb-5">
              <h3 className="text-[20px] font-bold mb-3">রেকর্ড সংরক্ষণ</h3>
              <div className="rounded-xl bg-leaf-soft p-3 text-[16px] text-leaf-deep mb-3">
                সেরা সম্ভাবনা: <strong>{bestGuessName}</strong>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="label">মৃত মাছের সংখ্যা</label>
                  <input
                    type="number"
                    className="input"
                    min={0}
                    value={mortality}
                    onChange={(e) => setMortality(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">নোট</label>
                  <input
                    className="input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ঐচ্ছিক"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => setShowForm(false)}
                  className="btn btn-secondary flex-1"
                >
                  বাতিল
                </button>
                <button
                  onClick={saveRecord}
                  disabled={savingRecord}
                  className="btn btn-primary flex-1"
                >
                  {savingRecord ? (
                    <>
                      <Loader2 className="spin" size={19} /> সংরক্ষণ হচ্ছে...
                    </>
                  ) : (
                    "সংরক্ষণ করুন"
                  )}
                </button>
              </div>
            </div>
          )}

          {savedMsg && (
            <div className="alert alert-success mb-4" role="status">
              <span>{savedMsg}</span>
            </div>
          )}

          {/* history */}
          <h3 className="text-[22px] font-bold mb-3">পূর্বের রেকর্ড</h3>
          {records.length === 0 ? (
            <div className="card p-5 text-center text-muted text-[17px]">
              কোনো রেকর্ড নেই
            </div>
          ) : (
            <div className="card divide-y divide-soft">
              {records.map((r: any) => (
                <div key={r.record?.id || r.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-[18px] text-leaf-deep">
                      {r.possibleDisease || r.record?.possibleDisease}
                    </div>
                    <div className="text-[15px] text-muted mt-0.5">
                      {r.pondName || ""}
                      {(r.speciesNameBn || r.record?.speciesId) &&
                        ` · ${r.speciesNameBn || ""}`}
                      {r.record?.createdAt &&
                        ` · ${new Date(r.record.createdAt).toLocaleDateString("bn-BD")}`}
                    </div>
                    {Array.isArray(r.record?.symptoms) && r.record.symptoms.length > 0 && (
                      <div className="text-[15px] text-ink-soft mt-1 leading-snug">
                        লক্ষণ:{" "}
                        {r.record.symptoms
                          .map((x: string) => {
                            const opt = [...COMMON_SYMPTOMS, ...SHRIMP_SYMPTOMS].find(
                              (s) => s.key === x
                            );
                            return opt?.bn || x;
                          })
                          .join(", ")}
                      </div>
                    )}
                    {typeof r.record?.mortalityCount === "number" &&
                      r.record.mortalityCount > 0 && (
                      <div className="text-[15px] text-danger mt-0.5">
                        মৃত মাছ: {r.record.mortalityCount}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      if (r.record?._pending || r._pending) {
                        const { removePendingByTempId } = await import(
                          "@/lib/offline-api"
                        );
                        await removePendingByTempId(r.record?.id || r.id);
                      } else {
                        await fetch(`/api/records/disease/${r.record?.id || r.id}`, {
                          method: "DELETE",
                          credentials: "same-origin",
                        });
                      }
                      await refreshRecords(pondId);
                    }}
                    className="p-2 rounded-lg hover:bg-danger-soft text-danger shrink-0"
                    aria-label="মুছুন"
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

function InfoBlock({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="rounded-xl bg-[var(--leaf-softer)] p-3.5">
      <div className="font-bold text-leaf-deep text-[16px] mb-1">{label}</div>
      <div className="text-ink-soft leading-snug">{value}</div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Loader2,
  Bot,
  User,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  suggestions?: string[];
  isVoiceInput?: boolean;
}

const QUICK_QUESTIONS = [
  { id: "1", label: "💧 মাছ খাবি খেলে করণীয় কী?" },
  { id: "2", label: "🧪 অ্যামোনিয়া গ্যাস কমানোর উপায়" },
  { id: "3", label: "🐟 বিঘাপ্রতি পোনা মজুদের সঠিক ঘনত্ব" },
  { id: "4", label: "🌿 পুকুরে চুন ও সারের সঠিক মাত্রা" },
  { id: "5", label: "🦠 শীতকালে মাছের ঘা (EUS) রোগের চিকিৎসা" },
  { id: "6", label: "🦐 চিংড়ির সাদা দাগ রোগ ও প্রতিরোধ" },
  { id: "7", label: "🍽️ মাছের দৈনিক খাদ্যের হিসাব" },
];

export default function AiChatbotTab() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `স্বাগতম! আমি **CarpCare AI সহকারী** (CarpCare AI Fish Assistant)। 

মাছ চাষের যে কোনো সমস্যা, যেমন:
• পুকুর প্রস্তুতি ও চুন-সারের মাত্রা
• মাছ খাবি খাওয়া বা অক্সিজেন সংকট
• অ্যামোনিয়া ও পানির সমস্যা
• পোনা মজুদের সঠিক হিসাব ও খাবার প্রয়োগ
• বিভিন্ন রোগের লক্ষণ ও প্রতিকার

নিচে লিখুন বা **মাইক চেপে মুখে বলুন** — আমি বাংলায় পরামর্শ দেব।`,
      timestamp: "এখন",
      suggestions: [
        "পুকুরে মাছ খাবি খেলে তাৎক্ষণিক করণীয়",
        "পুকুরের অ্যামোনিয়া গ্যাস কমানোর উপায়",
        "কার্প মাছের পোনা মজুদের সঠিক অনুপাত",
      ],
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice Assistance: Text-to-Speech (TTS)
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Voice Assistance: Speech-to-Text (STT)
  const [listening, setListening] = useState(false);
  const [sttError, setSttError] = useState("");
  const recogRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      try {
        recogRef.current?.stop();
      } catch {}
    };
  }, []);

  /* ---------------- Voice Input (Speech-to-Text) ---------------- */
  function startListening() {
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SR) {
      setSttError("এই ব্রাউজারে ভয়েস টাইপিং সমর্থিত নয়। নিচে লিখে প্রশ্ন করুন।");
      return;
    }

    try {
      recogRef.current?.stop();
    } catch {}

    const recog = new SR();
    recogRef.current = recog;
    recog.lang = "bn-IN"; // Highest compatibility for Bengali across Android WebViews
    recog.altLangs = ["bn-BD", "en-IN"];
    recog.interimResults = false;
    recog.continuous = false;

    recog.onresult = (e: any) => {
      const transcript = Array.from(e.results)
        .map((r: any) => r[0]?.transcript)
        .join(" ")
        .trim();

      if (transcript) {
        setInput(transcript);
        setSttError("");
        // Auto-send or let user review
      }
      setListening(false);
    };

    recog.onerror = (e: any) => {
      setListening(false);
      setSttError(
        e?.error === "not-allowed" || e?.error === "service-not-allowed"
          ? "মাইক্রোফোনের অনুমতি দিন, অথবা টাইপ করে লিখুন।"
          : "কথা স্পষ্ট বোঝা যায়নি। আবার চেষ্টা করুন।"
      );
    };

    recog.onend = () => setListening(false);

    try {
      recog.start();
      setListening(true);
      setSttError("");
    } catch {
      setListening(false);
    }
  }

  function stopListening() {
    try {
      recogRef.current?.stop();
    } catch {}
    setListening(false);
  }

  /* ---------------- Voice Output (Text-to-Speech) ---------------- */
  function speakMessage(msgId: string, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();

    // Strip markdown formatting symbols for natural speech synthesis
    const cleanText = text
      .replace(/[*#_`~[\]()>]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "bn-BD";
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    // Pick a Bengali voice if available
    const voices = window.speechSynthesis.getVoices();
    const bnVoice = voices.find(
      (v) => v.lang.startsWith("bn") || v.name.toLowerCase().includes("bangla")
    );
    if (bnVoice) utterance.voice = bnVoice;

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  }

  /* ---------------- Send Message ---------------- */
  async function sendMessage(textToSend?: string) {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    setInput("");
    setError("");
    setSttError("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString("bn-BD", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isVoiceInput: listening,
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ message: query }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "সার্ভার থেকে উত্তর পাওয়া যায়নি।");
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply || "পরামর্শ দিতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।",
        timestamp: new Date().toLocaleTimeString("bn-BD", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        suggestions: data.suggestions || [],
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setError(err?.message || "সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  function copyText(msgId: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function resetChat() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        text: `কথোপকথন রিসেট করা হয়েছে। মাছ চাষ বা রোগবালাই সম্পর্কে যে কোনো প্রশ্ন করুন।`,
        timestamp: "এখন",
        suggestions: [
          "পুকুরে মাছ খাবি খেলে তাৎক্ষণিক করণীয় কী?",
          "অ্যামোনিয়া গ্যাস নিয়ন্ত্রণের উপায়",
          "পোনা মজুদের সঠিক অনুপাত",
        ],
      },
    ]);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-210px)] min-h-[580px] max-h-[820px] card overflow-hidden border border-emerald-100/90 shadow-md">
      {/* ---------- Top Chat Header ---------- */}
      <div className="px-4 py-3 bg-gradient-to-r from-mint via-white to-sky border-b border-soft flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-leaf text-white flex items-center justify-center shrink-0 shadow-xs">
            <Bot size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[18px] text-leaf-deep truncate">
                CarpCare AI মৎস্য পরামর্শক
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            </div>
            <div className="text-[13px] text-muted truncate">
              ভয়েস অ্যাসিস্ট্যান্ট সহ তাৎক্ষণিক মৎস্য সমাধান
            </div>
          </div>
        </div>

        <button
          onClick={resetChat}
          className="btn btn-ghost btn-sm text-[14px] px-2.5 py-1.5 shrink-0"
          title="নতুন চ্যাট শুরু করুন"
        >
          <RotateCcw size={15} />
          <span className="hidden sm:inline">রিসেট</span>
        </button>
      </div>

      {/* ---------- Messages Scrollable Area ---------- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8fbf9]">
        {messages.map((m) => {
          const isUser = m.role === "user";
          const isSpeaking = speakingId === m.id;

          return (
            <div
              key={m.id}
              className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"} fade-up`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-lg bg-leaf text-white flex items-center justify-center shrink-0 mt-1 shadow-2xs">
                  <Sparkles size={16} />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-[17px] leading-relaxed shadow-2xs ${
                  isUser
                    ? "bg-leaf text-white rounded-br-xs"
                    : "bg-white text-ink border border-emerald-100/80 rounded-bl-xs"
                }`}
              >
                {/* Message Body (Render Markdown paragraphs & bold text) */}
                <div className="whitespace-pre-wrap break-words">
                  {m.text}
                </div>

                {/* Message Footer Actions (Voice & Copy) */}
                <div
                  className={`flex items-center justify-between gap-3 mt-2 pt-1 border-t text-[13px] ${
                    isUser
                      ? "border-white/20 text-white/80"
                      : "border-slate-100 text-muted"
                  }`}
                >
                  <span className="text-[12px] opacity-85">{m.timestamp}</span>

                  <div className="flex items-center gap-1.5">
                    {/* Speaker Button (Text to Speech) */}
                    <button
                      type="button"
                      onClick={() => speakMessage(m.id, m.text)}
                      className={`p-1.5 rounded-lg flex items-center gap-1 transition ${
                        isUser
                          ? "hover:bg-white/20 text-white"
                          : isSpeaking
                          ? "bg-rose-100 text-danger font-bold"
                          : "hover:bg-leaf-soft text-leaf-deep"
                      }`}
                      title={isSpeaking ? "ভয়েস বন্ধ করুন" : "ভয়েসে শুনুন"}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX size={15} />
                          <span className="text-[12px]">থামান</span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={15} />
                          <span className="text-[12px]">শুনুন</span>
                        </>
                      )}
                    </button>

                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={() => copyText(m.id, m.text)}
                      className={`p-1.5 rounded-lg transition ${
                        isUser
                          ? "hover:bg-white/20 text-white"
                          : "hover:bg-leaf-soft text-muted hover:text-ink"
                      }`}
                      title="কপি করুন"
                    >
                      {copiedId === m.id ? (
                        <Check size={14} className="text-emerald-500" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Suggested follow-up prompt chips */}
                {!isUser && m.suggestions && m.suggestions.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    <div className="text-[13px] font-semibold text-leaf-deep mb-1.5">
                      💡 সম্পর্কিত প্রশ্ন:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.suggestions.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => sendMessage(s)}
                          className="text-[13.5px] text-left px-2.5 py-1 rounded-full bg-mint text-mint-ink border border-emerald-200/70 hover:bg-[#d6f0df] transition"
                        >
                          {s} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-leaf-soft text-leaf-deep flex items-center justify-center shrink-0 mt-1 shadow-2xs">
                  <User size={16} />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-2.5 items-start fade-up">
            <div className="w-8 h-8 rounded-lg bg-leaf text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Bot size={16} />
            </div>
            <div className="bg-white rounded-2xl px-4 py-3 border border-emerald-100/80 shadow-2xs flex items-center gap-2 text-ink-soft text-[16px]">
              <Loader2 size={18} className="spin text-leaf" />
              <span>AI মৎস্য বিশেষজ্ঞ উত্তর প্রস্তুত করছে...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ---------- Quick Prompt Suggestions Bar ---------- */}
      <div className="px-3 py-2 bg-white border-t border-soft overflow-x-auto whitespace-nowrap scrollbar-none flex gap-1.5 shrink-0">
        <span className="text-[13px] font-bold text-muted self-center mr-1 shrink-0">
          সচরাচর প্রশ্ন:
        </span>
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => sendMessage(q.label)}
            className="text-[13.5px] px-3 py-1 rounded-full bg-leaf-softer text-leaf-deep border border-emerald-100 hover:border-emerald-300 hover:bg-mint transition shrink-0"
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* ---------- Error Alert (if any) ---------- */}
      {error && (
        <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-rose-ink text-[14px] flex items-center gap-2 shrink-0">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ---------- Speech Recognition Status ---------- */}
      {listening && (
        <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-amber-900 text-[14.5px] flex items-center justify-between shrink-0 animate-pulse">
          <div className="flex items-center gap-2 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span>🎙️ আপনার কথা শুনছি... স্পষ্ট করে বাংলায় বলুন</span>
          </div>
          <button
            onClick={stopListening}
            className="text-[13px] font-bold text-red-600 underline"
          >
            থামান
          </button>
        </div>
      )}

      {sttError && (
        <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-amber-900 text-[13.5px] shrink-0">
          {sttError}
        </div>
      )}

      {/* ---------- Input Form Bar with Microphone ---------- */}
      <div className="p-3 bg-white border-t border-soft shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2"
        >
          {/* Voice Input (Microphone) Button */}
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition shadow-2xs ${
              listening
                ? "bg-red-500 text-white animate-pulse"
                : "bg-mint text-leaf-deep hover:bg-[#d6f0df] border border-emerald-200"
            }`}
            title={listening ? "মাইক্রোফোন বন্ধ করুন" : "মুখে বলুন (ভয়েস টাইপিং)"}
            aria-label="ভয়েস ইনপুট"
          >
            {listening ? <MicOff size={22} /> : <Mic size={22} />}
          </button>

          {/* Text Input Field */}
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="মাছ চাষ বিষয়ক প্রশ্ন লিখুন বা মুখে বলুন..."
              disabled={loading}
              className="input pr-3 py-3 w-full text-[17px] rounded-xl"
            />
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn btn-primary w-12 h-12 !p-0 !min-h-0 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
            title="পাঠান"
            aria-label="পাঠান"
          >
            {loading ? <Loader2 size={20} className="spin" /> : <Send size={20} />}
          </button>
        </form>
      </div>
    </div>
  );
}

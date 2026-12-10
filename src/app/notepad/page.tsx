"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import VoiceGuide from "@/components/VoiceGuide";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { getBanglaDate } from "@/lib/bangla-calendar";
import {
  StickyNote,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Clock,
  Mic,
  MicOff,
  Check,
  Search,
  Sparkles,
  Loader2,
  FileText,
  AlertCircle,
  Tag,
  Share2,
} from "lucide-react";

interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  dateTag?: string | null;
  createdAt?: string;
  updatedAt?: string;
  _local?: boolean;
}

const CATEGORIES = [
  { id: "all", label: "সব নোট", badgeCls: "bg-leaf-soft text-leaf-deep" },
  { id: "feed", label: "খাদ্য ক্রয়", badgeCls: "bg-amber-100 text-amber-900", icon: "🍽️" },
  { id: "treatment", label: "চুন ও ওষুধ", badgeCls: "bg-teal text-teal-ink", icon: "🧪" },
  { id: "growth", label: "মাছের বৃদ্ধি", badgeCls: "bg-sky text-sky-ink", icon: "⚖️" },
  { id: "sales", label: "খরচ ও বিক্রয়", badgeCls: "bg-emerald-100 text-emerald-950", icon: "💰" },
  { id: "general", label: "সাধারণ নোট", badgeCls: "bg-slate-100 text-slate-800", icon: "📝" },
] as const;

const TEMPLATES = [
  {
    id: "feed",
    label: "খাবার কেনা",
    icon: "🍽️",
    category: "feed",
    title: "খাদ্য ক্রয়ের হিসাব",
    content: `[খাদ্য ক্রয়ের হিসাব]
• ফিডের নাম/কোম্পানি: 
• বস্তার সংখ্যা: 
• প্রতি বস্তার ওজন: কেজি
• দর (বস্তা/কেজি): ৳
• মোট খরচ: ৳
• ডিলার/দোকানের নাম: 
• মন্তব্য: `,
  },
  {
    id: "treatment",
    label: "চুন ও ওষুধ প্রয়োগ",
    icon: "🧪",
    category: "treatment",
    title: "চুন/ওষুধ প্রয়োগের তারিখ",
    content: `[চুন ও ওষুধ প্রয়োগ]
• পুকুরের নাম: 
• ওষুধ/উপাদানের নাম: 
• প্রয়োগের মাত্রা: 
• প্রয়োগের সময়: 
• কারণ/উদ্দেশ্য: 
• পরবর্তী পরীক্ষার তারিখ: `,
  },
  {
    id: "growth",
    label: "মাছের নমুনা বৃদ্ধি",
    icon: "⚖️",
    category: "growth",
    title: "মাছের নমুনা ওজন ও বৃদ্ধি",
    content: `[মাছের বৃদ্ধি রেকর্ড]
• পুকুরের নাম: 
• মাছের প্রজাতি: 
• নমুনা মাছের সংখ্যা: টি
• গড় ওজন: গ্রাম
• গড় দৈর্ঘ্য: ইঞ্চি / সেমি
• সাঁতার ও স্বাস্থ্যের অবস্থা: স্বাভাবিক / চঞ্চল`,
  },
  {
    id: "sales",
    label: "মাছ বিক্রয়",
    icon: "💰",
    category: "sales",
    title: "মাছ বিক্রয়ের হিসাব",
    content: `[মাছ বিক্রয় হিসাব]
• পুকুরের নাম: 
• মাছের জাত: 
• মোট আহরণ: কেজি
• গড় পাইকারি দর: ৳ প্রতি কেজি
• মোট বিক্রয় মূল্য: ৳
• আড়তদার/ক্রেতার নাম: 
• বাকী/নগদ: `,
  },
];

const LOCAL_STORAGE_KEY = "ccbd_farmer_notes_store";

export default function NotepadPage() {
  const [me, setMe] = useState<any>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Active / Editing Note
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCategory, setNoteCategory] = useState("general");
  const [noteDateTag, setNoteDateTag] = useState("");

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Auto-save state
  const [autoSaveStatus, setAutoSaveStatus] = useState<"saved" | "saving" | "idle">("idle");
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Speech-to-text (Voice typing)
  const [listening, setListening] = useState(false);
  const [sttError, setSttError] = useState("");
  const recogRef = useRef<any>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { show, Toast } = useToast();

  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
    loadNotes();
  }, []);

  async function loadNotes() {
    setLoading(true);
    // 1. Read from local storage for instant offline render
    let localItems: NoteItem[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) localItems = JSON.parse(raw);
    } catch {}

    if (localItems.length) {
      setNotes(localItems);
      // Select first note by default on desktop if none selected
      if (!activeNoteId && window.innerWidth >= 768 && localItems[0]) {
        openNote(localItems[0]);
      }
    }

    // 2. Fetch from server
    try {
      const res = await fetch("/api/notes", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const serverNotes: NoteItem[] = data?.notes || [];
        setNotes(serverNotes);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serverNotes));
        } catch {}
        if (!activeNoteId && serverNotes[0] && window.innerWidth >= 768) {
          openNote(serverNotes[0]);
        }
      }
    } catch {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  }

  function openNote(note: NoteItem) {
    setActiveNoteId(note.id);
    setNoteTitle(note.title || "");
    setNoteContent(note.content || "");
    setNoteCategory(note.category || "general");
    setNoteDateTag(note.dateTag || note.createdAt || "");
    setAutoSaveStatus("saved");
  }

  function createNewNote(initialCategory = "general", initialTitle = "", initialContent = "") {
    const bnDate = getBanglaDate();
    const timeStr = new Date().toLocaleTimeString("bn-BD", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const combinedDateTag = `${bnDate.formattedBn} · ${timeStr}`;

    const tempId = `note-${Date.now()}`;
    const newNote: NoteItem = {
      id: tempId,
      title: initialTitle || "নতুন নোট",
      content: initialContent || "",
      category: initialCategory,
      dateTag: combinedDateTag,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      _local: true,
    };

    const updated = [newNote, ...notes];
    setNotes(updated);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    openNote(newNote);
    setAutoSaveStatus("saved");

    // Sync creation with server in background
    fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        title: newNote.title,
        content: newNote.content,
        category: newNote.category,
        dateTag: newNote.dateTag,
      }),
    })
      .then((r) => r.ok && r.json())
      .then((d) => {
        if (d?.note) {
          setNotes((prevNotes) =>
            prevNotes.map((n) => (n.id === tempId ? d.note : n))
          );
          setActiveNoteId((prevId) => (prevId === tempId ? d.note.id : prevId));
          try {
            const currentRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (currentRaw) {
              const parsed = JSON.parse(currentRaw);
              const replaced = parsed.map((n: any) =>
                n.id === tempId ? d.note : n
              );
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(replaced));
            }
          } catch {}
        }
      })
      .catch(() => {});
  }

  /* ---------------- Auto-Save on Typing ---------------- */
  function handleTyping(field: "title" | "content" | "category", value: string) {
    if (!activeNoteId) return;

    if (field === "title") setNoteTitle(value);
    if (field === "content") setNoteContent(value);
    if (field === "category") setNoteCategory(value);

    setAutoSaveStatus("saving");

    const currentTitle = field === "title" ? value : noteTitle;
    const currentContent = field === "content" ? value : noteContent;
    const currentCategory = field === "category" ? value : noteCategory;

    // Immediately update local array & local storage
    const updatedNotes = notes.map((n) =>
      n.id === activeNoteId
        ? {
            ...n,
            title: currentTitle,
            content: currentContent,
            category: currentCategory,
            updatedAt: new Date().toISOString(),
          }
        : n
    );
    setNotes(updatedNotes);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedNotes));
    } catch {}

    // Debounced API call (600ms)
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        if (!activeNoteId.startsWith("note-")) {
          await fetch(`/api/notes/${activeNoteId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
              title: currentTitle,
              content: currentContent,
              category: currentCategory,
            }),
          });
        }
        setAutoSaveStatus("saved");
      } catch {
        setAutoSaveStatus("saved"); // Stored locally
      }
    }, 600);
  }

  /* ---------------- Voice Typing (Speech to Text) ---------------- */
  function startVoiceTyping() {
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SR) {
      setSttError("এই ব্রাউজারে ভয়েস টাইপিং সমর্থিত নয়। টাইপ করে লিখুন।");
      return;
    }

    try {
      recogRef.current?.stop();
    } catch {}

    const recog = new SR();
    recogRef.current = recog;
    recog.lang = "bn-IN";
    recog.altLangs = ["bn-BD", "en-IN"];
    recog.interimResults = false;
    recog.continuous = false;

    recog.onresult = (e: any) => {
      const transcript = Array.from(e.results)
        .map((r: any) => r[0]?.transcript)
        .join(" ")
        .trim();

      if (transcript) {
        const nextContent = noteContent ? `${noteContent} ${transcript}` : transcript;
        handleTyping("content", nextContent);
        setSttError("");
      }
      setListening(false);
    };

    recog.onerror = (e: any) => {
      setListening(false);
      setSttError(
        e?.error === "not-allowed" || e?.error === "service-not-allowed"
          ? "মাইক্রোফোনের অনুমতি দিন, অথবা লিখে দিন।"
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

  function stopVoiceTyping() {
    try {
      recogRef.current?.stop();
    } catch {}
    setListening(false);
  }

  /* ---------------- Delete Note ---------------- */
  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);

    const filtered = notes.filter((n) => n.id !== deleteTarget.id);
    setNotes(filtered);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
    } catch {}

    if (activeNoteId === deleteTarget.id) {
      if (filtered[0]) openNote(filtered[0]);
      else {
        setActiveNoteId(null);
        setNoteTitle("");
        setNoteContent("");
      }
    }

    try {
      if (!deleteTarget.id.startsWith("note-")) {
        await fetch(`/api/notes/${deleteTarget.id}`, {
          method: "DELETE",
          credentials: "same-origin",
        });
      }
      show("নোট মুছে ফেলা হয়েছে ✓", "success");
    } catch {
      show("ফোনে মুছে ফেলা হয়েছে", "info");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchesCat =
        selectedCategory === "all" || n.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesQ =
        !q ||
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.content && n.content.toLowerCase().includes(q)) ||
        (n.dateTag && n.dateTag.toLowerCase().includes(q));
      return matchesCat && matchesQ;
    });
  }, [notes, selectedCategory, searchQuery]);

  const activeNote = notes.find((n) => n.id === activeNoteId);

  return (
    <AppShell profileName={me?.profile?.name}>
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-leaf-deep flex items-center gap-2">
            <StickyNote size={32} /> চাষি নোটপ্যাড
          </h1>
          <p className="text-muted mt-1 text-[17px]">
            দৈনিক কাজের দ্রুত হিসাব, খাবার ক্রয়, চুন ও ওষুধের তারিখ এবং তাৎক্ষণিক নোট
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => createNewNote("general")}
            className="btn btn-primary btn-sm flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={18} /> নতুন নোট
          </button>
          <VoiceGuide text="এটি আপনার ব্যক্তিগত মৎস্য নোটপ্যাড। এখানে আপনি খাবার কেনার হিসাব, পুকুরে চুন বা ওষুধ প্রয়োগের তারিখ, মাছের বৃদ্ধি ও যে কোনো দরকারি কথা দ্রুত লিখে বা মুখে বলে অটো-সেভ করে রাখতে পারবেন।" />
        </div>
      </div>

      {/* Quick Templates Bar */}
      <div className="card p-3.5 mb-5 bg-gradient-to-r from-mint via-leaf-softer to-sun/30 border border-emerald-100 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
        <span className="text-[13.5px] font-bold text-leaf-deep flex items-center gap-1 shrink-0 mr-1">
          <Sparkles size={15} /> দ্রুত টেমপ্লেট:
        </span>
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() =>
              createNewNote(tpl.category, tpl.title, tpl.content)
            }
            className="text-[14px] font-semibold px-3 py-1.5 rounded-full bg-white border border-emerald-200/90 text-leaf-deep hover:bg-mint hover:border-emerald-300 transition shrink-0 shadow-2xs flex items-center gap-1.5"
          >
            <span>{tpl.icon}</span>
            <span>{tpl.label}</span>
          </button>
        ))}
      </div>

      {/* Main Grid: Notes List (Left) + Note Editor (Right).
          `min-w-0` is essential on phones: without it the horizontally
          scrollable chip rows force the single grid column wider than the
          viewport, which makes mobile browsers zoom the whole page out. */}
      <div className="grid md:grid-cols-12 gap-5 items-start min-w-0">
        {/* ================= LEFT: Notes List ================= */}
        <div
          className={`md:col-span-5 lg:col-span-4 min-w-0 space-y-3.5 ${
            activeNoteId ? "hidden md:block" : "block"
          }`}
        >
          {/* Search & Categories */}
          <div className="card p-3.5 space-y-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                className="input !py-2.5 pl-10 text-[16px] rounded-xl"
                placeholder="নোট খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-0.5 min-w-0 max-w-full">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`text-[13px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap transition ${
                    selectedCategory === cat.id
                      ? "bg-leaf text-white shadow-2xs"
                      : "bg-[#f1f6f3] text-ink-soft hover:bg-leaf-soft"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes Card List */}
          <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-0.5">
            {filteredNotes.length === 0 ? (
              <div className="card p-8 text-center text-muted">
                <FileText size={36} className="mx-auto mb-2 opacity-50" />
                <div className="text-[17px] font-semibold text-ink">
                  {searchQuery ? "কোনো মিল পাওয়া যায়নি" : "এখনো কোনো নোট নেই"}
                </div>
                <p className="text-[14.5px] mt-1">
                  উপরের "নতুন নোট" বা দ্রুত টেমপ্লেট চেপে শুরু করুন।
                </p>
              </div>
            ) : (
              filteredNotes.map((n) => {
                const isActive = n.id === activeNoteId;
                const catObj =
                  CATEGORIES.find((c) => c.id === n.category) || CATEGORIES[5];

                return (
                  <div
                    key={n.id}
                    onClick={() => openNote(n)}
                    className={`p-4 rounded-2xl border cursor-pointer transition hover:shadow-xs ${
                      isActive
                        ? "bg-mint border-[var(--leaf)] ring-1 ring-[var(--leaf)]"
                        : "bg-white border-soft hover:border-emerald-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-bold text-[17.5px] text-ink truncate flex-1">
                        {n.title || "শিরোনামহীন নোট"}
                      </h3>
                      <span
                        className={`text-[11.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${catObj.badgeCls}`}
                      >
                        {catObj.label}
                      </span>
                    </div>

                    <p className="text-[14.5px] text-ink-soft line-clamp-2 leading-snug">
                      {n.content || "(কোনো লেখা নেই)"}
                    </p>

                    {/* Date Tag */}
                    <div className="mt-2.5 pt-2 border-t border-emerald-100/60 flex items-center justify-between text-[12.5px] text-muted">
                      <span className="truncate flex items-center gap-1">
                        <Calendar size={12} />
                        {n.dateTag || "তারিখ নেই"}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(n);
                        }}
                        className="p-1 rounded text-muted hover:text-danger hover:bg-danger-soft transition"
                        title="মুছুন"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= RIGHT: Active Note Editor ================= */}
        <div
          className={`md:col-span-7 lg:col-span-8 min-w-0 ${
            !activeNoteId ? "hidden md:block" : "block"
          }`}
        >
          {activeNoteId ? (
            <div className="card p-5 sm:p-6 space-y-4 border border-emerald-100 shadow-sm bg-white">
              {/* Editor Top Bar */}
              <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-soft">
                {/* Back button for mobile */}
                <button
                  type="button"
                  onClick={() => setActiveNoteId(null)}
                  className="md:hidden btn btn-ghost btn-sm px-2.5 py-1 text-[15px]"
                >
                  ← তালিকা
                </button>

                {/* Auto-save status indicator */}
                <div className="flex items-center gap-1.5 text-[14px]">
                  {autoSaveStatus === "saving" && (
                    <span className="text-amber-800 flex items-center gap-1 font-semibold">
                      <Loader2 size={14} className="spin" />
                      সংরক্ষণ হচ্ছে...
                    </span>
                  )}
                  {autoSaveStatus === "saved" && (
                    <span className="text-emerald-900 flex items-center gap-1 font-semibold">
                      <Check size={14} />
                      স্বয়ংক্রিয় সংরক্ষিত ✓
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {/* Category Selector */}
                  <select
                    className="input !py-1.5 !px-3 text-[14.5px] rounded-xl w-auto"
                    value={noteCategory}
                    onChange={(e) => handleTyping("category", e.target.value)}
                  >
                    {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const target = notes.find((n) => n.id === activeNoteId);
                      if (target) setDeleteTarget(target);
                    }}
                    className="p-2 rounded-xl text-muted hover:text-danger hover:bg-danger-soft transition"
                    title="নোটটি মুছে ফেলুন"
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              </div>

              {/* Timestamp Tag Display */}
              <div className="flex items-center gap-2 text-[14px] text-muted flex-wrap">
                <span className="inline-flex items-center gap-1 bg-leaf-softer text-leaf-deep px-2.5 py-1 rounded-md font-semibold border border-emerald-100">
                  <Calendar size={13} /> {noteDateTag || getBanglaDate().formattedBn}
                </span>
                <span className="opacity-60">•</span>
                <span>অটো-সেভ সক্রিয়</span>
              </div>

              {/* Title Input */}
              <div>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => handleTyping("title", e.target.value)}
                  placeholder="নোটের শিরোনাম লিখুন..."
                  className="w-full text-[22px] sm:text-[24px] font-bold text-ink border-b border-soft pb-2 pt-1 focus:border-leaf outline-none bg-transparent"
                />
              </div>

              {/* Content Textarea + Voice Typing Button */}
              <div className="relative">
                <textarea
                  value={noteContent}
                  onChange={(e) => handleTyping("content", e.target.value)}
                  placeholder="এখানে আপনার দৈনিক কাজের নোট, খাবার কেনা, চুন ও ওষুধের মাত্রা বা মাছের হিসাব লিখুন বা মুখে বলুন..."
                  rows={14}
                  className="w-full text-[17.5px] leading-relaxed text-ink p-3.5 rounded-xl border border-soft focus:border-leaf outline-none bg-[#fafcfb] resize-y min-h-[300px]"
                />

                {/* Floating Microphone Voice Button */}
                <div className="absolute right-3.5 bottom-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={listening ? stopVoiceTyping : startVoiceTyping}
                    className={`h-11 px-3.5 rounded-xl flex items-center gap-1.5 font-semibold text-[14.5px] transition shadow-xs ${
                      listening
                        ? "bg-red-500 text-white animate-pulse"
                        : "bg-mint text-leaf-deep hover:bg-[#d6f0df] border border-emerald-200"
                    }`}
                    title={
                      listening
                        ? "ভয়েস টাইপিং থামান"
                        : "মুখে বলে লিখুন (বাংলা ভয়েস টাইপিং)"
                    }
                  >
                    {listening ? <MicOff size={18} /> : <Mic size={18} />}
                    <span>{listening ? "থামান" : "মুখে বলুন"}</span>
                  </button>
                </div>
              </div>

              {/* Voice Status & Error */}
              {listening && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[14.5px] flex items-center gap-2 animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="font-semibold">
                    🎙️ কথা শুনছি... যা বলবেন তা সরাসরি নোটে যুক্ত হবে
                  </span>
                </div>
              )}

              {sttError && (
                <div className="alert alert-warn py-2 text-[14px]">
                  <span>{sttError}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="card p-12 text-center text-muted">
              <StickyNote size={48} className="mx-auto mb-3 opacity-40 text-leaf" />
              <div className="text-[20px] font-bold text-ink">
                একটি নোট নির্বাচন করুন অথবা নতুন তৈরি করুন
              </div>
              <p className="text-[16px] max-w-sm mx-auto mt-2">
                খাদ্য ক্রয়ের ভাউচার, পুকুর পরিচর্যা ও ওষুধ প্রয়োগের তারিখ লিখে রাখলে
                পরে যেকোনো সময় হিসাব মেলানো সহজ হয়।
              </p>
              <button
                type="button"
                onClick={() => createNewNote("general")}
                className="btn btn-primary btn-sm mt-5 inline-flex items-center gap-1.5"
              >
                <Plus size={18} /> নতুন নোট লিখুন
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        busy={deleting}
        options={{
          title: "নোটটি মুছে ফেলবেন?",
          message: `"${deleteTarget?.title || "এই নোটটি"}" মুছে ফেলা হলে তা আর ফেরত পাওয়া যাবে না।`,
          confirmLabel: "মুছে ফেলুন",
          cancelLabel: "না, থাক",
          tone: "danger",
        }}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast />
    </AppShell>
  );
}

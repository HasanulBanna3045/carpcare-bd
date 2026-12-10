"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import {
  Phone,
  PhoneCall,
  UserCheck,
  UserPlus,
  Trash2,
  Users,
  Briefcase,
  AlertCircle,
  Loader2,
  Plus,
  Check,
} from "lucide-react";

interface CustomContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  notes?: string | null;
  createdAt?: string;
  _local?: boolean;
}

const OFFICIAL_HELPLINES = [
  {
    name: "মৎস্য অধিদপ্তর (Department of Fisheries)",
    number: "16186",
    desc: "সরকারি মৎস্য সেবা হটলাইন (সকাল ৯টা - বিকাল ৫টা)",
    badge: "সরকারি হটলাইন",
  },
  {
    name: "কৃষি তথ্য সার্ভিস (AIS)",
    number: "16123",
    desc: "কৃষি ও মৎস্য বিষয়ক বিশেষজ্ঞ পরামর্শ ও তথ্য সেবা",
    badge: "কৃষি তথ্য",
  },
  {
    name: "জাতীয় জরুরি সেবা (National Emergency)",
    number: "999",
    desc: "পুলিশ, অ্যাম্বুলেন্স ও ফায়ার সার্ভিস (২৪ ঘণ্টা)",
    badge: "২৪ ঘণ্টা জরুরি",
  },
  {
    name: "সরকারি তথ্য ও সেবা",
    number: "333",
    desc: "উপজেলা ও জেলা মৎস্য কর্মকর্তার বর্তমান নম্বর জানার কল সেন্টার",
    badge: "কল সেন্টার",
  },
];

const ROLE_SUGGESTIONS = [
  "উপজেলা মৎস্য কর্মকর্তা",
  "স্থানীয় পশু চিকিৎসক (Vet)",
  "ফিড ডিলার (খাবার বিক্রেতা)",
  "পোনা হ্যাচারি / নার্সারি",
  "জরুরি মেকানিক / ইলেকট্রিশিয়ান",
  "পুকুর শ্রমিক দল",
];

const LOCAL_STORAGE_KEY = "ccbd_custom_contacts";

export default function HelplinePage() {
  const [me, setMe] = useState<any>(null);
  const [contacts, setContacts] = useState<CustomContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<CustomContact | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { show, Toast } = useToast();

  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
    loadContacts();
  }, []);

  async function loadContacts() {
    setLoadingContacts(true);
    // 1. First load from local storage for instant offline rendering
    let localItems: CustomContact[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) localItems = JSON.parse(raw);
    } catch {}

    if (localItems.length) {
      setContacts(localItems);
    }

    // 2. Then sync with server if online
    try {
      const res = await fetch("/api/contacts", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const serverContacts: CustomContact[] = data?.contacts || [];
        setContacts(serverContacts);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serverContacts));
        } catch {}
      }
    } catch {
      // Offline fallback already loaded
    } finally {
      setLoadingContacts(false);
    }
  }

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("যোগাযোগের নাম লিখুন");
      return;
    }
    if (!role.trim()) {
      setFormError("পদবী বা ভূমিকা উল্লেখ করুন");
      return;
    }
    if (!phone.trim()) {
      setFormError("সঠিক ফোন নম্বর দিন");
      return;
    }

    setSaving(true);
    const newContactPayload = {
      name: name.trim(),
      role: role.trim(),
      phone: phone.trim(),
      notes: notes.trim() || null,
    };

    // Client-side optimistic update
    const tempId = `temp-${Date.now()}`;
    const optimisticContact: CustomContact = {
      id: tempId,
      ...newContactPayload,
      _local: true,
      createdAt: new Date().toISOString(),
    };

    const updatedList = [optimisticContact, ...contacts];
    setContacts(updatedList);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedList));
    } catch {}

    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(newContactPayload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.contact) {
          // Replace temp item with server item
          const finalizedList = updatedList.map((c) =>
            c.id === tempId ? data.contact : c
          );
          setContacts(finalizedList);
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(finalizedList));
          } catch {}
        }
        show("যোগাযোগ সফলভাবে সংরক্ষণ করা হয়েছে ✓", "success");
      } else {
        show("ফোনে সংরক্ষিত হয়েছে (ইন্টারনেট এলে সিঙ্ক হবে)", "info");
      }
      // Reset form
      setName("");
      setRole("");
      setPhone("");
      setNotes("");
      setShowForm(false);
    } catch {
      show("অফলাইনে ফোনে সংরক্ষণ করা হয়েছে", "info");
      setName("");
      setRole("");
      setPhone("");
      setNotes("");
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteContact() {
    if (!deleteTarget) return;
    setDeleting(true);

    const filtered = contacts.filter((c) => c.id !== deleteTarget.id);
    setContacts(filtered);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
    } catch {}

    try {
      if (!deleteTarget.id.startsWith("temp-")) {
        await fetch(`/api/contacts/${deleteTarget.id}`, {
          method: "DELETE",
          credentials: "same-origin",
        });
      }
      show("যোগাযোগ মুছে ফেলা হয়েছে", "success");
    } catch {
      show("ফোনে মুছে ফেলা হয়েছে", "info");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <Phone size={32} /> হেল্প লাইন ও জরুরি যোগাযোগ
        </h1>
        <p className="text-muted mt-1 text-[17px]">
          সরকারি জরুরি সেবা এবং আপনার নিজস্ব স্থানীয় বিশেষজ্ঞদের তালিকা
        </p>
      </div>

      {/* Advisory Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-mint to-teal p-5 mb-6 flex items-start gap-3.5 border border-emerald-100">
        <UserCheck className="text-leaf-deep shrink-0 mt-0.5" size={26} />
        <div className="text-[17px] text-ink leading-relaxed">
          মাছের মড়ক বা পুকুরে জরুরি সমস্যা দেখা দিলে অবহেলা না করে তাৎক্ষণিক
          স্থানীয় মৎস্য কর্মকর্তা বা নিবন্ধিত পশু চিকিৎসকের সাথে যোগাযোগ করুন।
        </div>
      </div>

      {/* ============================================================== */}
      {/* SECTION 1: Personal & Emergency Contacts (CUSTOM CONTACT MGR)   */}
      {/* ============================================================== */}
      <section className="mb-8 card p-5 sm:p-6 border-2 border-emerald-200/90 shadow-sm bg-white">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4 pb-3 border-b border-soft">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-mint text-mint-ink flex items-center justify-center shrink-0">
                <Users size={18} />
              </span>
              <h2 className="text-[22px] font-bold text-leaf-deep">
                ব্যক্তিগত ও জরুরি যোগাযোগ
              </h2>
            </div>
            <p className="text-[15px] text-muted mt-1">
              আপনার এলাকার স্থানীয় পশু চিকিৎসক, মৎস্য কর্মকর্তা, ফিড ডিলার বা মেকানিকের নম্বর সংরক্ষণ রাখুন
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn btn-primary btn-sm flex items-center gap-1.5 shrink-0"
          >
            {showForm ? "ফর্ম লুকান" : (
              <>
                <UserPlus size={18} /> নতুন নম্বর যোগ করুন
              </>
            )}
          </button>
        </div>

        {/* Add Contact Form (Expandable) */}
        {showForm && (
          <form
            onSubmit={handleAddContact}
            className="card p-4 sm:p-5 mb-5 bg-leaf-softer/70 border border-emerald-200 fade-up space-y-4"
          >
            <div className="font-bold text-[18px] text-leaf-deep flex items-center gap-2">
              <Plus size={18} /> নতুন যোগাযোগের তথ্য দিন
            </div>

            {formError && (
              <div className="alert alert-danger py-2 text-[15px]">
                <AlertCircle size={18} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="label">
                  নাম <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: ডা. মোজাম্মেল হক / সেলিম মিয়া"
                  required
                />
              </div>

              <div>
                <label className="label">
                  ফোন নম্বর <span className="text-danger">*</span>
                </label>
                <input
                  type="tel"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="যেমন: 017XXXXXXXX"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">
                পদবী বা ভূমিকা <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="input mb-2"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="যেমন: স্থানীয় পশু চিকিৎসক / উপজেলা মৎস্য কর্মকর্তা / ফিড ডিলার"
                required
              />

              {/* Quick suggestion role chips */}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="text-[13px] text-muted self-center mr-1">
                  দ্রুত বাছাই:
                </span>
                {ROLE_SUGGESTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className="text-[13px] px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-leaf-deep hover:bg-mint transition"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">অতিরিক্ত নোট (ঐচ্ছিক)</label>
              <input
                type="text"
                className="input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="যেমন: সকাল ১০টা থেকে বিকাল ৪টা পর্যন্ত পাওয়া যায় / দেবহাটা বাজার"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary flex-1"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="spin" /> সংরক্ষণ হচ্ছে...
                  </>
                ) : (
                  <>
                    <Check size={18} /> যোগাযোগ সংরক্ষণ করুন
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn btn-secondary"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {/* Contacts List */}
        {contacts.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[#fafcfb] border border-dashed border-emerald-200">
            <Users size={38} className="mx-auto text-muted mb-2.5 opacity-60" />
            <div className="text-[18px] font-bold text-ink">
              এখনো কোনো ব্যক্তিগত নম্বর সংরক্ষণ করা হয়নি
            </div>
            <p className="text-[15.5px] text-muted mt-1 max-w-md mx-auto">
              জরুরি মুহূর্তে দ্রুত কল করার জন্য আপনার স্থানীয় ভেট, মৎস্য কর্মকর্তা বা
              ফিড ডিলারের নম্বর এখনই যোগ করে রাখুন।
            </p>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="btn btn-primary btn-sm mt-4 inline-flex items-center gap-1.5"
            >
              <UserPlus size={17} /> প্রথম নম্বরটি যোগ করুন
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3.5">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="card p-4.5 bg-[#fbfdfc] border border-emerald-100/90 rounded-2xl hover:shadow-md transition flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[18.5px] text-leaf-deep truncate">
                      {c.name}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[14px] font-semibold text-mint-ink bg-mint px-2.5 py-0.5 rounded-full mt-1">
                      <Briefcase size={12.5} />
                      <span className="truncate">{c.role}</span>
                    </div>
                    <div className="text-[20px] font-bold text-ink mt-2">
                      📞 {c.phone}
                    </div>
                    {c.notes && (
                      <p className="text-[14px] text-muted mt-1 leading-snug line-clamp-2">
                        {c.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    className="p-2 rounded-xl text-muted hover:text-danger hover:bg-danger-soft transition shrink-0"
                    title="নম্বরটি মুছে ফেলুন"
                    aria-label={`${c.name} মুছে ফেলুন`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                {/* One-tap Call Now Button */}
                <a
                  href={`tel:${c.phone}`}
                  className="btn btn-primary w-full py-2.5 text-[17px] font-bold rounded-xl flex items-center justify-center gap-2 shadow-xs"
                >
                  <PhoneCall size={18} /> এখনই কল করুন
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ============================================================== */}
      {/* SECTION 2: Official Government & National Helplines             */}
      {/* ============================================================== */}
      <div className="mb-3">
        <h2 className="text-[21px] font-bold text-ink">
          সরকারি ও জাতীয় হেল্পলাইন
        </h2>
        <p className="text-[15px] text-muted mt-0.5">
          সারা দেশ থেকে ফ্রিতে অথবা স্বাভাবিক কলরেটে সেবা পাওয়া যায়
        </p>
      </div>

      <div className="space-y-3 mb-6">
        {OFFICIAL_HELPLINES.map((h, i) => (
          <div
            key={i}
            className="card p-5 flex items-center justify-between gap-3 hover:shadow-sm transition"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[19px] font-bold text-ink">{h.name}</span>
                <span className="chip chip-teal text-[12px] py-0 px-2 font-bold">
                  {h.badge}
                </span>
              </div>
              <div className="text-[15px] text-muted mt-0.5">{h.desc}</div>
              {h.number && (
                <div className="text-[22px] font-bold text-leaf-deep mt-1.5">
                  📞 {h.number}
                </div>
              )}
            </div>
            {h.number && (
              <a
                href={`tel:${h.number}`}
                className="btn btn-primary shrink-0 px-4 py-2.5"
              >
                <PhoneCall size={19} /> কল করুন
              </a>
            )}
          </div>
        ))}
      </div>

      {/* Delete Contact Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        busy={deleting}
        options={{
          title: "নম্বরটি মুছে ফেলবেন?",
          message: `আপনি কি নিশ্চিতভাবে "${deleteTarget?.name}" (${deleteTarget?.role}) এর নম্বরটি আপনার তালিকা থেকে মুছে ফেলতে চান?`,
          confirmLabel: "মুছে ফেলুন",
          cancelLabel: "না, থাক",
          tone: "danger",
        }}
        onConfirm={handleDeleteContact}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast />
    </AppShell>
  );
}

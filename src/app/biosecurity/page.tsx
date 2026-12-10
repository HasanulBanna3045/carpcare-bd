"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet, apiWrite } from "@/lib/offline-api";
import { ShieldCheck, CheckCircle2, XCircle, MinusCircle, Loader2 } from "lucide-react";

const CHECKLIST = [
  { key: "newFishQuarantined", label: "নতুন মাছ কোয়ারেন্টাইন করা হয়েছে?" },
  { key: "sickFishIsolated", label: "অসুস্থ মাছ আলাদা করা হয়েছে?" },
  { key: "equipmentDisinfected", label: "সরঞ্জাম জীবাণুমুক্ত করা হয়েছে?" },
  { key: "externalWaterRisk", label: "বাইরের পানির ঝুঁকি মূল্যায়ন?" },
  { key: "deadFishDisposed", label: "মৃত মাছ সঠিকভাবে অপসারণ?" },
  { key: "visitorControl", label: "দর্শনার্থী নিয়ন্ত্রণ আছে?" },
  { key: "fingerlingSourceVerified", label: "পোনার উৎস যাচাই করা হয়েছে?" },
];

const OPTIONS = [
  { v: "done", label: "হ্যাঁ", icon: CheckCircle2, color: "text-leaf bg-leaf-soft" },
  { v: "not_done", label: "না", icon: XCircle, color: "text-danger bg-danger-soft" },
  { v: "na", label: "প্রযোজ্য নয়", icon: MinusCircle, color: "text-muted bg-gray-100" },
];

export default function BiosecurityPage() {
  const [me, setMe] = useState<any>(null);
  const [ponds, setPonds] = useState<any[]>([]);
  const [pondId, setPondId] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [queued, setQueued] = useState(false);
  const [errMsg, setErrMsg] = useState("");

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
      if (list[0]) setPondId(list[0].id);
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pondId) return;
    setSaving(true);
    try {
      const res = await apiWrite({
        url: "/api/records/biosecurity",
        table: "biosecurity",
        body: { pondId, ...form, notes },
        display: { pondName: ponds.find((p: any) => p.id === pondId)?.name },
      });
      if (!res.ok) throw new Error(res.error || "সংরক্ষণ করা যায়নি");
      setQueued(res.queued);
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (err: any) {
      setErrMsg(err?.message || "সংরক্ষণ করা যায়নি");
      setTimeout(() => setErrMsg(""), 4000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <ShieldCheck size={32} /> বায়োসিকিউরিটি চেকলিস্ট
        </h1>
        <p className="text-muted mt-1 text-[17px]">
          প্রতিটি পুকুরের জন্য নিয়মিত চেকলিস্ট পূরণ করুন
        </p>
      </div>

      <div className="mb-5 max-w-md">
        <label className="label">পুকুর নির্বাচন</label>
        <select
          className="input"
          value={pondId}
          onChange={(e) => setPondId(e.target.value)}
        >
          <option value="">— পুকুর —</option>
          {ponds.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {pondId && (
        <form onSubmit={submit} className="card p-5 space-y-3">
          {CHECKLIST.map((item) => (
            <div
              key={item.key}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-3 rounded-xl bg-leaf-soft/40"
            >
              <div className="text-[18px] font-semibold text-ink">{item.label}</div>
              <div className="flex gap-2">
                {OPTIONS.map((o) => {
                  const active = (form[item.key] || "not_done") === o.v;
                  const Icon = o.icon;
                  return (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, [item.key]: o.v }))
                      }
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg font-semibold text-[16px] border-2 ${
                        active
                          ? `${o.color} border-current`
                          : "bg-white border-soft text-ink-soft"
                      }`}
                    >
                      <Icon size={18} /> {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div>
            <label className="label">নোট</label>
            <textarea
              className="input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {saved && (
            <div className="alert alert-success" role="status">
              <span>
                {queued
                  ? "ইন্টারনেট নেই — চেকলিস্ট ফোনে জমা হলো, সংযোগ পেলে পাঠানো হবে"
                  : "✓ চেকলিস্ট সংরক্ষণ হয়েছে"}
              </span>
            </div>
          )}

          {errMsg && (
            <div className="alert alert-danger" role="alert">
              <span>{errMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary btn-block btn-lg"
          >
            {saving ? <Loader2 className="spin" /> : "চেকলিস্ট সংরক্ষণ করুন"}
          </button>
        </form>
      )}
    </AppShell>
  );
}

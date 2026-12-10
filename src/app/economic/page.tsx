"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet, apiWrite, mergePendingRecords } from "@/lib/offline-api";
import { Wallet, Plus, Trash2, TrendingDown, TrendingUp, Loader2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

export default function EconomicPage() {
  const [me, setMe] = useState<any>(null);
  const [ponds, setPonds] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [pondId, setPondId] = useState<string>("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { show, Toast } = useToast();
  const [form, setForm] = useState({
    fingerlingCost: "",
    feedCost: "",
    treatmentCost: "",
    limeChemicalCost: "",
    labourCost: "",
    leaseCost: "",
    otherCost: "",
    totalSaleValue: "",
    expectedSaleValue: "",
    averagePricePerKg: "",
    totalProductionKg: "",
    mortalityKg: "",
    reducedGrowth: false,
    abandonedFarming: false,
    notes: "",
  });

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
    const onSynced = () => pondId && load();
    window.addEventListener("ccbd:synced", onSynced);
    window.addEventListener("online", onSynced);
    return () => {
      window.removeEventListener("ccbd:synced", onSynced);
      window.removeEventListener("online", onSynced);
    };
  }, [pondId]);

  useEffect(() => {
    if (pondId) load();
  }, [pondId]);

  async function load() {
    const res = await apiGet<any>(`/api/records/economic?pondId=${pondId}`);
    const names = new Map<string, string>(ponds.map((p: any) => [p.id, p.name]));
    const merged = await mergePendingRecords("economic", res.data?.records || [], names);
    setRecords(merged.filter((r: any) => !r.record?.pondId || r.record.pondId === pondId));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiWrite({
        url: "/api/records/economic",
        table: "economic",
        body: { pondId, ...form },
        display: { pondName: ponds.find((p: any) => p.id === pondId)?.name },
      });
      if (!res.ok) {
        show(res.error || "সংরক্ষণ করা যায়নি", "error");
        return;
      }
      show(
        res.queued
          ? "ইন্টারনেট নেই — হিসাব ফোনে জমা হলো, সংযোগ পেলে পাঠানো হবে"
          : "হিসাব সংরক্ষণ হয়েছে"
      );
      setShowForm(false);
      setForm({
        fingerlingCost: "",
        feedCost: "",
        treatmentCost: "",
        limeChemicalCost: "",
        labourCost: "",
        leaseCost: "",
        otherCost: "",
        totalSaleValue: "",
        expectedSaleValue: "",
        averagePricePerKg: "",
        totalProductionKg: "",
        mortalityKg: "",
        reducedGrowth: false,
        abandonedFarming: false,
        notes: "",
      });
      load();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/records/economic/${pendingDelete}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error();
      show("হিসাব মুছে ফেলা হয়েছে");
      load();
    } catch {
      show("মুছে ফেলা যায়নি", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-leaf-deep flex items-center gap-2">
            <Wallet size={32} /> আর্থিক হিসাব
          </h1>
          <p className="text-muted mt-1 text-[17px]">
            খরচ, বিক্রয় ও লাভ-ক্ষতি ট্র্যাক করুন
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          disabled={!pondId}
          className="btn btn-primary"
        >
          <Plus size={18} /> নতুন রেকর্ড
        </button>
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

      {records.length > 0 && (
        <div className="space-y-3 mb-5">
          {records.map((r: any) => {
            const totalCost =
              Number(r.record.fingerlingCost || 0) +
              Number(r.record.feedCost || 0) +
              Number(r.record.treatmentCost || 0) +
              Number(r.record.limeChemicalCost || 0) +
              Number(r.record.labourCost || 0) +
              Number(r.record.leaseCost || 0) +
              Number(r.record.otherCost || 0);
            const sale = Number(r.record.totalSaleValue || 0);
            const net = sale - totalCost;
            const diseaseLoss =
              Number(r.record.treatmentCost || 0) +
              Number(r.record.mortalityKg || 0) *
                Number(r.record.averagePricePerKg || 0);
            return (
              <div key={r.record.id} className="card p-5">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <div className="text-[15px] text-muted">
                      {new Date(r.record.recordedAt).toLocaleDateString("bn-BD")}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                      <Stat label="মোট খরচ" value={`৳ ${totalCost.toLocaleString("bn-BD")}`} color="danger" />
                      <Stat label="মোট বিক্রয়" value={`৳ ${sale.toLocaleString("bn-BD")}`} color="leaf" />
                      <Stat
                        label="নিট লাভ"
                        value={`${net >= 0 ? "+" : ""}৳ ${net.toLocaleString("bn-BD")}`}
                        color={net >= 0 ? "leaf" : "danger"}
                      />
                      <Stat
                        label="রোগজনিত ক্ষতি (প্রা.)"
                        value={`৳ ${diseaseLoss.toLocaleString("bn-BD")}`}
                        color="warn"
                      />
                    </div>
                    {r.record.reducedGrowth && (
                      <div className="mt-2 chip chip-warn">⬇ বৃদ্ধি কম হয়েছে</div>
                    )}
                    {r.record.abandonedFarming && (
                      <div className="mt-2 chip chip-danger">চাষ বন্ধ করা হয়েছে</div>
                    )}
                  </div>
                  <button
                    onClick={() => setPendingDelete(r.record.id)}
                    className="p-2 rounded-lg hover:bg-danger-soft text-danger"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {records.length === 0 && pondId && (
        <div className="card p-8 text-center text-muted">কোনো রেকর্ড নেই</div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setShowForm(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[22px] font-bold mb-4 text-leaf-deep">
              নতুন আর্থিক রেকর্ড
            </h3>
            <form onSubmit={submit} className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  { k: "fingerlingCost", label: "পোনা খরচ" },
                  { k: "feedCost", label: "খাদ্য খরচ" },
                  { k: "treatmentCost", label: "চিকিৎসা খরচ" },
                  { k: "limeChemicalCost", label: "চুন/রাসায়নিক খরচ" },
                  { k: "labourCost", label: "শ্রম খরচ" },
                  { k: "leaseCost", label: "লিজ খরচ" },
                  { k: "otherCost", label: "অন্যান্য খরচ" },
                  { k: "expectedSaleValue", label: "প্রত্যাশিত বিক্রয় মূল্য" },
                  { k: "totalSaleValue", label: "প্রকৃত বিক্রয় মূল্য" },
                  { k: "averagePricePerKg", label: "প্রতি কেজি দর" },
                  { k: "totalProductionKg", label: "মোট উৎপাদন (কেজি)" },
                  { k: "mortalityKg", label: "মৃত মাছ (কেজি)" },
                ].map((f) => (
                  <div key={f.k}>
                    <label className="label">{f.label}</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={(form as any)[f.k]}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, [f.k]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-soft cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-[var(--leaf)]"
                    checked={form.reducedGrowth}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, reducedGrowth: e.target.checked }))
                    }
                  />
                  <span className="text-[17px]">বৃদ্ধি কম হয়েছে</span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl border border-soft cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-[var(--danger)]"
                    checked={form.abandonedFarming}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, abandonedFarming: e.target.checked }))
                    }
                  />
                  <span className="text-[17px]">চাষ abandoned</span>
                </label>
              </div>

              <div>
                <label className="label">নোট</label>
                <textarea
                  className="input"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn btn-secondary flex-1"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary flex-1"
                >
                  {saving ? <Loader2 className="spin" /> : "সংরক্ষণ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!pendingDelete}
        busy={deleting}
        options={{
          title: "হিসাব মুছে ফেলবেন?",
          message: "এই আর্থিক রেকর্ডটি স্থায়ীভাবে মুছে যাবে।",
          confirmLabel: "মুছে ফেলুন",
        }}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      <Toast />
    </AppShell>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: "leaf" | "danger" | "warn";
}) {
  const colorMap = {
    leaf: "text-leaf-deep",
    danger: "text-danger",
    warn: "text-warn",
  };
  const iconMap = {
    leaf: <TrendingUp size={18} />,
    danger: <TrendingDown size={18} />,
    warn: <Wallet size={18} />,
  };
  return (
    <div>
      <div className={`text-[14px] text-muted flex items-center gap-1`}>
        {iconMap[color]} {label}
      </div>
      <div className={`text-[22px] font-bold ${colorMap[color]}`}>{value}</div>
    </div>
  );
}

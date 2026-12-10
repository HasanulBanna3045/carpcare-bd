"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import VoiceGuide from "@/components/VoiceGuide";
import { VOICE_TEXTS } from "@/lib/i18n";
import {
  WATER_COLORS,
  WATER_SMELLS,
  FISH_FEEDING,
  FISH_BEHAVIOR,
  OVERALL_CONDITIONS,
} from "@/lib/constants";
import { Droplets, Plus, Loader2, Trash2, AlertTriangle, Info } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useOfflineRecords } from "@/lib/use-offline-records";

const INFERENCES: Record<string, { bn: string; param: string; severity: string }[]> = {
  "বাজে গন্ধ": [{ bn: "অ্যামোনিয়ার মাত্রা বেশি হতে পারে", param: "NH3", severity: "warning" }],
  "পচা গন্ধ": [{ bn: "পানিতে জৈব পদার্থ পচছে — অক্সিজেন কম, অ্যামোনিয়া বেশি", param: "DO/NH3", severity: "danger" }],
  "অ্যামোনিয়ার গন্ধ": [{ bn: "অ্যামোনিয়া খুব বেশি — দ্রুত পানি পরিবর্তন করুন", param: "NH3", severity: "danger" }],
  "কালো": [{ bn: "হাইড্রোজেন সালফাইড (H2S) থাকতে পারে", param: "H2S", severity: "danger" }],
  "দুধের মতো সাদা": [{ bn: "পানি দূষিত, তাৎক্ষণিক ব্যবস্থা নিন", param: "turbidity", severity: "warning" }],
  "গাঢ় সবুজ": [{ bn: "অতিরিক্ত শৈবাল — রাতে অক্সিজেন কমে যেতে পারে", param: "DO", severity: "warning" }],
  "লালচে": [{ bn: "লোহা বা প্লাঙ্কটন সমস্যা হতে পারে", param: "iron", severity: "info" }],
  "একদম খাচ্ছে না": [
    { bn: "পানির গুণমান খারাপ হতে পারে", param: "general", severity: "warning" },
    { bn: "অক্সিজেন কম থাকলে মাছ খায় না — এরেটর চালান", param: "DO", severity: "warning" },
    { bn: "রোগের লক্ষণ হতে পারে", param: "disease", severity: "warning" },
  ],
  "কম খাচ্ছে": [{ bn: "পানির গুণমান বা রোগ পরীক্ষা করুন", param: "general", severity: "info" }],
  "পানির উপরে ভাসছে": [{ bn: "দ্রবীভূত অক্সিজেন কম — এরেটর চালান", param: "DO", severity: "danger" }],
  "অস্থির": [{ bn: "অক্সিজেন কম বা বিষাক্ত পদার্থ", param: "DO/toxic", severity: "warning" }],
  "পাথরে ঘষছে": [{ bn: "পরজীবী বা চর্ম রোগ হতে পারে", param: "parasite", severity: "warning" }],
};

export default function WaterQualityPage() {
  const {
    me,
    ponds,
    records,
    pondId,
    setPondId,
    loading,
    loadRecords,
    saveRecord,
  } = useOfflineRecords("water-quality");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { show, Toast } = useToast();
  const [form, setForm] = useState({
    temperatureC: "",
    ph: "",
    dissolvedOxygen: "",
    ammoniaMgL: "",
    nitriteMgL: "",
    transparencyCm: "",
    alkalinityMgL: "",
    waterColor: "",
    waterSmell: "",
    fishFeeding: "",
    fishBehavior: "",
    overallCondition: "",
    notes: "",
    recordedAt: new Date().toISOString().slice(0, 16),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveRecord({ pondId, ...form });
      if (!res.ok) throw new Error(res.error || "সংরক্ষণ করা যায়নি");
      show(
        res.queued
          ? "ইন্টারনেট নেই — রেকর্ড ফোনে জমা হলো, সংযোগ পেলে পাঠানো হবে"
          : "রেকর্ড সংরক্ষণ হয়েছে"
      );
      setShowForm(false);
      setForm({
        temperatureC: "",
        ph: "",
        dissolvedOxygen: "",
        ammoniaMgL: "",
        nitriteMgL: "",
        transparencyCm: "",
        alkalinityMgL: "",
        waterColor: "",
        waterSmell: "",
        fishFeeding: "",
        fishBehavior: "",
        overallCondition: "",
        notes: "",
        recordedAt: new Date().toISOString().slice(0, 16),
      });
    } catch (err: any) {
      show(err?.message || "সংরক্ষণ করা যায়নি", "error");
    } finally {
      setSaving(false);
    }
  }

  function askDelete(id: string) {
    setPendingDelete(id);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.startsWith("pending-")) {
        const { removePendingByTempId } = await import("@/lib/offline-api");
        await removePendingByTempId(pendingDelete);
        show("জমা থাকা রেকর্ড বাতিল করা হয়েছে");
        await loadRecords();
        return;
      }
      const res = await fetch(`/api/records/water-quality/${pendingDelete}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error();
      show("রেকর্ড মুছে ফেলা হয়েছে");
      loadRecords();
    } catch {
      show("মুছে ফেলা যায়নি", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  // Collect inferences based on the latest record
  const latest = records[0]?.record;
  const inferences: { bn: string; severity: string }[] = [];
  if (latest) {
    for (const key of ["waterSmell", "waterColor", "fishFeeding", "fishBehavior"]) {
      const v = latest[key];
      if (v && INFERENCES[v]) {
        INFERENCES[v].forEach((i) => inferences.push({ bn: i.bn, severity: i.severity }));
      }
    }
    // Also check numeric if present
    if (latest.ph && (Number(latest.ph) < 6.5 || Number(latest.ph) > 8.5))
      inferences.push({ bn: `pH ${latest.ph} — স্বাভাবিক সীমার বাইরে (৬.৫-৮.৫)`, severity: "warning" });
    if (latest.dissolvedOxygen && Number(latest.dissolvedOxygen) < 5)
      inferences.push({ bn: "দ্রবীভূত অক্সিজেন ৫ mg/L-এর নিচে", severity: "danger" });
    if (latest.ammoniaMgL && Number(latest.ammoniaMgL) > 0.05)
      inferences.push({ bn: "অ্যামোনিয়া ০.০৫ mg/L-এর বেশি", severity: "danger" });
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-leaf-deep">পানির গুণমান</h1>
          <p className="text-muted mt-1 text-[17px]">
            সংখ্যা অথবা সাধারণ পর্যবেক্ষণ — যা পারেন রেকর্ড করুন
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <VoiceGuide text={VOICE_TEXTS.water.bn} />
          <button
            onClick={() => setShowForm(true)}
            disabled={!pondId}
            className="btn btn-primary"
          >
            <Plus size={18} /> নতুন রেকর্ড
          </button>
        </div>
      </div>

      <div className="mb-5">
        <label className="label">পুকুর নির্বাচন</label>
        <select
          className="input max-w-md"
          value={pondId}
          onChange={(e) => setPondId(e.target.value)}
          disabled={loading}
        >
          <option value="">— পুকুর বাছাই করুন —</option>
          {ponds.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.pondId})
            </option>
          ))}
        </select>
      </div>

      {!pondId ? (
        <div className="card p-6 text-center text-muted">
          প্রথমে একটি পুকুর বাছাই করুন
        </div>
      ) : (
        <>
          {latest && (
            <div className="card p-5 mb-5 bg-gradient-to-r from-aqua to-sky">
              <div className="flex items-center gap-2 font-bold text-[19px] text-aqua-deep mb-2">
                <Droplets size={22} /> সর্বশেষ অবস্থা (
                {new Date(latest.recordedAt).toLocaleString("bn-BD")})
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {latest.overallCondition && (
                  <span className="chip chip-aqua">{latest.overallCondition}</span>
                )}
                {latest.ph && <span className="chip">pH {latest.ph}</span>}
                {latest.temperatureC && (
                  <span className="chip">{latest.temperatureC}°C</span>
                )}
                {latest.dissolvedOxygen && (
                  <span className="chip">DO {latest.dissolvedOxygen}</span>
                )}
                {latest.waterColor && (
                  <span className="chip chip-sky">রঙ: {latest.waterColor}</span>
                )}
                {latest.waterSmell && (
                  <span className="chip chip-warn">গন্ধ: {latest.waterSmell}</span>
                )}
                {latest.fishFeeding && (
                  <span className="chip">খাদ্য: {latest.fishFeeding}</span>
                )}
              </div>
              {inferences.length > 0 && (
                <div className="rounded-xl bg-white/70 p-3">
                  <div className="flex items-center gap-2 font-bold text-[17px] text-ink mb-2">
                    <AlertTriangle size={18} className="text-warn" /> সম্ভাব্য সমস্যা
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[16px]">
                    {inferences.map((i, idx) => (
                      <li
                        key={idx}
                        className={
                          i.severity === "danger"
                            ? "text-danger font-semibold"
                            : i.severity === "warning"
                              ? "text-warn font-semibold"
                              : "text-ink-soft"
                        }
                      >
                        {i.bn}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <h2 className="text-[22px] font-bold mb-3">রেকর্ড ইতিহাস</h2>
          {records.length === 0 ? (
            <div className="card p-6 text-center text-muted">
              কোনো রেকর্ড নেই
            </div>
          ) : (
            <div className="card divide-y divide-soft">
              {records.map((r: any) => (
                <div
                  key={r.record.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-[18px]">
                      {new Date(r.record.recordedAt).toLocaleString("bn-BD")}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[16px] text-ink-soft">
                      {r.record.ph && <span>pH: {r.record.ph}</span>}
                      {r.record.temperatureC && (
                        <span>তাপ: {r.record.temperatureC}°C</span>
                      )}
                      {r.record.dissolvedOxygen && (
                        <span>DO: {r.record.dissolvedOxygen} mg/L</span>
                      )}
                      {r.record.ammoniaMgL && (
                        <span>NH3: {r.record.ammoniaMgL} mg/L</span>
                      )}
                      {r.record.waterColor && (
                        <span>রঙ: {r.record.waterColor}</span>
                      )}
                      {r.record.waterSmell && (
                        <span>গন্ধ: {r.record.waterSmell}</span>
                      )}
                      {r.record.fishFeeding && (
                        <span>খাদ্য: {r.record.fishFeeding}</span>
                      )}
                      {r.record.fishBehavior && (
                        <span>আচরণ: {r.record.fishBehavior}</span>
                      )}
                    </div>
                    {r.record.notes && (
                      <div className="mt-2 text-[15px] text-muted">
                        নোট: {r.record.notes}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => askDelete(r.record.id)}
                    className="p-2 rounded-lg hover:bg-danger-soft text-danger"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[22px] font-bold text-leaf-deep">
                নতুন পানির রেকর্ড
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 rounded-lg hover:bg-leaf-soft"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-leaf-soft p-3 mb-4 flex gap-2 text-[16px] text-leaf-deep">
              <Info size={20} />
              <span>
                যে পরিমাপ করতে পারেন তা দিন। বাকি ফাঁকা রাখুন — শুধু রঙ, গন্ধ, খাদ্য,
                আচরণ দিয়েও রেকর্ড করতে পারবেন।
              </span>
            </div>

            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Field
                  label="তাপমাত্রা (°C)"
                  value={form.temperatureC}
                  onChange={(v) => setForm({ ...form, temperatureC: v })}
                  type="number"
                  step="0.1"
                />
                <Field
                  label="pH"
                  value={form.ph}
                  onChange={(v) => setForm({ ...form, ph: v })}
                  type="number"
                  step="0.1"
                />
                <Field
                  label="দ্রবীভূত O₂ (mg/L)"
                  value={form.dissolvedOxygen}
                  onChange={(v) => setForm({ ...form, dissolvedOxygen: v })}
                  type="number"
                  step="0.1"
                />
                <Field
                  label="অ্যামোনিয়া NH3 (mg/L)"
                  value={form.ammoniaMgL}
                  onChange={(v) => setForm({ ...form, ammoniaMgL: v })}
                  type="number"
                  step="0.01"
                />
                <Field
                  label="নাইট্রাইট (mg/L)"
                  value={form.nitriteMgL}
                  onChange={(v) => setForm({ ...form, nitriteMgL: v })}
                  type="number"
                  step="0.01"
                />
                <Field
                  label="স্বচ্ছতা (cm)"
                  value={form.transparencyCm}
                  onChange={(v) => setForm({ ...form, transparencyCm: v })}
                  type="number"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="পানির রঙ"
                  value={form.waterColor}
                  onChange={(v) => setForm({ ...form, waterColor: v })}
                  options={WATER_COLORS}
                />
                <SelectField
                  label="পানির গন্ধ"
                  value={form.waterSmell}
                  onChange={(v) => setForm({ ...form, waterSmell: v })}
                  options={WATER_SMELLS}
                />
                <SelectField
                  label="মাছ খাবার খাচ্ছে?"
                  value={form.fishFeeding}
                  onChange={(v) => setForm({ ...form, fishFeeding: v })}
                  options={FISH_FEEDING}
                />
                <SelectField
                  label="মাছের আচরণ"
                  value={form.fishBehavior}
                  onChange={(v) => setForm({ ...form, fishBehavior: v })}
                  options={FISH_BEHAVIOR}
                />
                <SelectField
                  label="সার্বিক অবস্থা"
                  value={form.overallCondition}
                  onChange={(v) => setForm({ ...form, overallCondition: v })}
                  options={OVERALL_CONDITIONS}
                />
                <div>
                  <label className="label">তারিখ ও সময়</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.recordedAt}
                    onChange={(e) =>
                      setForm({ ...form, recordedAt: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="label">নোট</label>
                <textarea
                  className="input"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
          title: "রেকর্ড মুছে ফেলবেন?",
          message: "এই পানির রেকর্ডটি স্থায়ীভাবে মুছে যাবে।",
          confirmLabel: "মুছে ফেলুন",
        }}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      <Toast />
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type={type}
        step={step}
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <select
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">— বাছাই করুন —</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

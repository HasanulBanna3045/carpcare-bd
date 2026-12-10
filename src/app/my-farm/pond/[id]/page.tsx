"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import Link from "next/link";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import {
  Fish,
  Ruler,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Droplet,
  Activity,
  Wallet,
  Loader2,
  ChevronLeft,
} from "lucide-react";

export default function PondDetailPage() {
  const params = useParams<{ id: string }>();
  const pondId = params.id;

  const [me, setMe] = useState<any>(null);
  const [pond, setPond] = useState<any>(null);
  const [species, setSpecies] = useState<any[]>([]);
  const [linkedSpeciesIds, setLinkedSpeciesIds] = useState<string[]>([]);
  const [stocking, setStocking] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"stocking" | "water" | "disease" | "economic">(
    "stocking"
  );
  const [showStockingModal, setShowStockingModal] = useState(false);
  const [pendingStocking, setPendingStocking] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { show, Toast } = useToast();
  const [showSpeciesModal, setShowSpeciesModal] = useState(false);
  const [editingStocking, setEditingStocking] = useState<any>(null);
  const [waterRecords, setWaterRecords] = useState<any[]>([]);
  const [diseaseRecords, setDiseaseRecords] = useState<any[]>([]);
  const [economicRecords, setEconomicRecords] = useState<any[]>([]);

  async function load() {
    setLoading(true);
    const [meR, pondR, speciesR, stockR, waterR, diseaseR, econR] =
      await Promise.all([
        fetch("/api/auth/me").then((r) => r.json()),
        fetch(`/api/ponds/${pondId}`).then((r) => r.json()),
        fetch(`/api/species?pondId=${pondId}`).then((r) => r.json()),
        fetch(`/api/stocking?pondId=${pondId}`).then((r) => r.json()),
        fetch(`/api/records/water-quality?pondId=${pondId}`).then((r) => r.json()),
        fetch(`/api/records/disease?pondId=${pondId}`).then((r) => r.json()),
        fetch(`/api/records/economic?pondId=${pondId}`).then((r) => r.json()),
      ]);
    setMe(meR);
    setPond(pondR.pond);
    setSpecies(speciesR.species || []);
    setLinkedSpeciesIds(speciesR.selectedIds || []);
    setStocking(stockR.records || []);
    setWaterRecords(waterR.records || []);
    setDiseaseRecords(diseaseR.records || []);
    setEconomicRecords(econR.records || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [pondId]);

  // Species linked to THIS pond only (pond-specific stocking rule)
  const pondLinkedSpecies = linkedSpeciesIds
    ? species.filter((s: any) => linkedSpeciesIds.includes(s.id))
    : [];

  async function confirmDeleteStocking() {
    if (!pendingStocking) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/stocking/${pendingStocking}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error();
      show("মজুদ রেকর্ড মুছে ফেলা হয়েছে");
      load();
    } catch {
      show("মুছে ফেলা যায়নি", "error");
    } finally {
      setDeleting(false);
      setPendingStocking(null);
    }
  }

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="mb-5">
        <Link
          href="/my-farm"
          className="inline-flex items-center gap-1 text-leaf-deep font-semibold text-[17px] mb-3"
        >
          <ChevronLeft size={20} /> খামারে ফিরে যান
        </Link>
        {loading ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="spin text-leaf" size={40} />
          </div>
        ) : pond ? (
          <>
            <div className="card p-6 bg-gradient-to-r from-leaf-soft to-aqua mb-5">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="chip mb-2">
                    <Fish size={14} /> {pond.pondId}
                  </div>
                  <h1 className="text-leaf-deep">{pond.name}</h1>
                  <div className="flex flex-wrap gap-4 mt-2 text-[17px] text-ink-soft">
                    <span className="flex items-center gap-1">
                      <Ruler size={16} />{" "}
                      {pond.areaBigha ? `${pond.areaBigha} বিঘা` : "আয়তন দেয়নি"}
                    </span>
                    <span>💧 {pond.waterSource || "পানির উৎস দেয়নি"}</span>
                    <span>📏 {pond.depth ? `${pond.depth} ফুট` : "গভীরতা দেয়নি"}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="chip chip-aqua">
                    {cultureStatusBn(pond.cultureStatus)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {pondLinkedSpecies.length === 0 ? (
                  <span className="text-muted text-[16px]">
                    কোনো মাছের প্রজাতি নির্বাচন করা হয়নি
                  </span>
                ) : (
                  pondLinkedSpecies.map((s: any) => (
                    <span key={s.id} className="chip">
                      🐟 {s.nameBn || s.name}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 flex-wrap mb-5 border-b border-soft">
              {[
                { k: "stocking", label: "মজুদ", icon: Fish },
                { k: "water", label: "পানির রেকর্ড", icon: Droplet },
                { k: "disease", label: "রোগ রেকর্ড", icon: Activity },
                { k: "economic", label: "আর্থিক", icon: Wallet },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.k}
                    onClick={() => setTab(t.k as any)}
                    className={`px-4 py-3 font-semibold text-[17px] border-b-[3px] flex items-center gap-2 ${
                      tab === t.k
                        ? "border-leaf text-leaf-deep"
                        : "border-transparent text-muted"
                    }`}
                  >
                    <Icon size={18} /> {t.label}
                  </button>
                );
              })}
            </div>

            {tab === "stocking" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[22px] font-bold">মাছের মজুদ রেকর্ড</h2>
                  <button
                    onClick={() => {
                      setEditingStocking(null);
                      setShowStockingModal(true);
                    }}
                    className="btn btn-primary"
                  >
                    <Plus size={18} /> নতুন মজুদ
                  </button>
                  <button
                    onClick={() => setShowSpeciesModal(true)}
                    className="btn btn-secondary"
                  >
                    <Plus size={18} /> নতুন প্রজাতি
                  </button>
                </div>
                {pondLinkedSpecies.length === 0 ? (
                  <div className="card p-6 text-center">
                    <p className="text-[17px] text-ink-soft mb-3">
                      এই পুকুরে কোনো প্রজাতি যোগ করা হয়নি। প্রজাতি যোগ করুন তারপর মজুদ
                      রেকর্ড দিন।
                    </p>
                    <button
                      onClick={() => setShowSpeciesModal(true)}
                      className="btn btn-primary"
                    >
                      <Plus size={18} /> প্রজাতি যোগ করুন
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {pondLinkedSpecies.map((sp: any) => {
                      const spRecords = stocking.filter(
                        (r: any) => r.record?.speciesId === sp.id
                      );
                      return (
                        <div key={sp.id} className="card p-5">
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="text-[20px] font-bold text-leaf-deep flex items-center gap-2">
                              🐟 {sp.nameBn || sp.name}
                            </h3>
                            <button
                              onClick={() => {
                                setEditingStocking({ speciesId: sp.id });
                                setShowStockingModal(true);
                              }}
                              className="btn btn-secondary text-[15px] py-2 px-3"
                            >
                              <Plus size={16} /> রেকর্ড
                            </button>
                          </div>
                          {spRecords.length === 0 ? (
                            <p className="text-muted text-[16px]">
                              কোনো মজুদ রেকর্ড নেই
                            </p>
                          ) : (
                            <div className="divide-y divide-soft">
                              {spRecords.map((r: any) => (
                                <div
                                  key={r.record.id}
                                  className="py-3 flex flex-wrap items-center gap-3 justify-between"
                                >
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
                                    <InfoBlock
                                      label="সংখ্যা"
                                      value={r.record.fingerlingCount || "—"}
                                    />
                                    <InfoBlock
                                      label="মজুদ তারিখ"
                                      value={
                                        r.record.stockingDate
                                          ? new Date(
                                              r.record.stockingDate
                                            ).toLocaleDateString("bn-BD")
                                          : "—"
                                      }
                                    />
                                    <InfoBlock
                                      label="উৎস"
                                      value={r.record.source || "—"}
                                    />
                                    <InfoBlock
                                      label="মোট খরচ"
                                      value={
                                        r.record.totalCost
                                          ? `৳ ${r.record.totalCost}`
                                          : "—"
                                      }
                                    />
                                  </div>
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => {
                                        setEditingStocking(r.record);
                                        setShowStockingModal(true);
                                      }}
                                      className="p-2 rounded-lg hover:bg-leaf-soft text-leaf-deep"
                                    >
                                      <Edit2 size={18} />
                                    </button>
                                    <button
                                      onClick={() => setPendingStocking(r.record.id)}
                                      className="p-2 rounded-lg hover:bg-danger-soft text-danger"
                                    >
                                      <Trash2 size={18} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === "water" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[22px] font-bold">পানির গুণমান রেকর্ড</h2>
                  <Link href={`/water-quality?pondId=${pondId}`} className="btn btn-primary">
                    <Plus size={18} /> নতুন রেকর্ড
                  </Link>
                </div>
                {waterRecords.length === 0 ? (
                  <div className="card p-6 text-center text-muted">
                    কোনো রেকর্ড নেই
                  </div>
                ) : (
                  <div className="card divide-y divide-soft">
                    {waterRecords.map((r: any) => (
                      <div key={r.record.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold">
                            {new Date(r.record.recordedAt).toLocaleString("bn-BD")}
                          </div>
                          <span className="chip chip-aqua">
                            {r.record.overallCondition || "—"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-2 text-[16px] text-ink-soft">
                          {r.record.ph && <span>pH: {r.record.ph}</span>}
                          {r.record.temperatureC && (
                            <span>তাপ: {r.record.temperatureC}°C</span>
                          )}
                          {r.record.dissolvedOxygen && (
                            <span>DO: {r.record.dissolvedOxygen} mg/L</span>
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
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "disease" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[22px] font-bold">রোগ রেকর্ড</h2>
                  <Link href={`/disease?pondId=${pondId}`} className="btn btn-primary">
                    <Plus size={18} /> নতুন রেকর্ড
                  </Link>
                </div>
                {diseaseRecords.length === 0 ? (
                  <div className="card p-6 text-center text-muted">
                    কোনো রোগ রেকর্ড নেই
                  </div>
                ) : (
                  <div className="card divide-y divide-soft">
                    {diseaseRecords.map((r: any) => (
                      <div key={r.record.id} className="p-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="font-semibold text-[18px]">
                            {r.record.possibleDisease || "অজানা সমস্যা"}
                          </div>
                          <span className="chip chip-danger">
                            মৃত্যু: {r.record.mortalityCount || 0}
                          </span>
                        </div>
                        <div className="text-[16px] text-muted mt-1">
                          {new Date(r.record.recordedAt).toLocaleDateString("bn-BD")}
                        </div>
                        {r.record.notes && (
                          <p className="mt-2 text-[16px]">{r.record.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "economic" && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[22px] font-bold">আর্থিক রেকর্ড</h2>
                  <Link href={`/economic?pondId=${pondId}`} className="btn btn-primary">
                    <Plus size={18} /> নতুন রেকর্ড
                  </Link>
                </div>
                {economicRecords.length === 0 ? (
                  <div className="card p-6 text-center text-muted">
                    কোনো আর্থিক রেকর্ড নেই
                  </div>
                ) : (
                  <div className="space-y-3">
                    {economicRecords.map((r: any) => {
                      const totalCost =
                        Number(r.record.fingerlingCost || 0) +
                        Number(r.record.feedCost || 0) +
                        Number(r.record.treatmentCost || 0) +
                        Number(r.record.limeChemicalCost || 0) +
                        Number(r.record.labourCost || 0) +
                        Number(r.record.leaseCost || 0) +
                        Number(r.record.otherCost || 0);
                      const net =
                        Number(r.record.totalSaleValue || 0) - totalCost;
                      return (
                        <div key={r.record.id} className="card p-5">
                          <div className="flex items-center justify-between flex-wrap gap-3">
                            <div>
                              <div className="font-bold text-[19px]">
                                {new Date(
                                  r.record.recordedAt
                                ).toLocaleDateString("bn-BD")}
                              </div>
                              <div className="text-[16px] text-muted">
                                মোট খরচ: ৳ {totalCost.toLocaleString("bn-BD")}
                              </div>
                            </div>
                            <div
                              className={`text-[22px] font-bold ${
                                net >= 0 ? "text-leaf-deep" : "text-danger"
                              }`}
                            >
                              {net >= 0 ? "+" : ""}
                              ৳ {net.toLocaleString("bn-BD")}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="card p-6 text-center text-muted">
            পুকুর পাওয়া যায়নি
          </div>
        )}
      </div>

      {showSpeciesModal && (
        <AddSpeciesModal
          pondId={pondId}
          allSpecies={species}
          linkedIds={linkedSpeciesIds}
          onClose={() => setShowSpeciesModal(false)}
          onSaved={() => {
            setShowSpeciesModal(false);
            load();
          }}
        />
      )}

      {showStockingModal && pond && (
        <StockingModal
          pondId={pondId}
          species={pondLinkedSpecies}
          existing={editingStocking?.speciesId ? editingStocking : null}
          presetSpeciesId={
            editingStocking?.speciesId && !editingStocking?.id
              ? editingStocking.speciesId
              : null
          }
          onClose={() => setShowStockingModal(false)}
          onSaved={() => {
            setShowStockingModal(false);
            load();
          }}
        />
      )}
      <ConfirmDialog
        open={!!pendingStocking}
        busy={deleting}
        options={{
          title: "মজুদ রেকর্ড মুছবেন?",
          message: "এই মজুদের তথ্য স্থায়ীভাবে মুছে যাবে।",
          confirmLabel: "মুছে ফেলুন",
        }}
        onConfirm={confirmDeleteStocking}
        onCancel={() => setPendingStocking(null)}
      />
      <Toast />
    </AppShell>
  );
}

function InfoBlock({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <div className="text-[14px] text-muted">{label}</div>
      <div className="text-[17px] font-semibold">{value}</div>
    </div>
  );
}

function cultureStatusBn(s: string) {
  const map: Record<string, string> = {
    preparation: "প্রস্তুতি",
    stocked: "মজুদ হয়েছে",
    growing: "চাষ চলছে",
    harvesting: "আহরণ চলছে",
    harvested: "আহরণ সম্পন্ন",
    fallow: "পতিত",
  };
  return map[s] || s;
}

function StockingModal({
  pondId,
  species,
  existing,
  presetSpeciesId,
  onClose,
  onSaved,
}: {
  pondId: string;
  species: any[];
  existing: any;
  presetSpeciesId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    speciesId: existing?.speciesId || presetSpeciesId || species[0]?.id || "",
    fingerlingCount: existing?.fingerlingCount?.toString() || "",
    fingerlingSize: existing?.fingerlingSize || "",
    averageWeightG: existing?.averageWeightG?.toString() || "",
    stockingDate: existing?.stockingDate
      ? new Date(existing.stockingDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    source: existing?.source || "হ্যাচারি",
    pricePerFingerling: existing?.pricePerFingerling?.toString() || "",
    totalCost: existing?.totalCost?.toString() || "",
    notes: existing?.notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.speciesId) {
      setError("মাছের প্রজাতি বাছাই করুন");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const url = existing?.id
        ? `/api/records/stocking/${existing.id}`
        : "/api/stocking";
      const method = existing?.id ? "PATCH" : "POST";
      const body = { pondId, ...form };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed");
      onSaved();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={existing?.id ? "মজুদ রেকর্ড এডিট" : "নতুন মজুদ রেকর্ড"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div>
          <label className="label">মাছের প্রজাতি *</label>
          <select
            className="input"
            value={form.speciesId}
            onChange={(e) => setForm({ ...form, speciesId: e.target.value })}
            required
            disabled={species.length === 1}
          >
            {species.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.nameBn || s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">পোনার সংখ্যা</label>
            <input
              type="number"
              className="input"
              value={form.fingerlingCount}
              onChange={(e) =>
                setForm({ ...form, fingerlingCount: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">পোনার সাইজ</label>
            <input
              className="input"
              value={form.fingerlingSize}
              placeholder="ইঞ্চি"
              onChange={(e) =>
                setForm({ ...form, fingerlingSize: e.target.value })
              }
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">মজুদ তারিখ</label>
            <input
              type="date"
              className="input"
              value={form.stockingDate}
              onChange={(e) =>
                setForm({ ...form, stockingDate: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">উৎস</label>
            <select
              className="input"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
            >
              {["হ্যাচারি", "ফিশ ফার্ম", "নার্সারি", "স্থানীয় বাজার", "অন্যান্য"].map(
                (s) => (
                  <option key={s}>{s}</option>
                )
              )}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">প্রতি পোনা দাম</label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={form.pricePerFingerling}
              onChange={(e) =>
                setForm({ ...form, pricePerFingerling: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">মোট খরচ</label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={form.totalCost}
              onChange={(e) => setForm({ ...form, totalCost: e.target.value })}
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
        {error && <div className="text-danger text-[16px]">{error}</div>}
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            বাতিল
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? <Loader2 className="spin" /> : "সংরক্ষণ"}
          </button>
        </div>
      </form>
    </Modal>
  );
}


function AddSpeciesModal({
  pondId,
  allSpecies,
  linkedIds,
  onClose,
  onSaved,
}: {
  pondId: string;
  allSpecies: any[];
  linkedIds: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [ids, setIds] = useState<string[]>(linkedIds);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function toggle(id: string) {
    setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function createSpecies() {
    if (!custom.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/species", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: custom.trim(), nameBn: custom.trim(), pondId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      setIds((p) => [...p, d.species.id]);
      setCustom("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/ponds/${pondId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ speciesIds: ids }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      onSaved();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const available = allSpecies.filter((s: any) => !ids.includes(s.id));

  return (
    <Modal title="এই পুকুরের প্রজাতি" onClose={onClose}>
      <p className="text-[16px] text-muted mb-3">
        শুধু এখানে নির্বাচিত প্রজাতিগুলোই মজুদ রেকর্ডে দেখা যাবে।
      </p>
      <div className="flex flex-wrap gap-2 mb-4">
        {ids.map((id) => {
          const sp = allSpecies.find((x: any) => x.id === id);
          if (!sp) return null;
          return (
            <button
              key={id}
              onClick={() => toggle(id)}
              className="px-3 py-2 rounded-lg text-[16px] font-semibold bg-leaf text-white border-2 border-leaf"
            >
              ✓ {sp.nameBn || sp.name}
            </button>
          );
        })}
        {ids.length === 0 && (
          <span className="text-muted text-[16px]">কোনো প্রজাতি নির্বাচিত নেই</span>
        )}
      </div>

      {available.length > 0 && (
        <>
          <div className="label">যোগ করতে পারেন:</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {available.map((s: any) => (
              <button
                key={s.id}
                onClick={() => toggle(s.id)}
                className="px-3 py-2 rounded-lg text-[16px] font-semibold bg-white border-2 border-soft text-ink-soft"
              >
                + {s.nameBn || s.name}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="flex gap-2 mb-4">
        <input
          className="input flex-1"
          placeholder="নতুন প্রজাতির নাম লিখুন"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <button
          onClick={createSpecies}
          disabled={busy || !custom.trim()}
          className="btn btn-ghost"
        >
          + তৈরি করুন
        </button>
      </div>

      {error && <div className="text-danger text-[16px] mb-2">{error}</div>}
      <div className="flex gap-2 pt-1">
        <button onClick={onClose} className="btn btn-secondary flex-1">
          বাতিল
        </button>
        <button onClick={save} disabled={busy} className="btn btn-primary flex-1">
          {busy ? "সংরক্ষণ..." : "সংরক্ষণ করুন"}
        </button>
      </div>
    </Modal>
  );
}

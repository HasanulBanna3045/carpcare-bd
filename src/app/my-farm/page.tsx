"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import VoiceGuide from "@/components/VoiceGuide";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { VOICE_TEXTS } from "@/lib/i18n";
import {
  Plus,
  Waves,
  Ruler,
  FileText,
  Fish,
  MapPin,
  Edit2,
  Trash2,
  ChevronRight,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import Modal from "@/components/Modal";

interface Farm {
  id: string;
  name: string;
  district?: string | null;
  upazila?: string | null;
  union?: string | null;
  village?: string | null;
  ownership?: string | null;
  totalArea?: string | null;
  pondCount?: number;
}
interface Pond {
  id: string;
  pondId: string;
  name: string;
  areaBigha?: string | null;
  cultureStatus?: string;
  farmId: string;
}

export default function MyFarmPage() {
  const [me, setMe] = useState<any>(null);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [ponds, setPonds] = useState<Pond[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFarmModal, setShowFarmModal] = useState(false);
  const [showPondModal, setShowPondModal] = useState(false);
  const [selectedFarm, setSelectedFarm] = useState<string>("");

  async function load() {
    setLoading(true);
    const [meR, farmR, pondR] = await Promise.all([
      apiGet<any>("/api/auth/me").then((r) => r.data || {}),
      apiGet<any>("/api/farms").then((r) => r.data || {}),
      apiGet<any>("/api/ponds").then((r) => r.data || {}),
    ]);
    setMe(meR);
    setFarms(farmR.farms || []);
    setPonds(pondR.ponds || []);
    if (farmR.farms?.[0]) setSelectedFarm(farmR.farms[0].id);
    setLoading(false);
  }

  const [pendingPond, setPendingPond] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { show, Toast } = useToast();

  useEffect(() => {
    load();
  }, []);

  async function confirmDeletePond() {
    if (!pendingPond) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ponds/${pendingPond.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error();
      show("পুকুর মুছে ফেলা হয়েছে");
      load();
    } catch {
      show("পুকুর মুছে ফেলা যায়নি", "error");
    } finally {
      setDeleting(false);
      setPendingPond(null);
    }
  }

  const filteredPonds = selectedFarm
    ? ponds.filter((p) => p.farmId === selectedFarm)
    : ponds;

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-leaf-deep">আমার খামার</h1>
          <p className="text-muted text-[17px] mt-1">
            খামার, পুকুর ও মজুদ ব্যবস্থাপনা
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <VoiceGuide text={VOICE_TEXTS.farm.bn} />
          <button
            onClick={() => setShowFarmModal(true)}
            className="btn btn-primary"
          >
            <Plus size={20} /> নতুন খামার
          </button>
          {farms.length > 0 && (
            <button
              onClick={() => setShowPondModal(true)}
              className="btn btn-secondary"
            >
              <Plus size={20} /> নতুন পুকুর
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="spin text-leaf" size={40} />
        </div>
      ) : farms.length === 0 ? (
        <div className="card p-10 text-center">
          <Waves size={52} className="mx-auto text-leaf mb-3" />
          <h3 className="text-[22px] font-bold text-ink">
            এখনো কোনো খামার যোগ করা হয়নি
          </h3>
          <p className="text-muted mt-2 mb-5">
            আপনার প্রথম খামারটি যোগ করে পুকুর ও মজুদ ব্যবস্থাপনা শুরু করুন।
          </p>
          <button
            onClick={() => setShowFarmModal(true)}
            className="btn btn-primary btn-lg"
          >
            <Plus size={20} /> প্রথম খামার যোগ করুন
          </button>
        </div>
      ) : (
        <>
          {/* Farm selector */}
          <div className="flex gap-2 flex-wrap mb-6">
            {farms.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFarm(f.id)}
                className={`px-4 py-2 rounded-xl font-semibold text-[17px] border-2 ${
                  selectedFarm === f.id
                    ? "border-leaf bg-leaf-soft text-leaf-deep"
                    : "border-soft bg-white text-ink-soft"
                }`}
              >
                〰️ {f.name}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {farms
              .filter((f) => f.id === selectedFarm)
              .map((f) => (
                <div
                  key={f.id}
                  className="card p-5 md:col-span-3 bg-gradient-to-r from-leaf-soft to-aqua"
                >
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div>
                      <div className="chip chip-aqua mb-2">
                        <Waves size={14} /> খামার
                      </div>
                      <h3 className="text-[24px] font-bold text-leaf-deep">
                        {f.name}
                      </h3>
                      <div className="flex flex-wrap gap-3 mt-2 text-[16px] text-ink-soft">
                        {f.district && (
                          <span className="flex items-center gap-1">
                            <MapPin size={16} />{" "}
                            {[f.union, f.upazila, f.district]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        )}
                        {f.ownership && (
                          <span className="flex items-center gap-1">
                            <FileText size={16} /> {f.ownership}
                          </span>
                        )}
                        {f.totalArea && (
                          <span className="flex items-center gap-1">
                            <Ruler size={16} /> {f.totalArea} বিঘা
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <div className="rounded-xl bg-white px-4 py-3 text-center">
                        <div className="text-[28px] font-bold text-leaf-deep">
                          {f.pondCount ??
                            ponds.filter((p) => p.farmId === f.id).length}
                        </div>
                        <div className="text-[14px] text-muted">পুকুর</div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>

          <h2 className="text-[22px] font-bold mb-4">পুকুরসমূহ</h2>
          {filteredPonds.length === 0 ? (
            <div className="card p-8 text-center">
              <Fish size={48} className="mx-auto text-muted mb-3" />
              <p className="text-[18px] text-ink-soft mb-4">
                এই খামারে এখনো কোনো পুকুর নেই
              </p>
              <button
                onClick={() => setShowPondModal(true)}
                className="btn btn-primary"
              >
                <Plus size={20} /> পুকুর যোগ করুন
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPonds.map((p) => (
                <div key={p.id} className="card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Fish size={20} className="text-leaf" />
                        <div className="text-[20px] font-bold">{p.name}</div>
                      </div>
                      <div className="text-[14px] text-muted">{p.pondId}</div>
                    </div>
                    {p.cultureStatus && (
                      <span className="chip">
                        {cultureStatusLabel(p.cultureStatus)}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[16px]">
                    <div className="text-muted">আয়তন:</div>
                    <div className="font-semibold">
                      {p.areaBigha ? `${p.areaBigha} বিঘা` : "—"}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/my-farm/pond/${p.id}`}
                      className="btn btn-primary flex-1 text-[16px]"
                    >
                      বিস্তারিত <ChevronRight size={18} />
                    </Link>
                    <button
                      onClick={() => setPendingPond({ id: p.id, name: p.name })}
                      className="btn btn-danger px-3"
                      aria-label="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {showFarmModal && (
        <FarmModal
          onClose={() => setShowFarmModal(false)}
          onSaved={() => {
            setShowFarmModal(false);
            load();
          }}
        />
      )}
      {showPondModal && (
        <PondModal
          farms={farms}
          defaultFarmId={selectedFarm}
          onClose={() => setShowPondModal(false)}
          onSaved={() => {
            setShowPondModal(false);
            load();
          }}
        />
      )}
      <ConfirmDialog
        open={!!pendingPond}
        busy={deleting}
        options={{
          title: "পুকুর মুছে ফেলবেন?",
          message: `“${pendingPond?.name ?? ""}” এবং এর সব মজুদ ও রেকর্ড স্থায়ীভাবে মুছে যাবে।`,
          confirmLabel: "মুছে ফেলুন",
        }}
        onConfirm={confirmDeletePond}
        onCancel={() => setPendingPond(null)}
      />
      <Toast />
    </AppShell>
  );
}

function cultureStatusLabel(s: string) {
  const map: Record<string, string> = {
    preparation: "প্রস্তুতি",
    stocked: "মজুদ",
    growing: "চাষ চলছে",
    harvesting: "আহরণ",
    harvested: "সম্পন্ন",
    fallow: "পতিত",
  };
  return map[s] || s;
}

function FarmModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    district: "",
    upazila: "",
    union: "",
    village: "",
    ownership: "নিজস্ব পুকুর",
    totalArea: "",
    pondCount: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("খামারের নাম লিখুন");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/farms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(form),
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
    <Modal title="নতুন খামার যোগ করুন" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div>
          <label className="label">খামারের নাম *</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">জেলা</label>
            <input
              className="input"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
            />
          </div>
          <div>
            <label className="label">উপজেলা</label>
            <input
              className="input"
              value={form.upazila}
              onChange={(e) => setForm({ ...form, upazila: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">ইউনিয়ন</label>
            <input
              className="input"
              value={form.union}
              onChange={(e) => setForm({ ...form, union: e.target.value })}
            />
          </div>
          <div>
            <label className="label">গ্রাম</label>
            <input
              className="input"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">মালিকানা</label>
            <select
              className="input"
              value={form.ownership}
              onChange={(e) => setForm({ ...form, ownership: e.target.value })}
            >
              <option value="নিজস্ব পুকুর">নিজস্ব</option>
              <option value="লিজ পুকুর">লিজ</option>
            </select>
          </div>
          <div>
            <label className="label">মোট জমি (বিঘা)</label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={form.totalArea}
              onChange={(e) => setForm({ ...form, totalArea: e.target.value })}
            />
          </div>
        </div>
        {error && <div className="text-danger text-[16px]">{error}</div>}
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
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
    </Modal>
  );
}

function PondModal({
  farms,
  defaultFarmId,
  onClose,
  onSaved,
}: {
  farms: Farm[];
  defaultFarmId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [farmId, setFarmId] = useState(defaultFarmId || farms[0]?.id || "");
  const [form, setForm] = useState({
    name: "",
    areaBigha: "",
    pondType: "",
    waterSource: "",
    depth: "",
    cultureStatus: "preparation",
    speciesIds: [] as string[],
  });
  const [speciesList, setSpeciesList] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [customSpecies, setCustomSpecies] = useState("");
  const [addingSpecies, setAddingSpecies] = useState(false);

  useEffect(() => {
    apiGet<any>("/api/species").then((r) => setSpeciesList(r.data?.species || []));
  }, []);

  function toggleSpecies(id: string) {
    setForm((f) => ({
      ...f,
      speciesIds: f.speciesIds.includes(id)
        ? f.speciesIds.filter((x) => x !== id)
        : [...f.speciesIds, id],
    }));
  }

  async function addCustomSpecies() {
    if (!customSpecies.trim()) return;
    setAddingSpecies(true);
    try {
      const res = await fetch("/api/species", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: customSpecies, nameBn: customSpecies }),
      });
      const d = await res.json();
      setSpeciesList((s) => [...s, d.species]);
      setForm((f) => ({ ...f, speciesIds: [...f.speciesIds, d.species.id] }));
      setCustomSpecies("");
    } finally {
      setAddingSpecies(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!farmId) {
      setError("কোন খামারে পুকুরটি আছে তা বাছাই করুন");
      return;
    }
    if (!form.name.trim()) {
      setError("পুকুরের নাম লিখুন");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/ponds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ farmId, ...form }),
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
    <Modal title="নতুন পুকুর যোগ করুন" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div>
          <label className="label">কোন খামারে? *</label>
          <select
            className="input"
            value={farmId}
            onChange={(e) => setFarmId(e.target.value)}
            required
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">পুকুরের নাম *</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="যেমন: পুকুর ০১"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">আয়তন (বিঘা)</label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={form.areaBigha}
              onChange={(e) => setForm({ ...form, areaBigha: e.target.value })}
            />
          </div>
          <div>
            <label className="label">গভীরতা (ফুট)</label>
            <input
              type="number"
              step="0.1"
              className="input"
              value={form.depth}
              onChange={(e) => setForm({ ...form, depth: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">পুকুরের ধরন</label>
            <input
              className="input"
              value={form.pondType}
              placeholder="নার্সারি / স্টকিং"
              onChange={(e) => setForm({ ...form, pondType: e.target.value })}
            />
          </div>
          <div>
            <label className="label">পানির উৎস</label>
            <input
              className="input"
              value={form.waterSource}
              placeholder="নদী / নলকূপ / বৃষ্টি"
              onChange={(e) => setForm({ ...form, waterSource: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="label">মাছের প্রজাতি (একাধিক নির্বাচন করুন)</label>
          <div className="max-h-40 overflow-y-auto border border-soft rounded-xl p-2 flex flex-wrap gap-2">
            {speciesList.map((s) => {
              const selected = form.speciesIds.includes(s.id);
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggleSpecies(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-[16px] font-semibold border-2 ${
                    selected
                      ? "bg-leaf text-white border-leaf"
                      : "bg-white border-soft text-ink-soft"
                  }`}
                >
                  {s.nameBn || s.name}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-2">
            <input
              className="input flex-1"
              placeholder="নতুন প্রজাতি যোগ করুন"
              value={customSpecies}
              onChange={(e) => setCustomSpecies(e.target.value)}
            />
            <button
              type="button"
              onClick={addCustomSpecies}
              disabled={addingSpecies || !customSpecies}
              className="btn btn-secondary"
            >
              + যোগ
            </button>
          </div>
        </div>

        {error && <div className="text-danger text-[16px]">{error}</div>}
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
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
    </Modal>
  );
}

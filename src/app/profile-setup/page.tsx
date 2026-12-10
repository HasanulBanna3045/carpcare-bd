"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DISTRICTS } from "@/lib/constants";
import { UserRound, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { logout as doLogout } from "@/lib/client-auth";

export default function ProfileSetupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    age: "",
    gender: "পুরুষ",
    district: "",
    upazila: "",
    union: "",
    village: "",
    ownership: "নিজস্ব পুকুর",
    leaseCost: "",
    leaseCostPerBigha: "",
    leaseDuration: "",
  });

  useEffect(() => {
    // prefill mobile/email from current session if available
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.profile) {
          setForm((f) => ({
            ...f,
            name: data.profile.name || "",
            mobile: data.profile.mobile || data.user?.mobile || "",
            email: data.profile.email || data.user?.email || "",
          }));
        } else if (data.user) {
          // Reuse what the farmer already typed during registration
          let preName = "";
          let preMobile = "";
          try {
            preName = sessionStorage.getItem("ccbd_prefill_name") || "";
            preMobile = sessionStorage.getItem("ccbd_prefill_mobile") || "";
          } catch {
            /* storage optional */
          }
          setForm((f) => ({
            ...f,
            name: preName || f.name,
            mobile: data.user.mobile || preMobile || "",
            email: data.user.email || "",
          }));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const districtList = Object.keys(DISTRICTS);
  const upazilaList = form.district ? DISTRICTS[form.district] || [] : [];

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("আপনার নাম লিখুন");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!form.mobile.trim()) {
      setError("মোবাইল নম্বর লিখুন");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!form.district) {
      setError("আপনার জেলা বাছাই করুন");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/farmer-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "সংরক্ষণ করা যায়নি");
      try {
        sessionStorage.removeItem("ccbd_prefill_name");
        sessionStorage.removeItem("ccbd_prefill_mobile");
      } catch {
        /* storage optional */
      }
      window.location.replace("/dashboard");
    } catch (err: any) {
      setError(err?.message || "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Loader2 className="spin text-leaf" size={44} />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-8 bg-[linear-gradient(180deg,#eaf7ef_0%,#f6f9f7_50%,#e6f3f2_100%)]">
      <div className="max-w-xl mx-auto">
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-leaf text-white flex items-center justify-center mb-3">
            <UserRound size={34} />
          </div>
          <h1 className="text-[26px] font-bold text-leaf-deep">
            কৃষক প্রোফাইল তৈরি
          </h1>
          <p className="text-muted mt-1 text-center text-[17px]">
            আপনার প্রাথমিক তথ্য দিন
          </p>
          <button
            type="button"
            onClick={() => doLogout()}
            className="link mt-3 text-[16px]"
          >
            অন্য অ্যাকাউন্ট ব্যবহার করুন
          </button>
        </div>

        {error && (
          <div className="alert alert-danger mb-4" role="alert" aria-live="assertive">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="alert alert-info mb-4">
          <span>
            এটি একবারই পূরণ করতে হবে। এরপর থেকে সরাসরি আপনার ড্যাশবোর্ড খুলবে।
          </span>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="pf-name">কৃষকের নাম *</label>
            <input
              id="pf-name"
              className="input"
              autoComplete="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="pf-mobile">মোবাইল নম্বর *</label>
            <input
              id="pf-mobile"
              className="input"
              inputMode="numeric"
              autoComplete="tel"
              value={form.mobile}
              onChange={(e) => update("mobile", e.target.value)}
              required
              placeholder="01XXXXXXXXX"
            />
          </div>
          <div>
            <label className="label" htmlFor="pf-email">ইমেইল (ঐচ্ছিক)</label>
            <input
              id="pf-email"
              type="email"
              className="input"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="pf-age">বয়স</label>
              <input
                id="pf-age"
                type="number"
                className="input"
                value={form.age}
                onChange={(e) => update("age", e.target.value)}
                min={10}
                max={120}
              />
            </div>
            <div>
              <label className="label" htmlFor="pf-gender">লিঙ্গ</label>
              <select
                id="pf-gender"
                className="input"
                value={form.gender}
                onChange={(e) => update("gender", e.target.value)}
              >
                <option value="পুরুষ">পুরুষ</option>
                <option value="মহিলা">মহিলা</option>
                <option value="অন্যান্য">অন্যান্য</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="pf-district">জেলা *</label>
            <select
              id="pf-district"
              className="input"
              value={form.district}
              onChange={(e) => {
                update("district", e.target.value);
                update("upazila", "");
              }}
              required
            >
              <option value="">জেলা বাছাই করুন</option>
              {districtList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="pf-upazila">উপজেলা</label>
            <select
              id="pf-upazila"
              className="input"
              value={form.upazila}
              onChange={(e) => update("upazila", e.target.value)}
              disabled={!form.district}
            >
              <option value="">উপজেলা বাছাই করুন</option>
              {upazilaList.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="pf-union">ইউনিয়ন</label>
              <input
                id="pf-union"
                className="input"
                value={form.union}
                onChange={(e) => update("union", e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="pf-village">গ্রাম</label>
              <input
                id="pf-village"
                className="input"
                value={form.village}
                onChange={(e) => update("village", e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label">খামার মালিকানা</label>
            <div className="grid grid-cols-2 gap-2">
              {["নিজস্ব পুকুর", "লিজ পুকুর"].map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => update("ownership", o)}
                  className={`rounded-xl border-2 p-3 font-semibold flex items-center justify-center gap-2 text-[17px] ${
                    form.ownership === o
                      ? "border-leaf bg-leaf-soft text-leaf-deep"
                      : "border-soft bg-white"
                  }`}
                >
                  {form.ownership === o && <CheckCircle2 size={20} />}
                  {o}
                </button>
              ))}
            </div>
          </div>

          {form.ownership === "লিজ পুকুর" && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">মোট লিজ খরচ</label>
                <input
                  type="number"
                  className="input"
                  value={form.leaseCost}
                  onChange={(e) => update("leaseCost", e.target.value)}
                />
              </div>
              <div>
                <label className="label">প্রতি বিঘা</label>
                <input
                  type="number"
                  className="input"
                  value={form.leaseCostPerBigha}
                  onChange={(e) => update("leaseCostPerBigha", e.target.value)}
                />
              </div>
              <div>
                <label className="label">মেয়াদ</label>
                <input
                  className="input"
                  value={form.leaseDuration}
                  placeholder="যেমন ১ বছর"
                  onChange={(e) => update("leaseDuration", e.target.value)}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary btn-block btn-lg mt-4"
          >
            {saving ? (
              <>
                <Loader2 className="spin" size={22} /> সংরক্ষণ হচ্ছে...
              </>
            ) : (
              "সংরক্ষণ করে ড্যাশবোর্ডে যান"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

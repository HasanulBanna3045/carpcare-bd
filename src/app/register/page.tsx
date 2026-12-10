"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import {
  Fish,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";
import { register } from "@/lib/client-auth";

function strengthOf(pw: string) {
  if (pw.length < 6) return { pct: 25, label: "দুর্বল", cls: "bg-[var(--danger)]" };
  if (pw.length < 9) return { pct: 60, label: "মোটামুটি", cls: "bg-[var(--warn)]" };
  return { pct: 100, label: "শক্তিশালী", cls: "bg-[var(--leaf)]" };
}

function RegisterForm() {
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    password: "",
    confirmPassword: "",
    researchConsent: true,
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (error) setError("");
  }

  const pwStrength = strengthOf(form.password);
  const pwMatch =
    form.confirmPassword.length > 0 && form.password === form.confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;

    if (!form.name.trim()) return setError("আপনার নাম লিখুন");
    if (!form.mobile.trim()) return setError("মোবাইল নম্বর লিখুন");
    if (form.password.length < 6)
      return setError("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে");
    if (form.password !== form.confirmPassword)
      return setError("দুইবার একই পাসওয়ার্ড লিখুন");

    busy.current = true;
    setLoading(true);
    setError("");

    const res = await register(form);
    if (!res.ok) {
      setError(res.error || "অ্যাকাউন্ট তৈরি করা যায়নি");
      setLoading(false);
      busy.current = false;
      return;
    }

    // Carry the typed name forward so profile setup is pre-filled.
    try {
      sessionStorage.setItem("ccbd_prefill_name", form.name.trim());
      sessionStorage.setItem("ccbd_prefill_mobile", form.mobile.trim());
    } catch {
      /* storage optional */
    }
    window.location.replace("/language-setup");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-[linear-gradient(180deg,#eaf7ef_0%,#f6f9f7_45%,#e6f3f2_100%)]">
      <div className="w-full max-w-md fade-up">
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-[24px] bg-leaf text-white flex items-center justify-center shadow-lg mb-4">
            <Fish size={44} />
          </div>
          <h1 className="text-leaf-deep">নতুন অ্যাকাউন্ট</h1>
          <p className="text-muted mt-1 text-[17px]">কয়েক ধাপেই শুরু করুন</p>
        </div>

        <div className="card p-7">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="name">
                কৃষকের নাম <span className="text-danger">*</span>
              </label>
              <input
                id="name"
                className="input"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="আপনার পূর্ণ নাম"
                autoComplete="name"
                disabled={loading}
              />
            </div>

            <div>
              <label className="label" htmlFor="mobile">
                মোবাইল নম্বর <span className="text-danger">*</span>
              </label>
              <input
                id="mobile"
                className="input"
                value={form.mobile}
                onChange={(e) => update("mobile", e.target.value)}
                placeholder="01712345678"
                inputMode="numeric"
                autoComplete="tel"
                disabled={loading}
              />
              <p className="help">এই নম্বর দিয়েই পরে লগইন করবেন</p>
            </div>

            <div>
              <label className="label" htmlFor="email">
                ইমেইল <span className="text-muted font-normal">(ঐচ্ছিক)</span>
              </label>
              <input
                id="email"
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="you@email.com"
                autoComplete="email"
                autoCapitalize="none"
                disabled={loading}
              />
            </div>

            <div>
              <label className="label" htmlFor="pw">
                পাসওয়ার্ড <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  id="pw"
                  type={showPass ? "text" : "password"}
                  className="input pr-14"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-3 rounded-xl text-muted hover:text-leaf hover:bg-leaf-soft"
                  aria-label={showPass ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-[#eef2ef] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pwStrength.cls}`}
                      style={{ width: `${pwStrength.pct}%` }}
                    />
                  </div>
                  <span className="text-[14px] text-muted">{pwStrength.label}</span>
                </div>
              )}
            </div>

            <div>
              <label className="label" htmlFor="pw2">
                পাসওয়ার্ড আবার দিন <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  id="pw2"
                  type={showPass ? "text" : "password"}
                  className={`input ${pwMatch ? "pr-12" : ""}`}
                  value={form.confirmPassword}
                  onChange={(e) => update("confirmPassword", e.target.value)}
                  autoComplete="new-password"
                  disabled={loading}
                />
                {pwMatch && (
                  <Check
                    size={22}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-success"
                  />
                )}
              </div>
            </div>

            <label className="flex items-start gap-3 mt-2 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 w-5 h-5 accent-[var(--leaf)] shrink-0"
                checked={form.researchConsent}
                onChange={(e) => update("researchConsent", e.target.checked)}
                disabled={loading}
              />
              <span className="text-[16px] text-ink-soft leading-snug">
                আমি বুঝতে পারছি যে আমার দেওয়া কৃষি তথ্য CarpCare BD-এর সেবা ও
                গবেষণার উদ্দেশ্যে ব্যবহার হতে পারে।
              </span>
            </label>

            {error && (
              <div className="alert alert-danger" role="alert" aria-live="assertive">
                <AlertCircle size={20} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-block btn-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="spin" size={22} /> তৈরি হচ্ছে...
                </>
              ) : (
                "অ্যাকাউন্ট তৈরি করুন"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-soft text-center">
            <p className="text-[17px] text-ink-soft">
              ইতিমধ্যে অ্যাকাউন্ট আছে?{" "}
              <Link href="/login" className="link">
                লগইন করুন
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen grid place-items-center">
          <Loader2 className="spin text-leaf" size={36} />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}

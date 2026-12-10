"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Fish, Eye, EyeOff, Loader2, AlertCircle, Sparkles, WifiOff } from "lucide-react";
import { login, safeNext } from "@/lib/client-auth";
import { offlineLogin as doOfflineLogin } from "@/lib/offline-auth";
import { prefetchForOffline } from "@/lib/prefetch";

function LoginForm() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const busy = useRef(false);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
  }, []);

  async function submit(id: string, pass: string) {
    if (busy.current) return; // guard against double-submit
    busy.current = true;
    setError("");
    setLoading(true);

    const offline = typeof navigator !== "undefined" && !navigator.onLine;

    // Offline: verify against this device's saved credential instead of the
    // network, so a farmer who has logged in before can still get in.
    if (offline) {
      const result = await doOfflineLogin(id.trim(), pass);
      if (result.ok) {
        setOfflineMode(true);
      } else if (result.locked) {
        setError(
          result.error ||
            `অনেকগুলো ভুল চেষ্টা হয়েছে। ${result.retryAfterSeconds} সেকেন্ড পরে আবার চেষ্টা করুন।`
        );
        setLoading(false);
        busy.current = false;
        return;
      } else {
        setError(
          result.error ||
            "পাসওয়ার্ড মিলছে না, অথবা এই ফোনে আগে অনলাইন লগইন হয়নি। অ্যানলাইনে লগইন করুন।"
        );
        setLoading(false);
        busy.current = false;
        return;
      }
    } else {
      const res = await login(id.trim(), pass);
      if (!res.ok) {
        setError(res.error || "লগইন করা যায়নি");
        setLoading(false);
        busy.current = false;
        return;
      }
    }

    // Online: also pull the farmer's data down so the app keeps working if
    // the connection drops later. Offline this is already available locally.
    if (!offline) {
      setPreparing(true);
      await Promise.race([
        prefetchForOffline(true),
        new Promise((r) => setTimeout(r, 6000)),
      ]);
    }

    // Hard navigation so the server definitely sees the new session cookie.
    window.location.replace(next);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim()) {
      setError("মোবাইল নম্বর বা ইমেইল লিখুন");
      firstField.current?.focus();
      return;
    }
    if (!password) {
      setError("পাসওয়ার্ড লিখুন");
      return;
    }
    submit(identifier, password);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-[linear-gradient(180deg,#eaf7ef_0%,#f6f9f7_45%,#e6f3f2_100%)]">
      <div className="w-full max-w-md fade-up">
        {/* Brand */}
        <div className="flex flex-col items-center mb-7">
          <div className="w-20 h-20 rounded-[24px] bg-leaf text-white flex items-center justify-center shadow-lg mb-4">
            <Fish size={44} />
          </div>
          <h1 className="text-leaf-deep">CarpCare BD</h1>
          <p className="text-muted mt-1 text-[17px] text-center">
            বাংলাদেশের মাছ চাষিদের স্মার্ট সহকারী
          </p>
        </div>

        <div className="card p-7">
          <h2 className="mb-1">স্বাগতম! 👋</h2>
          {offlineMode && (
            <div className="alert alert-info mb-4">
              <WifiOff size={19} className="shrink-0 mt-0.5" />
              <span>
                অফলাইনে প্রবেশ করেছেন। ইন্টারনেট ফিরে এলে তথ্য সিঙ্ক হবে।
              </span>
            </div>
          )}
          <p className="text-muted text-[16px] mb-5">
            আপনার অ্যাকাউন্টে প্রবেশ করুন
          </p>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="identifier">
                মোবাইল নম্বর বা ইমেইল
              </label>
              <input
                id="identifier"
                ref={firstField}
                type="text"
                className={`input ${error && !identifier.trim() ? "input-error" : ""}`}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="01712345678"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                disabled={loading}
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  className="input pr-14"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="আপনার পাসওয়ার্ড"
                  autoComplete="current-password"
                  enterKeyHint="go"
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
            </div>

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
                  <Loader2 className="spin" size={22} />{" "}
                  {preparing ? "অফলাইনের জন্য তথ্য নেওয়া হচ্ছে..." : "প্রবেশ করা হচ্ছে..."}
                </>
              ) : (
                "লগইন করুন"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-soft text-center">
            <p className="text-[17px] text-ink-soft">
              নতুন চাষি?{" "}
              <Link
                href={next !== "/dashboard" ? `/register?next=${encodeURIComponent(next)}` : "/register"}
                className="link"
              >
                অ্যাকাউন্ট তৈরি করুন
              </Link>
            </p>
          </div>

          {/* Demo */}
          <div className="mt-5 rounded-[var(--r-md)] bg-mint p-4">
            <div className="flex items-center gap-2 text-[16px] font-bold text-mint-ink mb-1">
              <Sparkles size={18} /> ডেমো অ্যাকাউন্ট
            </div>
            <div className="text-[15px] text-ink-soft mb-3">
              মোবাইল <strong>01700000000</strong> · পাসওয়ার্ড{" "}
              <strong>demo1234</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setIdentifier("01700000000");
                setPassword("demo1234");
                submit("01700000000", "demo1234");
              }}
              disabled={loading}
              className="btn btn-secondary btn-block btn-sm"
            >
              <Fish size={18} /> ডেমো দিয়ে দেখুন
            </button>
          </div>
        </div>

        <p className="text-center text-[15px] text-muted mt-5">
          ইন্টারনেট ছাড়াও আপনার সংরক্ষিত তথ্য দেখতে পারবেন
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen grid place-items-center">
          <Loader2 className="spin text-leaf" size={36} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

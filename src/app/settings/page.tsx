"use client";

import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import Link from "next/link";
import {
  Settings as SettingsIcon,
  User,
  Globe,
  Volume2,
  Database,
  LogOut,
  Trash2,
  Info,
  Loader2,
  CheckCircle2,
  Download,
  Bell,
  AlertTriangle,
  ShieldCheck,
  Building2,
  ExternalLink,
} from "lucide-react";
import { logout as doLogout } from "@/lib/client-auth";
import { DISTRICTS } from "@/lib/constants";
import { useLang } from "@/components/LanguageProvider";

export default function SettingsPage() {
  const { lang, setLang, t } = useLang();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [voice, setVoice] = useState(true);
  const [notif, setNotif] = useState(true);
  const [profileForm, setProfileForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [exporting, setExporting] = useState(false);

  // Logout dialog
  const [confirmOut, setConfirmOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Delete dialog
  const [delOpen, setDelOpen] = useState(false);
  const [delPass, setDelPass] = useState("");
  const [delErr, setDelErr] = useState("");
  const [deleting, setDeleting] = useState(false);
  const toastTimer = useRef<any>(null);

  function flash(msg: string) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.status === 401 ? null : r.json()))
      .then((d) => {
        if (!d) {
          window.location.replace("/login");
          return;
        }
        setProfile(d.profile);
        setProfileForm(d.profile || {});
        setLoading(false);
      })
      .catch(() => setLoading(false));

    try {
      const v = localStorage.getItem("ccbd_voice");
      const n = localStorage.getItem("ccbd_notif");
      if (v !== null) setVoice(v === "1");
      if (n !== null) setNotif(n === "1");
    } catch {
      /* storage optional */
    }
  }, []);

  function setVoicePref(v: boolean) {
    setVoice(v);
    try {
      localStorage.setItem("ccbd_voice", v ? "1" : "0");
    } catch {}
    flash(v ? "ভয়েস গাইড চালু হয়েছে" : "ভয়েস গাইড বন্ধ হয়েছে");
  }

  function setNotifPref(v: boolean) {
    setNotif(v);
    try {
      localStorage.setItem("ccbd_notif", v ? "1" : "0");
    } catch {}
    flash(v ? "নোটিফিকেশন চালু হয়েছে" : "নোটিফিকেশন বন্ধ হয়েছে");
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profileForm.name?.trim() || !profileForm.mobile?.trim()) {
      flash("নাম ও মোবাইল নম্বর দিন");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/farmer-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...profileForm, language: lang }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "সংরক্ষণ করা যায়নি");
      setProfile(d.profile);
      flash("সংরক্ষণ হয়েছে ✓");
    } catch (err: any) {
      flash(err.message || "সমস্যা হয়েছে");
    } finally {
      setSaving(false);
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      const res = await fetch("/api/account", { credentials: "same-origin" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `carpcare-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flash("ডেটা ডাউনলোড হয়েছে ✓");
    } catch {
      flash("ডেটা এক্সপোর্ট করা যায়নি");
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    if (!delPass) {
      setDelErr("পাসওয়ার্ড দিন");
      return;
    }
    setDeleting(true);
    setDelErr("");
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password: delPass }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDelErr(d.error || "মুছে ফেলা যায়নি");
        setDeleting(false);
        return;
      }
      window.location.replace("/login");
    } catch {
      setDelErr("সংযোগ সমস্যা। আবার চেষ্টা করুন।");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="grid place-items-center py-20">
          <Loader2 className="spin text-leaf" size={40} />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell profileName={profile?.name}>
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <SettingsIcon size={30} /> {t("settings")}
        </h1>
        <p className="text-muted mt-1 text-[17px]">{t("settingsSub")}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Profile */}
        <div className="card p-5">
          <h3 className="mb-4 flex items-center gap-2">
            <User size={21} className="text-leaf-deep" /> {t("profile")}
          </h3>

          {profile?.farmerId && (
            <div className="mb-4 p-4 rounded-[var(--r-md)] bg-mint">
              <div className="text-[15px] text-muted">{t("farmerId")}</div>
              <div className="text-[21px] font-bold text-mint-ink">
                {profile.farmerId}
              </div>
            </div>
          )}

          <form onSubmit={saveProfile} className="space-y-3">
            <div>
              <label className="label" htmlFor="s-name">নাম</label>
              <input
                id="s-name"
                className="input"
                value={profileForm.name || ""}
                onChange={(e) =>
                  setProfileForm((p: any) => ({ ...p, name: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="s-mobile">মোবাইল</label>
              <input
                id="s-mobile"
                className="input"
                inputMode="numeric"
                value={profileForm.mobile || ""}
                onChange={(e) =>
                  setProfileForm((p: any) => ({ ...p, mobile: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="s-email">ইমেইল</label>
              <input
                id="s-email"
                type="email"
                className="input"
                value={profileForm.email || ""}
                onChange={(e) =>
                  setProfileForm((p: any) => ({ ...p, email: e.target.value }))
                }
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="s-district">জেলা</label>
                <select
                  id="s-district"
                  className="input"
                  value={profileForm.district || ""}
                  onChange={(e) =>
                    setProfileForm((p: any) => ({
                      ...p,
                      district: e.target.value,
                      upazila: "",
                    }))
                  }
                >
                  <option value="">নির্বাচন করুন</option>
                  {Object.keys(DISTRICTS).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="s-upazila">উপজেলা</label>
                <select
                  id="s-upazila"
                  className="input"
                  value={profileForm.upazila || ""}
                  disabled={!profileForm.district}
                  onChange={(e) =>
                    setProfileForm((p: any) => ({ ...p, upazila: e.target.value }))
                  }
                >
                  <option value="">নির্বাচন করুন</option>
                  {(DISTRICTS[profileForm.district as keyof typeof DISTRICTS] || []).map(
                    (u: string) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary btn-block">
              {saving ? (
                <>
                  <Loader2 className="spin" size={20} /> সংরক্ষণ হচ্ছে...
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} /> সংরক্ষণ করুন
                </>
              )}
            </button>
          </form>
        </div>

        <div className="space-y-5">
          {/* App settings */}
          <div className="card p-5">
            <h3 className="mb-4 flex items-center gap-2">
              <Globe size={21} className="text-sky-ink" /> {t("appSettings")}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="label">{t("language")}</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["bn", "en"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        setLang(l);
                        flash(l === "bn" ? "ভাষা পরিবর্তন হয়েছে" : "Language changed");
                      }}
                      aria-pressed={lang === l}
                      className={`p-3 rounded-[var(--r-md)] font-semibold border-2 transition ${
                        lang === l
                          ? "border-[var(--leaf)] bg-mint text-mint-ink"
                          : "border-[var(--border)] bg-white text-ink-soft"
                      }`}
                    >
                      {l === "bn" ? "বাংলা" : "English"}
                    </button>
                  ))}
                </div>
                <p className="help">{t("languageHint")}</p>
              </div>

              <Toggle
                label={t("voiceGuidance")}
                icon={<Volume2 size={20} />}
                value={voice}
                onChange={setVoicePref}
              />
              <Toggle
                label={t("notifications")}
                icon={<Bell size={20} />}
                value={notif}
                onChange={setNotifPref}
              />
            </div>
          </div>

          {/* Data */}
          <div className="card p-5">
            <h3 className="mb-4 flex items-center gap-2">
              <Database size={21} className="text-teal-ink" /> {t("myData")}
            </h3>
            <p className="text-[16px] text-ink-soft mb-3">{t("exportHint")}</p>
            <button
              onClick={exportData}
              disabled={exporting}
              className="btn btn-secondary btn-block"
            >
              {exporting ? (
                <>
                  <Loader2 className="spin" size={20} /> তৈরি হচ্ছে...
                </>
              ) : (
                <>
                  <Download size={20} /> {t("exportData")}
                </>
              )}
            </button>
          </div>

          {/* Government Information & Services */}
          <div className="card p-5">
            <h3 className="mb-2 flex items-center gap-2">
              <Building2 size={21} className="text-sky-ink" /> {t("govResources")}
            </h3>
            <p className="text-[16px] text-ink-soft mb-3">
              মৎস্য অধিদপ্তর (DoF), BSMIS, মন্ত্রণালয় ও গবেষণা প্রতিষ্ঠানের অফিসিয়াল পোর্টাল
            </p>
            <Link href="/gov-resources" className="btn btn-secondary btn-block">
              <ExternalLink size={18} /> {t("govResources")} খুলুন
            </Link>
          </div>

          {/* About */}
          <div className="card p-5">
            <h3 className="mb-3 flex items-center gap-2">
              <Info size={21} className="text-lilac-ink" /> {t("support")}
            </h3>
            <div className="space-y-1 text-[17px] text-ink-soft">
              <div>{t("version")}</div>
              <div>CarpCare BD — বাংলাদেশের মাছ চাষিদের স্মার্ট সহকারী</div>
            </div>
          </div>

          {/* Account actions */}
          <div className="card p-5 space-y-3">
            <h3 className="mb-1 flex items-center gap-2">
              <ShieldCheck size={21} className="text-leaf-deep" /> {t("account")}
            </h3>
            <button onClick={() => setConfirmOut(true)} className="btn btn-secondary w-full">
              <LogOut size={20} /> {t("logout")}
            </button>
            <button
              onClick={() => {
                setDelPass("");
                setDelErr("");
                setDelOpen(true);
              }}
              className="btn btn-soft-danger w-full"
            >
              <Trash2 size={20} /> {t("deleteAccount")}
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast bg-leaf text-white" role="status">
          {toast}
        </div>
      )}

      {/* Logout confirm */}
      {confirmOut && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 grid place-items-center p-4"
          onClick={() => !loggingOut && setConfirmOut(false)}
        >
          <div
            className="card p-6 w-full max-w-sm fade-up"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
          >
            <div className="w-14 h-14 rounded-[18px] bg-danger-soft text-danger grid place-items-center mb-4">
              <LogOut size={26} />
            </div>
            <h2 className="mb-2">{t("logoutQuestion")}</h2>
            <p className="text-[17px] text-ink-soft mb-5">{t("logoutBody")}</p>
            <div className="flex gap-3">
              <button
                className="btn btn-secondary flex-1"
                onClick={() => setConfirmOut(false)}
                disabled={loggingOut}
              >
                থাক
              </button>
              <button
                className="btn btn-danger flex-1"
                onClick={async () => {
                  setLoggingOut(true);
                  await doLogout();
                }}
                disabled={loggingOut}
              >
                {loggingOut ? <Loader2 className="spin" size={19} /> : "হ্যাঁ, লগআউট"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete account */}
      {delOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 grid place-items-center p-4"
          onClick={() => !deleting && setDelOpen(false)}
        >
          <div
            className="card p-6 w-full max-w-sm fade-up"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
          >
            <div className="w-14 h-14 rounded-[18px] bg-danger-soft text-danger grid place-items-center mb-4">
              <AlertTriangle size={26} />
            </div>
            <h2 className="mb-2">{t("deleteAccountQuestion")}</h2>
            <p className="text-[17px] text-ink-soft mb-4">{t("deleteAccountBody")}</p>
            <label className="label" htmlFor="delpass">
              {t("confirmPassword")}
            </label>
            <input
              id="delpass"
              type="password"
              className={`input ${delErr ? "input-error" : ""}`}
              value={delPass}
              onChange={(e) => setDelPass(e.target.value)}
              disabled={deleting}
              autoFocus
            />
            {delErr && (
              <div className="alert alert-danger mt-3" role="alert">
                <AlertTriangle size={19} className="shrink-0 mt-0.5" />
                <span>{delErr}</span>
              </div>
            )}
            <div className="flex gap-3 mt-5">
              <button
                className="btn btn-secondary flex-1"
                onClick={() => setDelOpen(false)}
                disabled={deleting}
              >
                বাতিল
              </button>
              <button
                className="btn btn-danger flex-1"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? <Loader2 className="spin" size={19} /> : "মুছে ফেলুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Toggle({
  label,
  icon,
  value,
  onChange,
}: {
  label: string;
  icon?: React.ReactNode;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="w-full flex items-center justify-between gap-3 p-3 rounded-[var(--r-md)] hover:bg-[var(--leaf-softer)] transition"
    >
      <span className="flex items-center gap-2.5 text-[17px] font-semibold text-ink-soft">
        {icon} {label}
      </span>
      <span
        className={`w-[52px] h-[30px] rounded-full p-[3px] transition-colors shrink-0 ${
          value ? "bg-[var(--leaf)]" : "bg-[#d4ded7]"
        }`}
      >
        <span
          className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-[22px]" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

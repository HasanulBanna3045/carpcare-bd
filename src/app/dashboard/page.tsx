"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import VoiceGuide from "@/components/VoiceGuide";
import NotificationBell from "@/components/NotificationBell";
import { BarList, Gauge, LineChart } from "@/components/charts";
import { VOICE_TEXTS } from "@/lib/i18n";
import { useLang } from "@/components/LanguageProvider";
import { apiGet } from "@/lib/offline-api";
import { prefetchInBackground } from "@/lib/prefetch";
import { getCache, putCache } from "@/lib/offline-db";
import { SAFE_RANGES, buildTasks, type FarmTask } from "@/lib/farm-health";
import { getBanglaDate } from "@/lib/bangla-calendar";
import {
  Waves,
  Bug,
  Droplets,
  ScanLine,
  GraduationCap,
  Wallet,
  ShieldCheck,
  CloudSun,
  Phone,
  AlertTriangle,
  Fish,
  ArrowRight,
  Plus,
  CheckCircle2,
  Clock,
  WifiOff,
  Activity,
  ExternalLink,
  RefreshCw,
  Calendar,
  StickyNote,
  ChevronDown,
  ClipboardList,
} from "lucide-react";

const TILES = [
  { href: "/my-farm", key: "myFarm", desc: "tileFarmDesc", icon: Waves, bg: "bg-mint", text: "text-mint-ink" },
  { href: "/disease", key: "diseaseManagement", desc: "tileDiseaseDesc", icon: Bug, bg: "bg-rose", text: "text-rose-ink" },
  { href: "/water-quality", key: "waterQuality", desc: "tileWaterDesc", icon: Droplets, bg: "bg-teal", text: "text-teal-ink" },
  { href: "/scanner", key: "aiFish", desc: "tileScannerDesc", icon: ScanLine, bg: "bg-sky", text: "text-sky-ink" },
  { href: "/learning", key: "learning", desc: "tileLearningDesc", icon: GraduationCap, bg: "bg-mint", text: "text-mint-ink" },
  { href: "/economic", key: "economicLoss", desc: "tileEconomicDesc", icon: Wallet, bg: "bg-sun", text: "text-sun-ink" },
  { href: "/biosecurity", key: "biosecurity", desc: "tileBiosecurityDesc", icon: ShieldCheck, bg: "bg-mint", text: "text-mint-ink" },
  { href: "/weather", key: "weather", desc: "tileWeatherDesc", icon: CloudSun, bg: "bg-sky", text: "text-sky-ink" },
  { href: "/notepad", key: "notepad", desc: "tileNotepadDesc", icon: StickyNote, bg: "bg-sun", text: "text-sun-ink" },
  { href: "/helpline", key: "helpLine", desc: "tileHelplineDesc", icon: Phone, bg: "bg-lilac", text: "text-lilac-ink" },
] as const;

const PARAMS = [
  { key: "ph", label: "pH", color: "#2e8b57", unit: "" },
  { key: "dissolvedOxygen", label: "অক্সিজেন", color: "#2f6fa3", unit: "mg/L" },
  { key: "temperatureC", label: "তাপমাত্রা", color: "#c25e28", unit: "°C" },
  { key: "ammoniaMgL", label: "অ্যামোনিয়া", color: "#6b4fae", unit: "mg/L" },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const { t, lang, pick } = useLang();
  const [me, setMe] = useState<any>(null);
  const [ov, setOv] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [param, setParam] = useState<(typeof PARAMS)[number]["key"]>("ph");
  const [refreshing, setRefreshing] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);

  const load = useCallback(async () => {
    // Identify the farmer first — the cache is namespaced per user so one
    // account can never see another's cached numbers.
    let uid = localStorage.getItem("ccbd_last_user") || "";

    if (navigator.onLine) {
      try {
        const r = await fetch("/api/auth/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (r.status === 401) {
          window.location.replace("/login");
          return;
        }
        const d = await r.json();
        uid = d?.user?.id || uid;
        if (uid) localStorage.setItem("ccbd_last_user", uid);
        setMe(d);
        if (uid) await putCache(uid, "me", d);
        if (!d?.profile?.profileComplete) {
          router.replace("/profile-setup");
          return;
        }
        setOffline(false);
      } catch {
        // Connection died mid-request — keep going with what we stored.
        const cachedMe = uid ? await getCache(uid, "me") : null;
        if (cachedMe) setMe(cachedMe.data);
        setOffline(true);
      }
    } else {
      // Offline: never bounce the farmer to /login, just use the saved profile.
      const cachedMe = uid ? await getCache(uid, "me") : null;
      if (cachedMe) setMe(cachedMe.data);
      setOffline(true);
    }

    const [o, w] = await Promise.all([
      apiGet<any>(`/api/overview?lang=${lang}`),
      apiGet<any>("/api/weather"),
    ]);

    if (o.unauthorized) {
      window.location.replace("/login");
      return;
    }
    if (o.data) setOv(o.data);
    if (w.data) setWeather(w.data);
    if (o.stale || w.stale) {
      setOffline(true);
      setCachedAt(o.cachedAt || w.cachedAt);
    }
    setLoading(false);

    // Top up the offline cache in the background so every screen has data
    // ready if the connection drops later.
    prefetchInBackground();
  }, [router, lang]);

  useEffect(() => {
    load();
    const onOnline = () => load();
    window.addEventListener("online", onOnline);
    window.addEventListener("ccbd:synced", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("ccbd:synced", onOnline);
    };
  }, [load]);

  async function manualRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const name = me?.profile?.name || pick("কৃষক", "Farmer");
  const hour = new Date().getHours();
  const greet = t(
    hour < 12 ? "goodMorning" : hour < 17 ? "goodNoon" : hour < 20 ? "goodAfternoon" : "goodEvening"
  );
  const dateLocale = lang === "en" ? "en-GB" : "bn-BD";

  const bnDate = ov?.banglaDate ?? getBanglaDate(new Date());

  // Recompute tasks on the client so the weather-driven reminder stays correct
  // even when the overview came from cache.
  const tasks: FarmTask[] = useMemo(() => {
    if (!ov) return [];
    return buildTasks({
      lastWaterAt: ov.lastActivity?.water ?? null,
      lastDiseaseCheckAt: ov.lastActivity?.disease ?? null,
      lastBiosecurityAt: ov.lastActivity?.biosecurity ?? null,
      activeDiseaseCount: ov.counts?.diseaseRecords30d ?? 0,
      outOfRange: (ov.outOfRange || []).map((o: any) => ({
        label: o.label,
        value: o.value,
        unit: o.unit,
      })),
      pondCount: ov.counts?.ponds ?? 0,
      rainProb: weather?.today?.rainProb ?? null,
    }, lang);
  }, [ov, weather, lang]);

  const chartPoints = useMemo(() => {
    const rows = (ov?.trend || []) as any[];
    return rows
      .map((r) => {
        const measured = (r as any)[param] ?? null;
        const fallback =
          param === "dissolvedOxygen"
            ? (r.estimatedDissolvedOxygen ?? null)
            : null;
        return {
          label: r.label,
          value:
            measured !== null ? measured : param === "dissolvedOxygen" ? fallback : null,
          estimated: measured === null && fallback !== null,
        };
      })
      .slice(-14);
  }, [ov, param]);

  const oxygenIsEstimated =
    param === "dissolvedOxygen" &&
    chartPoints.some((p) => p.estimated) &&
    !chartPoints.some((p) => !p.estimated && p.value !== null);

  if (loading) {
    return (
      <AppShell profileName={name}>
        <div className="space-y-4">
          <div className="shimmer h-24 rounded-[var(--r-lg)]" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="shimmer h-28 rounded-[var(--r-lg)]" />
            ))}
          </div>
          <div className="shimmer h-64 rounded-[var(--r-lg)]" />
        </div>
      </AppShell>
    );
  }

  const health = ov?.health;
  const safe = SAFE_RANGES[param];

  return (
    <AppShell profileName={name}>
      {/* Header */}
      <div className="mb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[14.5px] sm:text-[15.5px] text-muted mb-1">
            <span className="font-medium text-ink-soft" suppressHydrationWarning>
              {new Date().toLocaleDateString(dateLocale, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <span className="opacity-40">•</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-mint text-mint-ink font-semibold text-[14px] border border-emerald-200/90">
              <Calendar size={13} className="shrink-0 text-leaf" />
              <span>{lang === "en" ? bnDate.formattedEn : bnDate.formattedBn}</span>
            </span>
          </div>

          <h1 className="mt-1 text-leaf-deep">
            {greet}, {name} 👋
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={manualRefresh}
            disabled={refreshing}
            className="p-3 rounded-[var(--r-md)] bg-white border border-[var(--border)] hover:bg-[var(--leaf-softer)]"
            aria-label={t("refresh")}
          >
            <RefreshCw size={22} className={refreshing ? "spin text-leaf" : "text-ink-soft"} />
          </button>
          <NotificationBell tasks={tasks} />
          <VoiceGuide text={VOICE_TEXTS.dashboard[lang]} />
        </div>
      </div>

      {offline && (
        <div className="alert alert-warn mb-4">
          <WifiOff size={20} className="shrink-0 mt-0.5" />
          <span>
            ইন্টারনেট নেই — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে
            {cachedAt
              ? ` (${new Date(cachedAt).toLocaleString("bn-BD", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })})`
              : ""}
            । সংযোগ ফিরলে নিজে থেকেই আপডেট হবে।
          </span>
        </div>
      )}

      {/* ---------- Overall farm status ---------- */}
      <section className="card p-5 mb-5">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="shrink-0 mx-auto sm:mx-0">
            <Gauge
              value={health?.score ?? 0}
              tone={health?.tone ?? "watch"}
              label={t("score")}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-ink">{t("farmStatus")}</h2>
              <span
                className={`chip ${
                  health?.tone === "good"
                    ? ""
                    : health?.tone === "watch"
                    ? "chip-sun"
                    : "chip-rose"
                }`}
              >
                {health?.label}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5">
              {(health?.reasons || []).map((r: string) => (
                <li key={r} className="flex gap-2 text-[17px] text-ink-soft">
                  <span
                    className={
                      health?.tone === "good" ? "text-success" : "text-warn"
                    }
                  >
                    •
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <MiniStat label={t("pondsLabel")} value={ov?.counts?.ponds ?? 0} tone="mint" />
              <MiniStat
                label={t("disease30d")}
                value={ov?.counts?.diseaseRecords30d ?? 0}
                tone={ov?.counts?.diseaseRecords30d ? "rose" : "mint"}
              />
              <MiniStat
                label={t("waterRecords")}
                value={ov?.counts?.waterRecords30d ?? 0}
                tone="teal"
              />
              <MiniStat
                label={t("biosecurity")}
                value={
                  ov?.biosecurity?.percent === null ||
                  ov?.biosecurity?.percent === undefined
                    ? "—"
                    : `${ov.biosecurity.percent}%`
                }
                tone={
                  (ov?.biosecurity?.percent ?? 0) >= 85
                    ? "mint"
                    : (ov?.biosecurity?.percent ?? 0) >= 60
                    ? "sun"
                    : "rose"
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Today's checklist — collapsible dropdown ---------- */}
      <section className="card p-4 sm:p-5 mb-5">
        <button
          type="button"
          onClick={() => setTasksOpen((v) => !v)}
          aria-expanded={tasksOpen}
          aria-controls="todays-tasks-panel"
          className="w-full flex items-center justify-between gap-3 text-left rounded-xl px-1 py-1 hover:bg-leaf-softer/60 transition"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-sun text-sun-ink grid place-items-center shrink-0">
              <ClipboardList size={19} />
            </span>
            <span className="min-w-0">
              <span className="block text-[19px] sm:text-[21px] font-bold text-ink leading-tight">
                {t("todaysTasks")}
              </span>
              <span className="block text-[14px] text-muted mt-0.5">
                {tasks.length > 0
                  ? `${tasks.length}${t("tasksCount")} ${pick("কাজ বাকি আছে — বিস্তারিত দেখতে চাপ দিন", "pending — tap to expand")}`
                  : pick("সব কাজ শেষ", "All done")}
              </span>
            </span>
          </span>

          <span className="flex items-center gap-2 shrink-0">
            {tasks.length > 0 && (
              <span className="chip chip-sun text-[13px] py-0 px-2 font-bold">
                {tasks.length}
              </span>
            )}
            <ChevronDown
              size={22}
              className={`text-leaf-deep transition-transform duration-200 ${
                tasksOpen ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        {/* Dropdown body */}
        <div
          id="todays-tasks-panel"
          className={`grid transition-all duration-200 ease-out ${
            tasksOpen
              ? "grid-rows-[1fr] opacity-100 mt-4"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden min-h-0">
            {tasks.length === 0 ? (
              <div className="flex items-center gap-3 py-3">
                <CheckCircle2 size={30} className="text-success shrink-0" />
                <div>
                  <div className="text-[18px] font-semibold text-ink">
                    {t("allTasksDone")}
                  </div>
                  <div className="text-[16px] text-muted">{t("remindIn24h")}</div>
                </div>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {tasks.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className={`flex items-start gap-3 p-4 rounded-[var(--r-md)] border transition hover:shadow-sm ${
                        item.priority === "urgent"
                          ? "bg-rose border-[#f3cfcf]"
                          : "bg-sun border-[#f0e2bf]"
                      }`}
                    >
                      <span
                        className={`shrink-0 mt-0.5 ${
                          item.priority === "urgent" ? "text-rose-ink" : "text-sun-ink"
                        }`}
                      >
                        {item.priority === "urgent" ? (
                          <AlertTriangle size={22} />
                        ) : (
                          <Clock size={22} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[18px] font-bold text-ink">
                          {item.title}
                        </span>
                        <span className="block text-[16px] text-ink-soft leading-snug mt-0.5">
                          {item.detail}
                        </span>
                      </span>
                      <ArrowRight size={20} className="shrink-0 mt-1 text-ink-soft" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Charts: water trend + disease ---------- */}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <section className="card p-5">
          <h2 className="text-ink mb-3">{t("waterTrend")}</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {PARAMS.map((p) => (
              <button
                key={p.key}
                onClick={() => setParam(p.key)}
                aria-pressed={param === p.key}
                className={`btn btn-sm ${
                  param === p.key ? "btn-primary" : "btn-secondary"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <LineChart
            points={chartPoints.map((p) => ({ label: p.label, value: p.value }))}
            color={PARAMS.find((p) => p.key === param)!.color}
            safeMin={safe?.min}
            safeMax={safe?.max}
            unit={safe?.unit || ""}
          />
          {oxygenIsEstimated && (
            <div className="mt-2 rounded-xl bg-sky border border-sky-200 text-sky-ink px-3 py-2 text-[14.5px] leading-snug">
              ℹ️ {pick(
                "মিটারে মাপা অক্সিজেন নেই — পানির রঙ, গন্ধ ও মাছের আচরণ থেকে আনুমানিক মান দেখানো হচ্ছে। নিখুঁত হিসাবের জন্য DO মিটারে মেপে রেকর্ড করুন।",
                "No meter reading — showing an estimate from colour, smell and fish behaviour. Record a DO reading for exact values."
              )}
            </div>
          )}
<p className="help mt-2">{t("tapPointHint")}</p>
          {(ov?.outOfRange || []).length > 0 && (
            <div className="alert alert-danger mt-3">
              <AlertTriangle size={20} className="shrink-0 mt-0.5" />
              <span>
                {ov.outOfRange
                  .map((o: any) => `${o.pond}: ${o.label} ${o.value}${o.unit}`)
                  .join(" · ")}
              </span>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-ink mb-3">{t("diseaseStats")}</h2>
          <BarList
            items={ov?.diseaseBreakdown || []}
            emptyText={t("noDiseaseGood")}
          />
          {(ov?.counts?.mortality30d ?? 0) > 0 && (
            <div className="mt-4 flex items-center gap-2 text-[17px] text-ink-soft">
              <Activity size={19} className="text-rose-ink" />
              {t("totalDeadFish")}: <strong className="text-ink">{ov.counts.mortality30d}</strong>
            </div>
          )}
          <Link href="/disease" className="btn btn-secondary btn-sm mt-4">
            {t("openDisease")} <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      {/* ---------- Emergency ---------- */}
      <Link href="/emergency" className="block emergency-banner mb-6 hover:opacity-95 transition">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-[14px] bg-white/25 flex items-center justify-center shrink-0">
            <AlertTriangle size={27} />
          </div>
          <div className="min-w-0">
            <div className="text-[20px] font-bold">{t("emergencyTitle")}</div>
<div className="text-[16px] opacity-95">{t("emergencySub")}</div>
          </div>
          <ArrowRight className="ml-auto shrink-0 hidden sm:block" size={24} />
        </div>
      </Link>

      {/* ---------- Pond status ---------- */}
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-ink">{t("pondStatus")}</h2>
        <Link href="/my-farm" className="btn btn-ghost btn-sm">
          <Plus size={17} /> {t("add")}
        </Link>
      </div>

      {ov?.pondStatus?.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {ov.pondStatus.map((p: any) => (
            <Link
              key={p.id}
              href={`/my-farm/pond/${p.id}`}
              className="card card-hover p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[18px] font-bold text-leaf-deep truncate">
                    {p.name}
                  </div>
                  <div className="text-[15px] text-muted">{p.pondCode}</div>
                </div>
                <span
                  className={`chip shrink-0 ${
                    p.tone === "good" ? "" : p.tone === "watch" ? "chip-sun" : "chip-rose"
                  }`}
                >
                  {p.tone === "good" ? "ভালো" : p.tone === "watch" ? "তথ্য নেই" : "নজর দিন"}
                </span>
              </div>
              <div className="mt-3 space-y-1 text-[16px] text-ink-soft">
                <div className="flex items-center gap-2">
                  <Fish size={16} />
                  {p.areaBigha ? `${p.areaBigha} বিঘা` : "আয়তন দেওয়া হয়নি"}
                </div>
                <div className="flex items-center gap-2">
                  <Droplets size={16} />
                  {p.lastWaterAt
                    ? `শেষ পানির রেকর্ড ${new Date(p.lastWaterAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short" })}`
                    : "পানির রেকর্ড নেই"}
                </div>
                {p.activeDisease > 0 && (
                  <div className="flex items-center gap-2 text-rose-ink font-semibold">
                    <Bug size={16} /> {p.activeDisease}টি রোগের রেকর্ড
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card p-9 text-center mb-8">
          <div className="w-16 h-16 rounded-[20px] bg-mint text-mint-ink grid place-items-center mx-auto mb-4">
            <Fish size={32} />
          </div>
          <h3 className="mb-2">{t("noPondYet")}</h3>
<p className="text-[17px] text-ink-soft mb-5 max-w-sm mx-auto">{t("noPondHelp")}</p>
          <Link href="/my-farm" className="btn btn-primary">
            <Plus size={19} /> {t("addPond")}
          </Link>
        </div>
      )}

      {/* ---------- Services ---------- */}
      <h2 className="mb-4 text-ink">{t("servicesTitle")}</h2>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {TILES.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link key={tile.href} href={tile.href} className={`tile ${tile.bg}`}>
              <div>
                <div className={`tile-icon ${tile.text}`}>
                  <Icon size={25} />
                </div>
                <div className={`text-[19px] font-bold ${tile.text} leading-snug`}>
                  {t(tile.key)}
                </div>
                <div className="text-[15px] text-ink-soft mt-1 leading-snug">
                  {t(tile.desc)}
                </div>
              </div>
              <div className={`text-[15px] font-semibold ${tile.text} mt-3 flex items-center gap-1.5`}>
                {t("open")} <ArrowRight size={16} />
              </div>
            </Link>
          );
        })}
      </div>

    </AppShell>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "mint" | "teal" | "sun" | "rose";
}) {
  const map = {
    mint: "bg-mint text-mint-ink",
    teal: "bg-teal text-teal-ink",
    sun: "bg-sun text-sun-ink",
    rose: "bg-rose text-rose-ink",
  } as const;
  return (
    <div className={`rounded-[var(--r-md)] p-3 ${map[tone]}`}>
      <div className="text-[24px] font-bold leading-tight">{value}</div>
      <div className="text-[14px] text-ink-soft mt-0.5">{label}</div>
    </div>
  );
}

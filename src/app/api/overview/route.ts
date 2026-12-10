import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  farms,
  ponds,
  waterQualityRecords,
  diseaseRecords,
  economicRecords,
  biosecurityChecklists,
  treatmentRecords,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, desc, gte, and } from "drizzle-orm";
import {
  buildTasks,
  computeHealth,
  isOutOfRange,
  rangeLabel,
  SAFE_RANGES,
  toNum,
  type Lang,
} from "@/lib/farm-health";
import { getBanglaDate, getMoonPhase } from "@/lib/bangla-calendar";

export const dynamic = "force-dynamic";

const BIO_FIELDS = [
  "newFishQuarantined",
  "sickFishIsolated",
  "equipmentDisinfected",
  "externalWaterRisk",
  "deadFishDisposed",
  "visitorControl",
  "fingerlingSourceVerified",
] as const;

/** Percentage of biosecurity items marked "done" (ignores "n/a"). */
function bioDonePct(row: any): number | null {
  if (!row) return null;
  let done = 0;
  let counted = 0;
  for (const f of BIO_FIELDS) {
    const v = row[f];
    if (v === "na" || v === "not_applicable") continue;
    counted++;
    if (v === "done") done++;
  }
  return counted ? Math.round((done / counted) * 100) : null;
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Generated summaries follow the farmer's chosen language. The client
    // passes it explicitly so a switch applies without re-reading the profile.
    const qLang = new URL(req.url).searchParams.get("lang");
    const lang: Lang = qLang === "en" || qLang === "bn" ? qLang : (user.language === "en" ? "en" : "bn");

    const since30 = new Date(Date.now() - 30 * 864e5);
    const since14 = new Date(Date.now() - 14 * 864e5);

    const [farmList, pondList, water30, disease30, economicRows, bioRows, treatRows] =
      await Promise.all([
        db.select().from(farms).where(eq(farms.userId, user.id)),
        db.select().from(ponds).where(eq(ponds.userId, user.id)),
        db
          .select()
          .from(waterQualityRecords)
          .where(
            and(
              eq(waterQualityRecords.userId, user.id),
              gte(waterQualityRecords.recordedAt, since30)
            )
          )
          .orderBy(desc(waterQualityRecords.recordedAt)),
        db
          .select()
          .from(diseaseRecords)
          .where(eq(diseaseRecords.userId, user.id))
          .orderBy(desc(diseaseRecords.recordedAt))
          .limit(60),
        db
          .select()
          .from(economicRecords)
          .where(eq(economicRecords.userId, user.id))
          .orderBy(desc(economicRecords.recordedAt))
          .limit(30),
        db
          .select()
          .from(biosecurityChecklists)
          .where(eq(biosecurityChecklists.userId, user.id))
          .orderBy(desc(biosecurityChecklists.checklistDate))
          .limit(10),
        db
          .select()
          .from(treatmentRecords)
          .where(eq(treatmentRecords.userId, user.id))
          .orderBy(desc(treatmentRecords.createdAt))
          .limit(20),
      ]);

    const pondName = new Map(pondList.map((p) => [p.id, p.name]));

    /* ---------- water trend (oldest → newest, for the chart) ----------
     * Farmers who do not own a DO meter still record colour, smell, feeding
     * and behaviour. Those observations give a *qualitative* oxygen signal,
     * which we turn into an estimated DO value so the oxygen chart is never
     * blank. Measured values always take priority over estimates. */
    const trend = [...water30]
      .reverse()
      .map((w) => {
        const measured = toNum(w.dissolvedOxygen);
        const q = {
          color: w.waterColor ?? "",
          smell: w.waterSmell ?? "",
          feeding: w.fishFeeding ?? "",
          behavior: w.fishBehavior ?? "",
          condition: w.overallCondition ?? "",
        };

        let estimated: number | null = null;
        const hasObservation = Object.values(q).some((v) => v.trim() !== "");
        if (hasObservation) {
          // Start from a healthy baseline, then apply the strongest warning.
          let e = 6.5;
          if (/খারাপ/.test(q.condition)) e = 3.6;
          if (/অত্যন্ত খারাপ/.test(q.condition)) e = 2.8;
          if (/ভাসছে|হাঁফ|উপরে/.test(q.behavior)) e = Math.min(e, 3.2);
          if (/অস্থির|দুর্বল/.test(q.behavior)) e = Math.min(e, 4.2);
          if (/একদম খাচ্ছে না/.test(q.feeding)) e = Math.min(e, 3.8);
          if (/কম খাচ্ছে/.test(q.feeding)) e = Math.min(e, 5.0);
          if (/পচা গন্ধ|বাজে গন্ধ|দুর্গন্ধ/.test(q.smell)) e = Math.min(e, 4.4);
          if (/কালো/.test(q.color)) e = Math.min(e, 3.5);
          estimated = e;
        }

        return {
          at: w.recordedAt,
          label: w.recordedAt
            ? new Date(w.recordedAt).toLocaleDateString("bn-BD", {
                day: "numeric",
                month: "short",
              })
            : "",
          pondId: w.pondId,
          ph: toNum(w.ph),
          dissolvedOxygen: measured,
          // Qualitative-only fallback (null when there was no observation)
          estimatedDissolvedOxygen: measured !== null ? null : estimated,
          temperatureC: toNum(w.temperatureC),
          ammoniaMgL: toNum(w.ammoniaMgL),
        };
      });

    /* ---------- latest reading per pond + unsafe values ---------- */
    const latestByPond = new Map<string, (typeof water30)[number]>();
    for (const w of water30) if (!latestByPond.has(w.pondId)) latestByPond.set(w.pondId, w);

    const outOfRange: { label: string; value: number; unit: string; pond: string }[] = [];
    for (const [pid, w] of latestByPond) {
      for (const key of Object.keys(SAFE_RANGES)) {
        const v = toNum((w as any)[key]);
        if (isOutOfRange(key, v) && v !== null) {
          outOfRange.push({
            label: rangeLabel(key, lang),
            value: v,
            unit: SAFE_RANGES[key].unit,
            pond: pondName.get(pid) || "পুকুর",
          });
        }
      }
    }

    /* ---------- disease summary ---------- */
    const recentDisease = disease30.filter(
      (d) => d.recordedAt && new Date(d.recordedAt) >= since30
    );
    const activeDisease = disease30.filter(
      (d) => d.recordedAt && new Date(d.recordedAt) >= since14
    );

    const diseaseCounts = new Map<string, number>();
    for (const d of recentDisease) {
      const k = (d.possibleDisease || "অন্যান্য").trim() || "অন্যান্য";
      diseaseCounts.set(k, (diseaseCounts.get(k) || 0) + 1);
    }
    const diseaseBreakdown = [...diseaseCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const totalMortality = recentDisease.reduce(
      (s, d) => s + (d.mortalityCount || 0),
      0
    );

    /* ---------- economics ---------- */
    const cost = economicRows.reduce(
      (s, e) =>
        s +
        Number(e.fingerlingCost || 0) +
        Number(e.feedCost || 0) +
        Number(e.treatmentCost || 0) +
        Number(e.limeChemicalCost || 0) +
        Number(e.labourCost || 0) +
        Number(e.leaseCost || 0) +
        Number(e.otherCost || 0),
      0
    );
    const sales = economicRows.reduce((s, e) => s + Number(e.totalSaleValue || 0), 0);

    /* ---------- biosecurity ---------- */
    const latestBio = bioRows[0] || null;
    const bioPct = bioDonePct(latestBio);

    const lastWaterAt = water30[0]?.recordedAt ?? null;
    const lastDiseaseAt = disease30[0]?.recordedAt ?? null;
    const lastBioAt = latestBio?.checklistDate ?? null;

    const health = computeHealth({
      lastWaterAt,
      lastDiseaseAt,
      lastBiosecurityAt: lastBioAt,
      activeDiseaseCount: activeDisease.length,
      outOfRangeCount: outOfRange.length,
      biosecurityDonePct: bioPct,
      pondCount: pondList.length,
    }, lang);

    const tasks = buildTasks({
      lastWaterAt,
      lastDiseaseCheckAt: lastDiseaseAt,
      lastBiosecurityAt: lastBioAt,
      activeDiseaseCount: activeDisease.length,
      outOfRange: outOfRange.map((o) => ({
        label: o.label,
        value: o.value,
        unit: o.unit,
      })),
      pondCount: pondList.length,
    }, lang);

    /* ---------- per-pond status cards ---------- */
    const pondStatus = pondList.map((p) => {
      const w = latestByPond.get(p.id);
      const dz = activeDisease.filter((d) => d.pondId === p.id).length;
      const bad = w
        ? Object.keys(SAFE_RANGES).filter((k) =>
            isOutOfRange(k, toNum((w as any)[k]))
          ).length
        : 0;
      return {
        id: p.id,
        name: p.name,
        pondCode: p.pondId,
        areaBigha: p.areaBigha,
        cultureStatus: p.cultureStatus,
        lastWaterAt: w?.recordedAt ?? null,
        activeDisease: dz,
        unsafeParams: bad,
        tone: dz > 0 || bad > 0 ? "risk" : w ? "good" : "watch",
      };
    });

    return NextResponse.json(
      {
        counts: {
          farms: farmList.length,
          ponds: pondList.length,
          waterRecords30d: water30.length,
          diseaseRecords30d: recentDisease.length,
          treatments: treatRows.length,
          mortality30d: totalMortality,
        },
        health,
        tasks,
        trend,
        diseaseBreakdown,
        outOfRange,
        biosecurity: { percent: bioPct, lastAt: lastBioAt },
        economics: { cost, sales, net: sales - cost },
        pondStatus,
        lastActivity: { water: lastWaterAt, disease: lastDiseaseAt, biosecurity: lastBioAt },
        banglaDate: getBanglaDate(),
        moonPhase: getMoonPhase(),
        generatedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: any) {
    console.error("overview error", { message: err?.message, code: err?.code });
    return NextResponse.json(
      { error: "সারসংক্ষেপ তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

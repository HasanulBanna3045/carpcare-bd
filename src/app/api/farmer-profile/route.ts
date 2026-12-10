import { NextResponse } from "next/server";
import { db } from "@/db";
import { farmerProfiles, users } from "@/db/schema";
import { getCurrentUser, generateFarmerId } from "@/lib/auth";
import { eq } from "drizzle-orm";

/**
 * Normalise an optional text field: "" / undefined -> null.
 */
function text(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
}

/**
 * Normalise an optional numeric field. Browsers submit "" for empty number
 * inputs, and Postgres rejects "" for a numeric column — so map it to null.
 * Drizzle's numeric columns expect a string, hence the String() round-trip.
 */
function numeric(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? String(n) : null;
}

function intOrNull(v: unknown): number | null {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  if (t === "") return null;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? n : null;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db
    .select()
    .from(farmerProfiles)
    .where(eq(farmerProfiles.userId, user.id))
    .limit(1);
  return NextResponse.json({ profile: rows[0] || null });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const {
      name,
      mobile,
      email,
      age,
      gender,
      district,
      upazila,
      union: unionVal,
      village,
      ownership,
      leaseCost,
      leaseCostPerBigha,
      leaseDuration,
      language,
    } = body;

    const cleanName = String(name ?? "").trim();
    const cleanMobile = String(mobile ?? "").trim();
    if (!cleanName || !cleanMobile) {
      return NextResponse.json(
        { error: "নাম ও মোবাইল দিতে হবে" },
        { status: 400 }
      );
    }

    // Check existing
    const existing = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, user.id))
      .limit(1);

    if (language) {
      await db.update(users).set({ language }).where(eq(users.id, user.id));
    }

    if (existing.length > 0) {
      const [updated] = await db
        .update(farmerProfiles)
        .set({
          name: cleanName,
          mobile: cleanMobile,
          email: text(email),
          age: intOrNull(age),
          gender: text(gender),
          district: text(district),
          upazila: text(upazila),
          union: text(unionVal),
          village: text(village),
          ownership: text(ownership),
          leaseCost: numeric(leaseCost),
          leaseCostPerBigha: numeric(leaseCostPerBigha),
          leaseDuration: text(leaseDuration),
          profileComplete: true,
          updatedAt: new Date(),
        })
        .where(eq(farmerProfiles.userId, user.id))
        .returning();
      return NextResponse.json({ profile: updated });
    }

    const farmerId = await generateFarmerId();
    const [created] = await db
      .insert(farmerProfiles)
      .values({
        userId: user.id,
        farmerId,
        name: cleanName,
        mobile: cleanMobile,
        email: text(email),
        age: intOrNull(age),
        gender: text(gender),
        district: text(district),
        upazila: text(upazila),
        union: text(unionVal),
        village: text(village),
        ownership: text(ownership),
        leaseCost: numeric(leaseCost),
        leaseCostPerBigha: numeric(leaseCostPerBigha),
        leaseDuration: text(leaseDuration),
        profileComplete: true,
      })
      .returning();
    return NextResponse.json({ profile: created });
  } catch (err: any) {
    // Log the real cause server-side; never leak internals to the farmer.
    console.error("profile upsert error", {
      message: err?.message,
      code: err?.code,
      detail: err?.detail,
    });
    if (String(err?.code) === "23505") {
      return NextResponse.json(
        { error: "এই মোবাইল/ইমেইল আরেকটি অ্যাকাউন্টে ব্যবহৃত হয়েছে" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "প্রোফাইল সংরক্ষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

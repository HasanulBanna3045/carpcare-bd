import { NextResponse } from "next/server";
import { db } from "@/db";
import { ponds, pondSpecies, fishSpecies, farms } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, inArray } from "drizzle-orm";
import { text, numeric, intOr, intOrNull, dateOrNull } from "@/lib/normalize";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const farmId = searchParams.get("farmId");

  let rows;
  if (farmId) {
    rows = await db
      .select()
      .from(ponds)
      .where(and(eq(ponds.userId, user.id), eq(ponds.farmId, farmId)))
      .orderBy(ponds.createdAt);
  } else {
    rows = await db
      .select()
      .from(ponds)
      .where(eq(ponds.userId, user.id))
      .orderBy(ponds.createdAt);
  }
  return NextResponse.json({ ponds: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const {
      farmId,
      name,
      areaBigha,
      pondType,
      waterSource,
      depth,
      cultureStatus,
      cultureStartDate,
      speciesIds = [],
    } = body;

    if (!farmId || !name) {
      return NextResponse.json(
        { error: "Farm ও Pond-এর নাম দিতে হবে" },
        { status: 400 }
      );
    }

    // Verify farm belongs to user
    const farmRows = await db
      .select()
      .from(farms)
      .where(and(eq(farms.id, farmId), eq(farms.userId, user.id)))
      .limit(1);
    if (!farmRows.length) {
      return NextResponse.json({ error: "Farm পাওয়া যায়নি" }, { status: 404 });
    }

    // Generate pondId: e.g., P-01 count-based
    const existingPonds = await db
      .select({ id: ponds.id })
      .from(ponds)
      .where(eq(ponds.farmId, farmId));
    const pondId = `P-${String(existingPonds.length + 1).padStart(2, "0")}`;

    const [pond] = await db
      .insert(ponds)
      .values({
        farmId,
        userId: user.id,
        pondId,
        name: String(name).trim(),
        areaBigha: numeric(areaBigha),
        pondType: text(pondType),
        waterSource: text(waterSource),
        depth: numeric(depth),
        cultureStatus: text(cultureStatus) || "preparation",
        cultureStartDate: dateOrNull(cultureStartDate),
      })
      .returning();

    // Attach species
    if (speciesIds && speciesIds.length > 0) {
      await db.insert(pondSpecies).values(
        speciesIds.map((sid: string) => ({ pondId: pond.id, speciesId: sid }))
      );
    }

    // Update farm pond count
    await db
      .update(farms)
      .set({ pondCount: existingPonds.length + 1, updatedAt: new Date() })
      .where(eq(farms.id, farmId));

    return NextResponse.json({ pond });
  } catch (err) {
    console.error("pond create error", err);
    return NextResponse.json({ error: "পুকুর সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { db } from "@/db";
import { stockingRecords, ponds, fishSpecies } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and } from "drizzle-orm";
import { text, numeric, intOrNull, dateOrNull } from "@/lib/normalize";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const pondId = searchParams.get("pondId");
  const speciesId = searchParams.get("speciesId");

  let rows;
  if (pondId) {
    rows = await db
      .select({
        record: stockingRecords,
        speciesName: fishSpecies.name,
        speciesNameBn: fishSpecies.nameBn,
      })
      .from(stockingRecords)
      .leftJoin(fishSpecies, eq(stockingRecords.speciesId, fishSpecies.id))
      .where(
        and(
          eq(stockingRecords.userId, user.id),
          eq(stockingRecords.pondId, pondId),
          speciesId ? eq(stockingRecords.speciesId, speciesId) : undefined
        )
      )
      .orderBy(stockingRecords.stockingDate);
  } else {
    rows = await db
      .select({
        record: stockingRecords,
        speciesName: fishSpecies.name,
        speciesNameBn: fishSpecies.nameBn,
      })
      .from(stockingRecords)
      .leftJoin(fishSpecies, eq(stockingRecords.speciesId, fishSpecies.id))
      .where(eq(stockingRecords.userId, user.id))
      .orderBy(stockingRecords.stockingDate);
  }

  return NextResponse.json({ records: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const {
      pondId,
      speciesId,
      fingerlingCount,
      stockingDensity,
      fingerlingSize,
      averageWeightG,
      stockingDate,
      source,
      pricePerFingerling,
      totalCost,
      notes,
    } = body;

    if (!pondId || !speciesId) {
      return NextResponse.json({ error: "Pond ও Species দিন" }, { status: 400 });
    }

    // Verify pond belongs to user
    const pondCheck = await db
      .select()
      .from(ponds)
      .where(and(eq(ponds.id, pondId), eq(ponds.userId, user.id)))
      .limit(1);
    if (!pondCheck.length)
      return NextResponse.json({ error: "Pond পাওয়া যায়নি" }, { status: 404 });

    const [rec] = await db
      .insert(stockingRecords)
      .values({
        pondId,
        userId: user.id,
        speciesId,
        fingerlingCount: intOrNull(fingerlingCount),
        stockingDensity: numeric(stockingDensity),
        fingerlingSize: text(fingerlingSize),
        averageWeightG: numeric(averageWeightG),
        stockingDate: dateOrNull(stockingDate) ?? new Date(),
        source: text(source),
        pricePerFingerling: numeric(pricePerFingerling),
        totalCost: numeric(totalCost),
        notes: text(notes),
      })
      .returning();
    return NextResponse.json({ record: rec });
  } catch (err: any) {
    console.error("stocking create error", { message: err?.message, code: err?.code });
    return NextResponse.json(
      { error: "মজুদ রেকর্ড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

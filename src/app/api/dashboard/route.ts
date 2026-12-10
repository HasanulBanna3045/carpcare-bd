import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  farms,
  ponds,
  stockingRecords,
  waterQualityRecords,
  diseaseRecords,
  economicRecords,
  biosecurityChecklists,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [farmList, pondList, recentWater, recentDisease, economic, bioChecks] =
    await Promise.all([
      db.select().from(farms).where(eq(farms.userId, user.id)),
      db.select().from(ponds).where(eq(ponds.userId, user.id)),
      db
        .select()
        .from(waterQualityRecords)
        .where(eq(waterQualityRecords.userId, user.id))
        .orderBy(desc(waterQualityRecords.recordedAt))
        .limit(5),
      db
        .select()
        .from(diseaseRecords)
        .where(eq(diseaseRecords.userId, user.id))
        .orderBy(desc(diseaseRecords.recordedAt))
        .limit(5),
      db
        .select()
        .from(economicRecords)
        .where(eq(economicRecords.userId, user.id))
        .orderBy(desc(economicRecords.recordedAt))
        .limit(5),
      db
        .select()
        .from(biosecurityChecklists)
        .where(eq(biosecurityChecklists.userId, user.id))
        .orderBy(desc(biosecurityChecklists.checklistDate))
        .limit(1),
    ]);

  return NextResponse.json({
    farms: farmList.length,
    ponds: pondList.length,
    totalStock: 0,
    recentWater,
    recentDisease,
    economic,
    biosecurity: bioChecks[0] || null,
    pondList: pondList.slice(0, 6),
  });
}

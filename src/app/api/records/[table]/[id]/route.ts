import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  waterQualityRecords,
  diseaseRecords,
  treatmentRecords,
  economicRecords,
  biosecurityChecklists,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

const TABLES: Record<string, any> = {
  "water-quality": waterQualityRecords,
  disease: diseaseRecords,
  treatment: treatmentRecords,
  economic: economicRecords,
  biosecurity: biosecurityChecklists,
};

const NUMERIC_FIELDS = [
  "temperatureC",
  "ph",
  "dissolvedOxygen",
  "ammoniaMgL",
  "nitriteMgL",
  "transparencyCm",
  "alkalinityMgL",
  "quantity",
  "cost",
  "fingerlingCost",
  "feedCost",
  "treatmentCost",
  "limeChemicalCost",
  "labourCost",
  "leaseCost",
  "otherCost",
  "totalSaleValue",
  "expectedSaleValue",
  "averagePricePerKg",
  "totalProductionKg",
  "mortalityKg",
  "mortalityCount",
  "depth",
  "areaBigha",
];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ table: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { table, id } = await params;
  const tableObj = TABLES[table];
  if (!tableObj) return NextResponse.json({ error: "Invalid table" }, { status: 400 });

  try {
    const body = await req.json();
    const updates: any = { ...body, updatedAt: new Date() };
    delete updates.id;
    delete updates.userId;
    delete updates.pondId; // don't allow reassignment of pond
    for (const f of NUMERIC_FIELDS) {
      if (updates[f] !== undefined) {
        updates[f] =
          updates[f] === "" || updates[f] === null
            ? null
            : String(Number(updates[f]));
      }
    }
    const [updated] = (await db
      .update(tableObj)
      .set(updates)
      .where(and(eq(tableObj.id, id), eq(tableObj.userId, user.id)))
      .returning()) as any[];
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ record: updated });
  } catch (err: any) {
    console.error("src/app/api/records/[table]/[id]/route.ts", { message: err?.message, code: err?.code });
    return NextResponse.json({ error: "রেকর্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ table: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { table, id } = await params;
  const tableObj = TABLES[table];
  if (!tableObj) return NextResponse.json({ error: "Invalid table" }, { status: 400 });

  await db
    .delete(tableObj)
    .where(and(eq(tableObj.id, id), eq(tableObj.userId, user.id)));
  return NextResponse.json({ ok: true });
}

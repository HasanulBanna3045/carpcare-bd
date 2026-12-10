import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  waterQualityRecords,
  diseaseRecords,
  treatmentRecords,
  economicRecords,
  biosecurityChecklists,
  ponds,
  fishSpecies,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";

const TABLES: Record<string, any> = {
  "water-quality": waterQualityRecords,
  disease: diseaseRecords,
  treatment: treatmentRecords,
  economic: economicRecords,
  biosecurity: biosecurityChecklists,
};

const DATE_COLS: Record<string, string[]> = {
  "water-quality": ["recordedAt"],
  disease: ["recordedAt"],
  treatment: ["date"],
  economic: ["recordedAt"],
  biosecurity: ["checklistDate"],
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ table: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { table } = await params;
  const tableObj = TABLES[table];
  if (!tableObj) return NextResponse.json({ error: "Invalid table" }, { status: 400 });

  const { searchParams } = new URL(req.url);
  const pondId = searchParams.get("pondId");
  const limit = searchParams.get("limit");

  const baseWhere = and(
    eq(tableObj.userId, user.id),
    pondId ? eq(tableObj.pondId, pondId) : undefined
  );

  let rows: any[];
  if (table === "water-quality") {
    rows = await db
      .select({ record: tableObj, pondName: ponds.name })
      .from(tableObj)
      .leftJoin(ponds, eq(tableObj.pondId, ponds.id))
      .where(baseWhere)
      .orderBy(desc(tableObj.recordedAt));
  } else if (table === "disease") {
    rows = await db
      .select({
        record: tableObj,
        pondName: ponds.name,
        speciesNameBn: fishSpecies.nameBn,
      })
      .from(tableObj)
      .leftJoin(ponds, eq(tableObj.pondId, ponds.id))
      .leftJoin(fishSpecies, eq(tableObj.speciesId, fishSpecies.id))
      .where(baseWhere)
      .orderBy(desc(tableObj.recordedAt));
  } else if (table === "treatment") {
    rows = await db
      .select({ record: tableObj, pondName: ponds.name })
      .from(tableObj)
      .leftJoin(ponds, eq(tableObj.pondId, ponds.id))
      .where(baseWhere)
      .orderBy(desc(tableObj.date));
  } else if (table === "economic") {
    rows = await db
      .select({ record: tableObj, pondName: ponds.name })
      .from(tableObj)
      .leftJoin(ponds, eq(tableObj.pondId, ponds.id))
      .where(baseWhere)
      .orderBy(desc(tableObj.recordedAt));
  } else {
    // biosecurity
    rows = await db
      .select({ record: tableObj, pondName: ponds.name })
      .from(tableObj)
      .leftJoin(ponds, eq(tableObj.pondId, ponds.id))
      .where(baseWhere)
      .orderBy(desc(tableObj.checklistDate));
  }
  if (limit) {
    rows = rows.slice(0, parseInt(limit, 10));
  }
  return NextResponse.json({ records: rows });
}

function castBody(body: any, table: string) {
  const out: any = { ...body };
  const dateCols = DATE_COLS[table] || [];
  for (const col of dateCols) {
    if (out[col]) out[col] = new Date(out[col]);
  }
  // numeric fields
  const numericFields = [
    "temperatureC",
    "ph",
    "dissolvedOxygen",
    "ammoniaMgL",
    "nitriteMgL",
    "transparencyCm",
    "alkalinityMgL",
    "quantity",
    "cost",
    "areaBigha",
    "depth",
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
  ];
  for (const f of numericFields) {
    if (out[f] !== undefined && out[f] !== null && out[f] !== "") {
      const n = Number(out[f]);
      // Drop unparseable values rather than sending "NaN" to a numeric column.
      if (Number.isFinite(n)) out[f] = String(n);
      else delete out[f];
    } else if (out[f] === "" || out[f] === undefined || out[f] === null) {
      delete out[f];
    }
  }
  // jsonb fields
  if (out.symptoms !== undefined && !Array.isArray(out.symptoms)) {
    delete out.symptoms;
  }
  return out;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ table: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { table } = await params;
  const tableObj = TABLES[table];
  if (!tableObj) return NextResponse.json({ error: "Invalid table" }, { status: 400 });

  try {
    const body = await req.json();
    // Verify pond ownership if pondId present
    if (body.pondId) {
      const pondRows = await db
        .select()
        .from(ponds)
        .where(and(eq(ponds.id, body.pondId), eq(ponds.userId, user.id)))
        .limit(1);
      if (!pondRows.length)
        return NextResponse.json({ error: "Pond পাওয়া যায়নি" }, { status: 404 });
    }

    const values = castBody(
      { ...body, userId: user.id },
      table
    );

    const inserted = (await db.insert(tableObj).values(values).returning()) as any[];
    return NextResponse.json({ record: inserted[0] });
  } catch (err) {
    console.error("record create error", table, err);
    return NextResponse.json({ error: "রেকর্ড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

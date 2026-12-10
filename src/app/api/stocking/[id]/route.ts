import { NextResponse } from "next/server";
import { db } from "@/db";
import { stockingRecords } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const body = await req.json();
    const existing = await db
      .select()
      .from(stockingRecords)
      .where(
        and(eq(stockingRecords.id, id), eq(stockingRecords.userId, user.id))
      )
      .limit(1);
    if (!existing.length)
      return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [updated] = await db
      .update(stockingRecords)
      .set({
        fingerlingCount:
          body.fingerlingCount !== undefined
            ? body.fingerlingCount === ""
              ? null
              : Number(body.fingerlingCount)
            : existing[0].fingerlingCount,
        stockingDensity:
          body.stockingDensity !== undefined && body.stockingDensity !== ""
            ? String(Number(body.stockingDensity))
            : existing[0].stockingDensity,
        fingerlingSize: body.fingerlingSize ?? existing[0].fingerlingSize,
        averageWeightG:
          body.averageWeightG !== undefined && body.averageWeightG !== ""
            ? String(Number(body.averageWeightG))
            : existing[0].averageWeightG,
        stockingDate: body.stockingDate
          ? new Date(body.stockingDate)
          : existing[0].stockingDate,
        source: body.source ?? existing[0].source,
        pricePerFingerling:
          body.pricePerFingerling !== undefined && body.pricePerFingerling !== ""
            ? String(Number(body.pricePerFingerling))
            : existing[0].pricePerFingerling,
        totalCost:
          body.totalCost !== undefined && body.totalCost !== ""
            ? String(Number(body.totalCost))
            : existing[0].totalCost,
        notes: body.notes ?? existing[0].notes,
        updatedAt: new Date(),
      })
      .where(eq(stockingRecords.id, id))
      .returning();
    return NextResponse.json({ record: updated });
  } catch (err: any) {
    console.error("src/app/api/stocking/[id]/route.ts", { message: err?.message, code: err?.code });
    return NextResponse.json({ error: "মজুদ রেকর্ড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await db
    .delete(stockingRecords)
    .where(and(eq(stockingRecords.id, id), eq(stockingRecords.userId, user.id)));
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { db } from "@/db";
import { ponds, pondSpecies, farms } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, sql } from "drizzle-orm";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const rows = await db
    .select()
    .from(ponds)
    .where(and(eq(ponds.id, id), eq(ponds.userId, user.id)))
    .limit(1);
  if (!rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ pond: rows[0] });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const body = await req.json();
    const {
      name,
      areaBigha,
      pondType,
      waterSource,
      depth,
      cultureStatus,
      cultureStartDate,
      speciesIds,
    } = body;

    const existing = await db
      .select()
      .from(ponds)
      .where(and(eq(ponds.id, id), eq(ponds.userId, user.id)))
      .limit(1);
    if (!existing.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [updated] = await db
      .update(ponds)
      .set({
        name: name ?? existing[0].name,
        areaBigha: areaBigha !== undefined ? areaBigha : existing[0].areaBigha,
        pondType: pondType ?? existing[0].pondType,
        waterSource: waterSource ?? existing[0].waterSource,
        depth: depth !== undefined ? depth : existing[0].depth,
        cultureStatus: cultureStatus ?? existing[0].cultureStatus,
        cultureStartDate: cultureStartDate
          ? new Date(cultureStartDate)
          : existing[0].cultureStartDate,
        updatedAt: new Date(),
      })
      .where(eq(ponds.id, id))
      .returning();

    if (Array.isArray(speciesIds)) {
      // Replace species list
      await db.delete(pondSpecies).where(eq(pondSpecies.pondId, id));
      if (speciesIds.length > 0) {
        await db
          .insert(pondSpecies)
          .values(speciesIds.map((sid: string) => ({ pondId: id, speciesId: sid })));
      }
    }

    return NextResponse.json({ pond: updated });
  } catch (err: any) {
    console.error("src/app/api/ponds/[id]/route.ts", { message: err?.message, code: err?.code });
    return NextResponse.json({ error: "পুকুরের তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await db
    .select()
    .from(ponds)
    .where(and(eq(ponds.id, id), eq(ponds.userId, user.id)))
    .limit(1);
  if (!existing.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.delete(ponds).where(eq(ponds.id, id));

  // Decrement farm pond count
  const farmId = existing[0].farmId;
  const countRes = await db
    .select({ cnt: (sql`COUNT(*)`) as any })
    .from(ponds)
    .where(eq(ponds.farmId, farmId));
  const cnt = Number(countRes[0]?.cnt ?? 0);
  await db.update(farms).set({ pondCount: cnt, updatedAt: new Date() }).where(eq(farms.id, farmId));

  return NextResponse.json({ ok: true });
}

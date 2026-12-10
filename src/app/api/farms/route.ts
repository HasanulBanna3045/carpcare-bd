import { NextResponse } from "next/server";
import { db } from "@/db";
import { farms } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, desc } from "drizzle-orm";
import { text, numeric, intOr, intOrNull, dateOrNull } from "@/lib/normalize";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db
    .select()
    .from(farms)
    .where(eq(farms.userId, user.id))
    .orderBy(desc(farms.createdAt));
  return NextResponse.json({ farms: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const { name, district, upazila, union: unionVal, village, ownership, totalArea, pondCount } = body;
    if (!name) {
      return NextResponse.json({ error: "খামারের নাম দিন" }, { status: 400 });
    }
    const [farm] = await db
      .insert(farms)
      .values({
        userId: user.id,
        name: String(name).trim(),
        district: text(district),
        upazila: text(upazila),
        union: text(unionVal),
        village: text(village),
        ownership: text(ownership),
        totalArea: numeric(totalArea),
        pondCount: intOr(pondCount, 0),
      })
      .returning();
    return NextResponse.json({ farm });
  } catch (err: any) {
    console.error("farm create error", { message: err?.message, code: err?.code });
    return NextResponse.json(
      { error: "খামার সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

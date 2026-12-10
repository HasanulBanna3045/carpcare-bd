import { NextResponse } from "next/server";
import { db } from "@/db";
import { farmerNotes } from "@/db/schema";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";
import { getBanglaDate } from "@/lib/bangla-calendar";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rows = await db
      .select()
      .from(farmerNotes)
      .where(eq(farmerNotes.userId, user.id))
      .orderBy(desc(farmerNotes.updatedAt));

    return NextResponse.json({ notes: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (err: any) {
    console.error("notes get error:", err);
    return NextResponse.json({ error: "নোট লোড করা যায়নি" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const title = String(body?.title ?? "").trim();
    const content = String(body?.content ?? "").trim();
    const category = String(body?.category ?? "general").trim();
    const dateTag = String(body?.dateTag ?? "").trim() || getBanglaDate().formattedBn;

    const [created] = await db
      .insert(farmerNotes)
      .values({
        userId: user.id,
        title: title || "শিরোনামহীন নোট",
        content: content || "",
        category: category || "general",
        dateTag,
      })
      .returning();

    return NextResponse.json({ note: created });
  } catch (err: any) {
    console.error("notes create error:", err);
    return NextResponse.json({ error: "নোট সংরক্ষণ করা যায়নি" }, { status: 500 });
  }
}

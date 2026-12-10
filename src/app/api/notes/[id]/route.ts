import { NextResponse } from "next/server";
import { db } from "@/db";
import { farmerNotes } from "@/db/schema";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    if (!id) return NextResponse.json({ error: "আইডি প্রয়োজন" }, { status: 400 });

    const body = await req.json().catch(() => null);
    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (body?.title !== undefined) updateData.title = String(body.title).trim();
    if (body?.content !== undefined) updateData.content = String(body.content);
    if (body?.category !== undefined) updateData.category = String(body.category).trim();
    if (body?.dateTag !== undefined) updateData.dateTag = String(body.dateTag).trim();

    const [updated] = await db
      .update(farmerNotes)
      .set(updateData)
      .where(and(eq(farmerNotes.id, id), eq(farmerNotes.userId, user.id)))
      .returning();

    return NextResponse.json({ note: updated });
  } catch (err: any) {
    console.error("notes update error:", err);
    return NextResponse.json({ error: "নোট পরিবর্তন করা যায়নি" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    if (!id) return NextResponse.json({ error: "আইডি প্রয়োজন" }, { status: 400 });

    await db
      .delete(farmerNotes)
      .where(and(eq(farmerNotes.id, id), eq(farmerNotes.userId, user.id)));

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("notes delete error:", err);
    return NextResponse.json({ error: "নোট মুছে ফেলা যায়নি" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { db } from "@/db";
import { farmerContacts } from "@/db/schema";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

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
      .delete(farmerContacts)
      .where(and(eq(farmerContacts.id, id), eq(farmerContacts.userId, user.id)));

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("contacts delete error:", err);
    return NextResponse.json({ error: "যোগাযোগ মুছে ফেলা যায়নি" }, { status: 500 });
  }
}

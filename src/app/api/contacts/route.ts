import { NextResponse } from "next/server";
import { db } from "@/db";
import { farmerContacts } from "@/db/schema";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rows = await db
      .select()
      .from(farmerContacts)
      .where(eq(farmerContacts.userId, user.id))
      .orderBy(desc(farmerContacts.createdAt));

    return NextResponse.json({ contacts: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (err: any) {
    console.error("contacts get error:", err);
    return NextResponse.json({ error: "যোগাযোগ তালিকা লোড করা যায়নি" }, { status: 500 });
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
    const name = String(body?.name ?? "").trim();
    const role = String(body?.role ?? "").trim();
    const phone = String(body?.phone ?? "").trim();
    const notes = String(body?.notes ?? "").trim();

    if (!name) {
      return NextResponse.json({ error: "যোগাযোগের নাম লিখুন" }, { status: 400 });
    }
    if (!role) {
      return NextResponse.json({ error: "পদবী বা ভূমিকা উল্লেখ করুন" }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ error: "সঠিক ফোন নম্বর দিন" }, { status: 400 });
    }

    const [created] = await db
      .insert(farmerContacts)
      .values({
        userId: user.id,
        name,
        role,
        phone,
        notes: notes || null,
      })
      .returning();

    return NextResponse.json({ contact: created });
  } catch (err: any) {
    console.error("contacts create error:", err);
    return NextResponse.json({ error: "যোগাযোগ সংরক্ষণ করা যায়নি" }, { status: 500 });
  }
}

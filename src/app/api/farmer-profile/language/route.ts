import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { eq } from "drizzle-orm";

/**
 * Persist just the language preference.
 *
 * Kept separate from the full profile endpoint so the language switch works
 * before a farmer has completed their profile, and so a slow profile save can
 * never block the UI from changing language.
 */
export async function POST(req: Request) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const language = body?.language;
    if (language !== "bn" && language !== "en") {
      return NextResponse.json({ error: "Invalid language" }, { status: 400 });
    }

    await db.update(users).set({ language }).where(eq(users.id, user.id));
    return NextResponse.json({ ok: true, language });
  } catch (err: any) {
    console.error("language update error", { message: err?.message });
    return NextResponse.json(
      { error: "ভাষা সংরক্ষণ করা যায়নি" },
      { status: 500 }
    );
  }
}

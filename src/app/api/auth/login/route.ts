import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword, createSession, assertSameOrigin } from "@/lib/auth";
import { eq } from "drizzle-orm";

/** Accepts 01XXXXXXXXX, +8801XXXXXXXXX, 8801XXXXXXXXX and Bangla digits. */
function normalizeMobile(raw: string): string {
  const bn = "০১২৩৪৫৬৭৮৯";
  let v = raw
    .replace(/[০-৯]/g, (d) => String(bn.indexOf(d)))
    .replace(/[\s\-()]/g, "")
    .trim();
  if (v.startsWith("+880")) v = "0" + v.slice(4);
  else if (v.startsWith("880") && v.length === 13) v = "0" + v.slice(3);
  return v;
}

export async function POST(req: Request) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "তথ্য পড়া যায়নি" }, { status: 400 });
    }

    const identifierRaw = String(body.identifier ?? "").trim();
    const password = String(body.password ?? "");
    const httpsHint =
      typeof body.httpsHint === "boolean" ? body.httpsHint : undefined;

    if (!identifierRaw || !password) {
      return NextResponse.json(
        { error: "মোবাইল/ইমেইল এবং পাসওয়ার্ড দিন" },
        { status: 400 }
      );
    }

    const isEmail = identifierRaw.includes("@");
    let found;

    if (isEmail) {
      found = await db
        .select()
        .from(users)
        .where(eq(users.email, identifierRaw.toLowerCase()))
        .limit(1);
    } else {
      const mobile = normalizeMobile(identifierRaw);
      found = await db.select().from(users).where(eq(users.mobile, mobile)).limit(1);
      // Fall back to the exact string in case it was stored unnormalised
      if (!found.length && mobile !== identifierRaw) {
        found = await db
          .select()
          .from(users)
          .where(eq(users.mobile, identifierRaw))
          .limit(1);
      }
    }

    const genericError = NextResponse.json(
      { error: "ভুল মোবাইল/ইমেইল বা পাসওয়ার্ড" },
      { status: 401 }
    );

    if (!found.length) return genericError;

    const user = found[0];
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return genericError;

    await createSession(
      { userId: user.id, email: user.email, mobile: user.mobile },
      httpsHint
    );

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, mobile: user.mobile },
    });
  } catch (err) {
    console.error("login error", err);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

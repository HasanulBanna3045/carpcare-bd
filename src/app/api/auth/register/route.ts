import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, createSession, assertSameOrigin } from "@/lib/auth";
import { eq } from "drizzle-orm";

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

    const name = String(body.name ?? "").trim();
    const mobile = normalizeMobile(String(body.mobile ?? ""));
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const confirmPassword = String(body.confirmPassword ?? "");
    const researchConsent = !!body.researchConsent;
    const httpsHint =
      typeof body.httpsHint === "boolean" ? body.httpsHint : undefined;

    if (!name) {
      return NextResponse.json({ error: "আপনার নাম লিখুন" }, { status: 400 });
    }
    if (!mobile && !email) {
      return NextResponse.json(
        { error: "মোবাইল নম্বর বা ইমেইল দিন" },
        { status: 400 }
      );
    }
    if (mobile && !/^01[3-9]\d{8}$/.test(mobile)) {
      return NextResponse.json(
        { error: "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01712345678)" },
        { status: 400 }
      );
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "সঠিক ইমেইল ঠিকানা দিন" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে" },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: "দুইবার একই পাসওয়ার্ড লিখুন" }, { status: 400 });
    }

    if (mobile) {
      const dup = await db.select({ id: users.id }).from(users).where(eq(users.mobile, mobile)).limit(1);
      if (dup.length) {
        return NextResponse.json(
          { error: "এই মোবাইল নম্বরে ইতিমধ্যে অ্যাকাউন্ট আছে। লগইন করুন।" },
          { status: 409 }
        );
      }
    }
    if (email) {
      const dup = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (dup.length) {
        return NextResponse.json(
          { error: "এই ইমেইলে ইতিমধ্যে অ্যাকাউন্ট আছে। লগইন করুন।" },
          { status: 409 }
        );
      }
    }

    const passwordHash = await hashPassword(password);
    const [newUser] = await db
      .insert(users)
      .values({
        email: email || null,
        mobile: mobile || null,
        passwordHash,
        language: "bn",
        researchConsent,
      })
      .returning();

    await createSession(
      { userId: newUser.id, email: newUser.email, mobile: newUser.mobile },
      httpsHint
    );

    return NextResponse.json({
      ok: true,
      // Passed to the profile-setup screen so the farmer doesn't retype it
      prefillName: name,
      user: { id: newUser.id, email: newUser.email, mobile: newUser.mobile },
    });
  } catch (err: any) {
    console.error("register error", err);
    if (String(err?.code) === "23505") {
      return NextResponse.json(
        { error: "এই মোবাইল/ইমেইল ইতিমধ্যে ব্যবহৃত হয়েছে" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}

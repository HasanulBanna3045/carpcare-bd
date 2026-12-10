import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users,
  farmerProfiles,
  farms,
  ponds,
  stockingRecords,
  cultureCycles,
  diseaseRecords,
  treatmentRecords,
  waterQualityRecords,
  economicRecords,
  biosecurityChecklists,
} from "@/db/schema";
import {
  getCurrentUser,
  verifyPassword,
  destroySession,
  assertSameOrigin,
} from "@/lib/auth";
import { eq } from "drizzle-orm";

/** GET — export every record belonging to the signed-in farmer as JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const uid = user.id;
  const [
    profile,
    farmRows,
    pondRows,
    stocking,
    cycles,
    disease,
    treatment,
    water,
    economic,
    biosecurity,
  ] = await Promise.all([
    db.select().from(farmerProfiles).where(eq(farmerProfiles.userId, uid)),
    db.select().from(farms).where(eq(farms.userId, uid)),
    db.select().from(ponds).where(eq(ponds.userId, uid)),
    db.select().from(stockingRecords).where(eq(stockingRecords.userId, uid)),
    db.select().from(cultureCycles).where(eq(cultureCycles.userId, uid)),
    db.select().from(diseaseRecords).where(eq(diseaseRecords.userId, uid)),
    db.select().from(treatmentRecords).where(eq(treatmentRecords.userId, uid)),
    db.select().from(waterQualityRecords).where(eq(waterQualityRecords.userId, uid)),
    db.select().from(economicRecords).where(eq(economicRecords.userId, uid)),
    db.select().from(biosecurityChecklists).where(eq(biosecurityChecklists.userId, uid)),
  ]);

  return NextResponse.json(
    {
      exportedAt: new Date().toISOString(),
      app: "CarpCare BD",
      account: { id: user.id, email: user.email, mobile: user.mobile },
      profile: profile[0] ?? null,
      farms: farmRows,
      ponds: pondRows,
      stockingRecords: stocking,
      cultureCycles: cycles,
      diseaseRecords: disease,
      treatmentRecords: treatment,
      waterQualityRecords: water,
      economicRecords: economic,
      biosecurityChecklists: biosecurity,
    },
    {
      headers: {
        "Content-Disposition": `attachment; filename="carpcare-data-${Date.now()}.json"`,
        "Cache-Control": "no-store",
      },
    }
  );
}

/**
 * DELETE — permanently remove the account.
 * Requires the current password so a shared/unattended device can't wipe data.
 * All related rows cascade from `users` via ON DELETE CASCADE.
 */
export async function DELETE(req: Request) {
  if (!(await assertSameOrigin())) {
    return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const password = String(body?.password ?? "");
  if (!password) {
    return NextResponse.json(
      { error: "নিশ্চিত করতে আপনার পাসওয়ার্ড দিন" },
      { status: 400 }
    );
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "পাসওয়ার্ড সঠিক নয়" }, { status: 401 });
  }

  await db.delete(users).where(eq(users.id, user.id));
  await destroySession();

  return NextResponse.json({ ok: true });
}

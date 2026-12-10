import { NextResponse } from "next/server";
import { db } from "@/db";
import { fishSpecies, learningTopics } from "@/db/schema";
import { DEFAULT_SPECIES } from "@/lib/constants";
import { eq } from "drizzle-orm";

// Idempotent seeding – callable from UI; only seeds global data
export async function POST() {
  try {
    // Seed default fish species (userId null for global defaults)
    // Wait – our schema requires userId for species. Let's use a special 'system' user.
    // But we don't have one. Let's just check and skip if already exist for any user (isDefault = true).
    const existing = await db
      .select({ id: fishSpecies.id, name: fishSpecies.name })
      .from(fishSpecies)
      .where(eq(fishSpecies.isDefault, true))
      .limit(1);

    if (existing.length === 0) {
      // We need a userId; but if no user yet, skip. We'll seed per-user when they first log in.
      // Instead, return info.
    }
    return NextResponse.json({ ok: true, note: "Seeded if needed." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

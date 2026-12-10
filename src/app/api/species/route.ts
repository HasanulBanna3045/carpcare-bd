import { NextResponse } from "next/server";
import { db } from "@/db";
import { fishSpecies, pondSpecies, ponds } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, and, or, isNull, inArray } from "drizzle-orm";
import { DEFAULT_SPECIES } from "@/lib/constants";

async function ensureDefaultSpecies(userId: string) {
  // Make sure default species are seeded as global (userId null)
  const existingDefaults = await db
    .select({ id: fishSpecies.id, name: fishSpecies.name })
    .from(fishSpecies)
    .where(eq(fishSpecies.isDefault, true));
  if (existingDefaults.length === 0) {
    await db
      .insert(fishSpecies)
      .values(
        DEFAULT_SPECIES.map((s) => ({
          name: s.name,
          nameBn: s.nameBn,
          isDefault: true,
          userId: null,
        }))
      )
      .onConflictDoNothing();
  }
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureDefaultSpecies(user.id);

  const { searchParams } = new URL(req.url);
  const pondId = searchParams.get("pondId");

  // Get all species visible to user: global defaults + their own
  const allSpecies = await db
    .select()
    .from(fishSpecies)
    .where(or(eq(fishSpecies.userId, user.id), isNull(fishSpecies.userId)))
    .orderBy(fishSpecies.nameBn);

  if (pondId) {
    // Verify pond ownership
    const pondRows = await db
      .select()
      .from(ponds)
      .where(and(eq(ponds.id, pondId), eq(ponds.userId, user.id)))
      .limit(1);
    if (!pondRows.length) {
      return NextResponse.json({ error: "Pond not found" }, { status: 404 });
    }
    const links = await db
      .select({ speciesId: pondSpecies.speciesId })
      .from(pondSpecies)
      .where(eq(pondSpecies.pondId, pondId));
    const linkedIds = new Set(links.map((l) => l.speciesId));
    return NextResponse.json({
      species: allSpecies,
      selectedIds: allSpecies.filter((s) => linkedIds.has(s.id)).map((s) => s.id),
    });
  }

  return NextResponse.json({ species: allSpecies });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { name, nameBn, pondId } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Species name required" }, { status: 400 });
    }
    const [created] = await db
      .insert(fishSpecies)
      .values({
        userId: user.id,
        name,
        nameBn: nameBn || name,
        isDefault: false,
      })
      .returning();

    if (pondId) {
      await db
        .insert(pondSpecies)
        .values({ pondId, speciesId: created.id })
        .onConflictDoNothing();
    }

    return NextResponse.json({ species: created });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to add species" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getCurrentUser, getCurrentFarmerProfile } from "@/lib/auth";
import { db } from "@/db";
import { farms, ponds } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, profile: null }, { status: 401 });
  }
  const profile = await getCurrentFarmerProfile();

  // Count farms/ponds
  const farmList = await db
    .select({ id: farms.id })
    .from(farms)
    .where(eq(farms.userId, user.id));
  const pondList = await db
    .select({ id: ponds.id })
    .from(ponds)
    .where(eq(ponds.userId, user.id));

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      mobile: user.mobile,
      language: user.language,
      researchConsent: user.researchConsent,
    },
    profile: profile
      ? {
          id: profile.id,
          farmerId: profile.farmerId,
          name: profile.name,
          mobile: profile.mobile,
          email: profile.email,
          age: profile.age,
          gender: profile.gender,
          district: profile.district,
          upazila: profile.upazila,
          union: profile.union,
          village: profile.village,
          ownership: profile.ownership,
          profileComplete: profile.profileComplete,
        }
      : null,
    counts: {
      farms: farmList.length,
      ponds: pondList.length,
    },
  });
}

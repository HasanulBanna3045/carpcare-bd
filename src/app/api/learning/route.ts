import { NextResponse } from "next/server";
import { db } from "@/db";
import { learningTopics } from "@/db/schema";
import { LEARNING_DATA } from "@/lib/learning-data";
import { eq } from "drizzle-orm";

export async function GET() {
  // Seed if needed
  const existing = await db
    .select({ id: learningTopics.id })
    .from(learningTopics)
    .limit(1);
  if (existing.length === 0) {
    await db
      .insert(learningTopics)
      .values(
        LEARNING_DATA.map((t) => ({
          title: t.title,
          titleBn: t.titleBn,
          category: t.category,
          categoryBn: t.categoryBn,
          content: t.content,
          contentBn: t.contentBn,
          voiceTextBn: t.voiceTextBn,
          icon: t.icon,
        }))
      )
      .onConflictDoNothing();
  }

  const topics = await db
    .select()
    .from(learningTopics)
    .orderBy(learningTopics.categoryBn, learningTopics.titleBn);
  return NextResponse.json({ topics });
}

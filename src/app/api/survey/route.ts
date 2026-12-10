import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ response: null });
}

export async function POST() {
  return NextResponse.json({ ok: false, message: "সমীক্ষা সমাপ্ত হয়েছে।" });
}

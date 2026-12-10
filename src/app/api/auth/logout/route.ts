import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}

/**
 * GET fallback: lets a plain <a href="/api/auth/logout"> log the farmer out
 * even if JavaScript fails to run. Redirects back to the login screen on the
 * same origin the request arrived on.
 */
export async function GET(req: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/login", req.url), {
    status: 303,
    headers: NO_STORE,
  });
}

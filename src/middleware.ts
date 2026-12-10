import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "carpcare-bd-secret-key-change-me-in-production-12345"
);

const COOKIE = "carpcare_session";

/** API routes that must stay reachable without a session. */
const OPEN_API = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/health",
];

const AUTH_PAGES = ["/login", "/register"];

async function hasValidSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return typeof (payload as any)?.userId === "string";
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Always-open: splash, Next internals, static assets
  if (
    pathname === "/" ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    OPEN_API.some((p) => pathname === p)
  ) {
    return NextResponse.next();
  }

  // Other API routes verify auth inside the handler (so they can return JSON 401
  // instead of an HTML redirect, which keeps fetch() calls predictable).
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const authed = await hasValidSession(req);

  // Logged-in farmers should never see the login/register screens again.
  if (AUTH_PAGES.includes(pathname)) {
    if (authed) {
      const next = req.nextUrl.searchParams.get("next");
      const target =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Protected page without a valid session → send to login and remember where
  // they were heading so we can bring them straight back after signing in.
  if (!authed) {
    const url = new URL("/login", req.url);
    const intended = pathname + search;
    if (intended && intended !== "/dashboard") {
      url.searchParams.set("next", intended);
    }
    const resp = NextResponse.redirect(url);
    resp.cookies.delete(COOKIE);
    return resp;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_next/data|favicon.ico|manifest.json|sw.js|offline.html|icon.svg|icons|robots.txt|sitemap.xml).*)",
  ],
};

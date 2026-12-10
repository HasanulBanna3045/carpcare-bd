"use client";

/**
 * Shared client helpers for the login / register screens.
 *
 * `httpsHint` tells the server whether the *browser* is on HTTPS. The server
 * needs this to pick the right cookie attributes: on HTTPS we use
 * `SameSite=None; Secure` so the session also survives inside a cross-site
 * iframe, otherwise `SameSite=Lax` for plain-HTTP local development.
 * Proxy headers are unreliable for this, but the browser always knows.
 */
export function httpsHint(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "https:";
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  data?: any;
}

async function postAuth(url: string, payload: Record<string, unknown>): Promise<AuthResult> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ ...payload, httpsHint: httpsHint() }),
    });

    let data: any = null;
    try {
      data = await res.json();
    } catch {
      return {
        ok: false,
        error: "সার্ভারের উত্তর বোঝা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।",
      };
    }

    if (!res.ok) {
      return { ok: false, error: data?.error || "অনুরোধটি সফল হয়নি" };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।",
    };
  }
}

export async function login(
  identifier: string,
  password: string,
  opts: { allowOffline?: boolean } = {}
): Promise<AuthResult> {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const hint = httpsHint();

  if (!offline) {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ identifier: identifier.trim(), password, httpsHint: hint }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        return { ok: false, error: (data?.error as string) || "লগইন করা যায়নি" };
      }
      // Keep an offline credential verifier on this device for future logins.
      try {
        const { saveOfflineVerifier, saveOfflineSession } = await import("@/lib/offline-auth");
        const uid = (data?.user as { id?: string } | undefined)?.id as string | undefined;
        const mobile = (data?.user as { mobile?: string | null } | undefined)?.mobile ?? null;
        const email = (data?.user as { email?: string | null } | undefined)?.email ?? null;
        if (uid) {
          await saveOfflineVerifier(uid, password);
          await saveOfflineSession({ userId: uid, mobile, email });
          localStorage.setItem("ccbd_last_user", uid);
        }
      } catch { /* offline verifier is optional */ }
      return { ok: true, data };
    } catch {
      // Fall through to offline verification below, as the connection may have
      // dropped mid-request.
    }
  }

  if (!opts.allowOffline) {
    return {
      ok: false,
      error: "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।",
    };
  }

  const { offlineLogin } = await import("@/lib/offline-auth");
  const result = await offlineLogin(identifier, password);
  if (result.locked) {
    return {
      ok: false,
      error: `অনেকগুলো ভুল চেষ্টা হয়েছে। ${result.retryAfterSeconds} সেকেন্ড পরে আবার চেষ্টা করুন।`,
    };
  }
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.error ||
        "পাসওয়ার্ড মিলছে না, অথবা এই ফোনে আগে অনলাইন লগইন হয়নি। অ্যানলাইনে লগইন করুন।",
    };
  }

  return { ok: true, data: { offline: true, userId: result.userId } };
}

/** Register a new account (network only). */
export async function register(payload: Record<string, unknown>): Promise<AuthResult> {
  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ ...payload, httpsHint: httpsHint() }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, error: (data?.error as string) || "রেজিস্ট্রেশন ব্যর্থ হয়েছে" };
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "ইন্টারনেট সংযোগ নেই। রেজিস্ট্রেশন করতে সংযোগের প্রয়োজন।",
    };
  }
}

/**
 * Log out, then hard-navigate. A full page load (rather than a client-side
 * route change) guarantees the server re-reads the now-cleared cookie and
 * that no stale authenticated screen stays in the router cache.
 */
export async function logout() {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    /* Even if the network call fails we still leave the app. */
  }
  try {
    sessionStorage.clear();
    // Drop every cached dashboard payload so the next farmer who signs in on
    // this device can never see the previous farmer's numbers.
    const { clearAllOffline } = await import("@/lib/offline-db");
    await clearAllOffline();
    const uid = localStorage.getItem("ccbd_last_user") || "";
    if (uid) {
      try {
        const { clearOfflineVerifier } = await import("@/lib/offline-auth");
        await clearOfflineVerifier(uid);
      } catch { /* verifier cleanup is optional */ }
    }
    localStorage.removeItem("ccbd_last_user");
    localStorage.removeItem("ccbd_tasks_seen_at");
    localStorage.removeItem("ccbd_last_notified_at");
  } catch {
    /* storage may be unavailable */
  }
  window.location.replace("/login");
}

/** Safe internal redirect target (blocks open-redirects to other sites). */
export function safeNext(raw: string | null | undefined): string {
  if (!raw) return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

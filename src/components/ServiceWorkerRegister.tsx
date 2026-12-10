"use client";

import { useEffect } from "react";

/**
 * Registers the offline service worker.
 *
 * An older build shipped a worker that cached authenticated pages and API
 * responses, which could keep a farmer looking "logged out" after a correct
 * login. Those clients must be upgraded, so we:
 *   - fetch sw.js bypassing the HTTP cache (updateViaCache: "none"),
 *   - ask any waiting worker to activate immediately,
 *   - proactively delete caches left behind by the old versions,
 *   - pre-cache the screens needed offline once the farmer is signed in.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    /*
     * Deliberately NO automatic page reload when a new service worker takes
     * control.
     *
     * Reloading mid-session is hostile to a farmer who is halfway through a
     * form — their typing disappears. It also caused a real bug: the login
     * screen reloaded while credentials were being entered, so the sign-in
     * silently did nothing.
     *
     * The new worker controls the very next navigation anyway, and this app
     * navigates constantly, so the update still lands quickly and safely.
     */

    const register = async () => {
      try {
        // Remove caches created by superseded worker versions.
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith("carpcare") && !k.includes("-v4-"))
              .map((k) => caches.delete(k))
          );
        }

        const reg = await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });

        if (reg.waiting) reg.waiting.postMessage("SKIP_WAITING");

        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) {
              sw.postMessage("SKIP_WAITING");
            }
          });
        });

        reg.update().catch(() => {});

        // Pre-cache the screens a farmer may open with no signal.
        // `controller` is still null on the very first load, so wait for the
        // worker to be ready and message the active worker directly.
        const warm = async () => {
          if (!navigator.onLine) return;
          try {
            const ready = await navigator.serviceWorker.ready;
            (ready.active || navigator.serviceWorker.controller)?.postMessage(
              "WARM_SHELLS"
            );
          } catch {
            /* warming is best-effort */
          }
        };
        setTimeout(warm, 2000);
        // Re-warm when the connection comes back, in case the first try failed.
        window.addEventListener("online", warm);
      } catch {
        /* Offline support is optional — the app works without it. */
      }
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}

import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2] || "https://3000-ib6epi0sanlgjwl9z9whe.e2b.app";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const pass = m => console.log("  PASS  " + m);
try {
  // Simulate a returning user whose browser already has the SW installed,
  // then a DIFFERENT farmer signing in on the same device.
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => navigator.serviceWorker?.ready);
  await page.waitForTimeout(1500);
  const controlled = await page.evaluate(() => !!navigator.serviceWorker?.controller);
  assert.ok(controlled, "service worker should control the page");
  pass("service worker installs and controls the page");

  // No authenticated page or API response may sit in the cache.
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const urls = [];
    for (const n of names) {
      const c = await caches.open(n);
      for (const r of await c.keys()) urls.push(r.url);
    }
    return { names, urls };
  });
  const apiCached = cached.urls.filter(u => new URL(u).pathname.startsWith("/api/"));
  assert.deepEqual(apiCached, [], "API responses must never be cached: " + apiCached.join(", "));
  pass("no /api/* response is cached (per-user data stays out of the SW cache)");

  // Page shells MAY be cached (they are statically prerendered and contain no
  // farmer data) — but prove that by checking the stored HTML really is clean.
  const leaked = await page.evaluate(async () => {
    const names = await caches.keys();
    const hits = [];
    for (const n of names) {
      const c = await caches.open(n);
      for (const req of await c.keys()) {
        const p = new URL(req.url).pathname;
        if (p.startsWith("/_next/") || /\.(css|js|woff2?|png|svg|ico)$/.test(p)) continue;
        const res = await c.match(req);
        if (!res) continue;
        const text = await res.text();
        // demo farmer's real profile values must not be baked into the shell
        if (/আব্দুল করিম|01700000000|demo@carpcare\.bd|CCBD-/.test(text)) hits.push(p);
      }
    }
    return hits;
  });
  assert.deepEqual(leaked, [], "cached HTML contains farmer data: " + leaked.join(", "));
  pass("cached page shells contain no farmer data (safe to reuse offline)");
  assert.ok(!cached.names.includes("carpcare-v1"), "old poisoned cache must be gone");
  pass("legacy poisoned cache is purged");

  // Farmer A signs in
  await page.fill("#identifier","01700000000");
  await page.fill("#password","demo1234");
  await Promise.all([
    page.waitForURL(u=>!u.pathname.startsWith("/login"), {timeout:25000}),
    page.click('button[type="submit"]'),
  ]);
  await page.locator("text=সেবা সমূহ").waitFor({timeout:15000});
  pass("farmer A signs in with the service worker active");

  // Farmer A logs out; the next visitor must NOT inherit their session
  await page.getByRole("button", { name: "লগআউট" }).first().click();
  await Promise.all([
    page.waitForURL("**/login**", {timeout:20000}),
    page.getByRole("button", { name: "হ্যাঁ, লগআউট" }).click(),
  ]);
  const me = await page.evaluate(async () => {
    const r = await fetch("/api/auth/me", { credentials: "same-origin" });
    return r.status;
  });
  assert.equal(me, 401, "/api/auth/me must be 401 after logout (not a cached 200)");
  pass("after logout the API reports signed-out (no stale cached session)");

  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  assert.ok(page.url().includes("/login"), "dashboard must not be served from cache");
  pass("dashboard is not served from cache after logout");

  await ctx.close();
  console.log("\nService-worker safety checks passed.");
} catch (e) {
  console.error("FAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

/**
 * CarpCare BD — login / logout / navigation regression suite.
 * Run against a live server:  node tests/auth-flow.mjs [baseURL]
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = process.argv[2] || process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const DEMO = { id: "01700000000", pw: "demo1234" };

const pass = (m) => console.log(`  PASS  ${m}`);
let browser;
const errors = [];

async function newCtx() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()} :: ${e.message}`));
  return { ctx, page };
}

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#identifier", DEMO.id);
  await page.fill("#password", DEMO.pw);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 25000 }),
    page.click('button[type="submit"]'),
  ]);
}

try {
  browser = await chromium.launch({ args: ["--no-sandbox"] });

  /* ---------- 1. login ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    assert.match(new URL(page.url()).pathname, /^\/(dashboard|profile-setup)$/);
    const c = (await ctx.cookies()).find((x) => x.name === "carpcare_session");
    assert.ok(c, "session cookie must be set");
    assert.equal(c.httpOnly, true, "cookie must be HttpOnly");
    pass("login succeeds and sets an HttpOnly session cookie");
    await ctx.close();
  }

  /* ---------- 2. session survives reload + direct deep link ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.ok(!page.url().includes("/login"), "must stay logged in after reload");

    await page.goto(`${BASE}/water-quality`, { waitUntil: "domcontentloaded" });
    assert.ok(page.url().includes("/water-quality"), "deep link must work while authed");
    pass("session persists across reload and deep links");
    await ctx.close();
  }

  /* ---------- 3. wrong password shows inline Bangla error (no crash) ---------- */
  {
    const { ctx, page } = await newCtx();
    await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
    await page.fill("#identifier", DEMO.id);
    await page.fill("#password", "totally-wrong");
    await page.click('button[type="submit"]');
    const alertBox = page.locator('form [role="alert"], .card [role="alert"]').first();
    await alertBox.waitFor({ timeout: 15000 });
    assert.match(await alertBox.innerText(), /ভুল|পাসওয়ার্ড/);
    assert.ok(page.url().includes("/login"), "must stay on the login page");
    pass("wrong password shows an inline error and stays on /login");
    await ctx.close();
  }

  /* ---------- 4. empty submit is validated client-side ---------- */
  {
    const { ctx, page } = await newCtx();
    await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
    await page.click('button[type="submit"]');
    await page.locator('form [role="alert"], .card [role="alert"]').first().waitFor({ timeout: 8000 });
    pass("empty form shows a validation message");
    await ctx.close();
  }

  /* ---------- 5. protected route redirects and returns via ?next ---------- */
  {
    const { ctx, page } = await newCtx();
    await page.goto(`${BASE}/economic`, { waitUntil: "domcontentloaded" });
    assert.ok(page.url().includes("/login"), "unauthed user must land on /login");
    assert.ok(page.url().includes("next="), "original destination must be remembered");

    await page.fill("#identifier", DEMO.id);
    await page.fill("#password", DEMO.pw);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 25000 }),
      page.click('button[type="submit"]'),
    ]);
    assert.ok(page.url().includes("/economic"), "must return to the intended page");
    pass("protected route redirect + ?next return works");
    await ctx.close();
  }

  /* ---------- 6. authed user cannot see /login or /register ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
    assert.ok(page.url().includes("/dashboard"), "/login must bounce to /dashboard");
    await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
    assert.ok(page.url().includes("/dashboard"), "/register must bounce to /dashboard");
    pass("logged-in farmer is kept out of the auth screens");
    await ctx.close();
  }

  /* ---------- 7. logout from the sidebar ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "লগআউট" }).first().click();
    await page.getByRole("alertdialog").waitFor({ timeout: 8000 });
    await Promise.all([
      page.waitForURL("**/login**", { timeout: 25000 }),
      page.getByRole("button", { name: "হ্যাঁ, লগআউট" }).click(),
    ]);

    const c = (await ctx.cookies()).find(
      (x) => x.name === "carpcare_session" && x.value
    );
    assert.ok(!c, "session cookie must be cleared after logout");

    // Back button must not reveal the authenticated dashboard
    await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
    assert.ok(page.url().includes("/login"), "dashboard must be protected after logout");
    pass("logout clears the session and blocks protected pages afterwards");
    await ctx.close();
  }

  /* ---------- 8. logout cancel keeps you signed in ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "লগআউট" }).first().click();
    await page.getByRole("alertdialog").waitFor({ timeout: 8000 });
    await page.getByRole("button", { name: "থাক" }).click();
    await page.waitForTimeout(600);
    assert.ok(!page.url().includes("/login"), "cancelling must keep the session");
    pass("cancelling the logout dialog keeps the farmer signed in");
    await ctx.close();
  }

  /* ---------- 9. every main page renders while authed ---------- */
  {
    const { ctx, page } = await newCtx();
    await login(page);
    const routes = [
      "/dashboard", "/my-farm", "/disease", "/water-quality", "/scanner",
      "/learning", "/economic", "/biosecurity", "/weather", "/helpline",
      "/emergency", "/notepad", "/voice-guidance", "/settings",
    ];
    for (const r of routes) {
      const res = await page.goto(BASE + r, { waitUntil: "domcontentloaded" });
      assert.equal(res.status(), 200, `${r} should return 200`);
      assert.ok(!page.url().includes("/login"), `${r} must not bounce to login`);
    }
    pass(`all ${routes.length} main pages render while signed in`);
    await ctx.close();
  }

  /* ---------- 10. mobile drawer + logout ---------- */
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`mobile :: ${e.message}`));
    await login(page);
    await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });

    // On phones the full menu is reached through the bottom bar's "More".
    await page.locator("nav.bottom-nav button").click();
    await page.getByRole("dialog", { name: "মেনু" }).waitFor({ timeout: 8000 });
    await page
      .getByRole("dialog", { name: "মেনু" })
      .getByRole("button", { name: "লগআউট" })
      .click();
    await Promise.all([
      page.waitForURL("**/login**", { timeout: 25000 }),
      page.getByRole("button", { name: "হ্যাঁ, লগআউট" }).click(),
    ]);
    pass("mobile drawer opens and logout works on a phone-sized screen");
    await ctx.close();
  }

  /* ---------- 11. cross-site IFRAME login (the SameSite trap) ---------- */
  if (BASE.startsWith("https://")) {
    const { ctx, page } = await newCtx();
    await page.route("https://embed-host.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<html><body style="margin:0"><iframe src="${BASE}/login" style="width:100%;height:900px;border:0"></iframe></body></html>`,
      })
    );
    await page.goto("https://embed-host.test/", { waitUntil: "domcontentloaded" });
    const frame = page.frameLocator("iframe");
    await frame.locator("#identifier").fill(DEMO.id);
    await frame.locator("#password").fill(DEMO.pw);
    await frame.locator('button[type="submit"]').click();
    await frame.locator("text=সেবা সমূহ").waitFor({ timeout: 25000 });
    pass("login works inside a cross-site iframe (SameSite=None honoured)");
    await ctx.close();
  } else {
    console.log("  SKIP  iframe test (needs an https:// base URL)");
  }

  if (errors.length) {
    console.log("\nUncaught page errors:");
    errors.forEach((e) => console.log("   - " + e));
    throw new Error(`${errors.length} uncaught page error(s)`);
  }
  console.log("\nAll auth-flow checks passed.");
} catch (err) {
  console.error("\nFAILED:", err.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
}

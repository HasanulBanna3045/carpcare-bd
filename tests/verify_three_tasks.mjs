import assert from "node:assert/strict";
import { chromium } from "playwright";

const B = process.argv[2] || "https://3000-iezep9jcmtsszlreqexxr.e2b.app";
const pass = (m) => console.log("  PASS  " + m);

const browser = await chromium.launch({ args: ["--no-sandbox"] });

try {
  // Mobile phone viewport (390 x 844)
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();

  // Login
  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#identifier", "01700000000");
  await page.fill("#password", "demo1234");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login")),
    page.click('button[type="submit"]'),
  ]);
  // Wait for dashboard to finish loading
  await page.locator("text=/খামারের অবস্থা|Farm Status/").waitFor({ timeout: 25000 });
  await page.waitForTimeout(1000);

  /* ============================================================== */
  /* 1. VERIFY TASK 1: Survey Banner & Data COMPLETELY REMOVED      */
  /* ============================================================== */
  const dashBody = await page.locator("main").innerText();
  assert.ok(!dashBody.includes("সমীক্ষা"), "Survey still present on dashboard!");
  assert.ok(!dashBody.includes("Q41 - Q46"), "Q41 - Q46 still present on dashboard!");
  assert.ok(!dashBody.includes("বিগত বছরের কার্প উৎপাদন"), "Survey description still present on dashboard!");
  assert.equal(await page.locator('a[href="/survey"]').count(), 0, "Link to /survey still present on dashboard!");
  pass("Task 1: Survey banner and survey tile COMPLETELY REMOVED from dashboard");

  /* ============================================================== */
  /* 2. VERIFY TASK 2: Mobile Calendar display                      */
  /* ============================================================== */
  // Click on date / calendar badge on dashboard (works in both Bangla and English)
  const calBadge = page.locator("button").filter({ hasText: /Calendar|ক্যালেন্ডার|বঙ্গাব্দ|BS/ }).first();
  await calBadge.click();
  await page.waitForTimeout(800);

  const modal = page.locator('div[role="dialog"]');
  assert.ok(await modal.isVisible(), "Calendar modal did not open");

  // Check Month navigation is visible
  const monthNav = modal.locator("text=/অক্টোবর|October/");
  assert.ok(await monthNav.count() > 0, "Month title missing");

  // Check Day of week headers are visible
  const dowHeader = modal.locator("text=/রবি|Sun/");
  assert.ok(await dowHeader.count() > 0, "Day of week header missing");

  // Check no clipped ellipses (e.g. "৭..." or "১...")
  const modalText = await modal.innerText();
  assert.ok(!modalText.includes("৭..."), "Found clipped text '৭...' in calendar modal!");
  assert.ok(!modalText.includes("১..."), "Found clipped text '১...' in calendar modal!");
  pass("Task 2: No clipped text ('৭...' or '১...') in mobile calendar");

  // Take screenshot of mobile calendar
  await page.screenshot({ path: "/tmp/mobile-calendar-fixed.png" });
  pass("Task 2: Mobile calendar screenshot captured at /tmp/mobile-calendar-fixed.png");

  // Close calendar modal
  await modal.locator("button.btn-primary").click();
  await page.waitForTimeout(500);

  /* ============================================================== */
  /* 3. VERIFY TASK 3: Govt Information in More Section             */
  /* ============================================================== */
  // On Dashboard, big 8-card official resources must be gone
  const dashAfter = await page.locator("main").innerText();
  assert.ok(!dashAfter.includes("BSMIS — মৎস্য তথ্য ব্যবস্থাপনা সিস্টেম"), "Govt portals still taking up space on dashboard!");
  pass("Task 3: Govt. portals removed from main dashboard page");

  // In mobile bottom nav, click "আরও" (More) to open drawer
  await page.locator("nav.bottom-nav button").click();
  await page.waitForTimeout(600);

  const drawer = page.locator('aside[role="dialog"]');
  assert.ok(await drawer.isVisible(), "More drawer menu did not open");

  const drawerText = await drawer.innerText();
  assert.ok(
    drawerText.includes("সরকারি তথ্য ও সেবা") || drawerText.includes("Government Information"),
    "Govt. resources missing in More drawer menu!"
  );
  pass("Task 3: 'সরকারি তথ্য ও সেবা' (Govt. Resources) present in More menu drawer");

  // Click on Govt resources in drawer
  await drawer.locator('a[href="/gov-resources"]').click();
  await page.waitForURL("**/gov-resources");
  await page.waitForTimeout(1000);

  const govPageText = await page.locator("main").innerText();
  assert.ok(
    govPageText.includes("সরকারি তথ্য ও সেবা") || govPageText.includes("Government Information"),
    "Gov resources page header missing"
  );
  assert.ok(govPageText.includes("DoF"), "DoF missing on gov resources page");
  assert.ok(govPageText.includes("BSMIS"), "BSMIS missing on gov resources page");
  assert.ok(govPageText.includes("BFRI"), "BFRI missing on gov resources page");
  pass("Task 3: Dedicated Government Information page renders all official portals");

  await page.screenshot({ path: "/tmp/gov-resources-mobile.png" });
  await ctx.close();
  console.log("\nALL 3 TASKS VERIFIED AND PASSING 100%!");
} catch (err) {
  console.error("TEST FAILED:", err.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

/**
 * Realistic offline test: a farmer's phone, the app fully closed and
 * reopened with no signal, then recording data and reconnecting.
 *
 * Uses a persistent browser profile so IndexedDB / cache / cookies survive
 * the restart, exactly as they would on a real device.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

const B = process.argv[2];
const DIR = "/tmp/pw-farmer-phone";
const pass = (m) => console.log("  PASS  " + m);

const opts = {
  headless: true,
  args: ["--no-sandbox"],
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

fs.rmSync(DIR, { recursive: true, force: true });
let ctx, page;

async function open(offline = false) {
  ctx = await chromium.launchPersistentContext(DIR, { ...opts, offline });
  page = ctx.pages()[0] || (await ctx.newPage());
  return page;
}

/** IndexedDB is only reachable from a real page origin, so make sure we are
 *  on one before querying the outbox. */
async function outboxCount() {
  if (!page.url().startsWith("http")) {
    await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" }).catch(() => {});
    await page.waitForTimeout(1200);
  }
  return page.evaluate(() => new Promise((res) => {
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; res(v); } };
    setTimeout(() => done(-1), 5000);
    try {
      const r = indexedDB.open("carpcare-offline");
      r.onsuccess = () => {
        try {
          const t = r.result.transaction("outbox", "readonly").objectStore("outbox").getAll();
          t.onsuccess = () => done(t.result.length);
          t.onerror = () => done(-1);
        } catch { done(-1); }
      };
      r.onerror = () => done(-1);
    } catch { done(-1); }
  }));
}

try {
  /* ---------- 1. first run, online ---------- */
  await open(false);
  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#identifier", "01700000000");
  await page.fill("#password", "demo1234");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);
  await page.locator("text=খামারের অবস্থা").waitFor({ timeout: 25000 });
  await page.waitForTimeout(9000); // shells + data prefetch
  pass("signed in online; app prepared itself for offline use");

  await ctx.close();

  /* ---------- 2. reopen with NO network ---------- */
  await open(true);
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));

  // every screen must open
  const screens = [
    ["/dashboard", "খামারের অবস্থা"],
    ["/my-farm", "আমার খামার"],
    ["/water-quality", "পানির গুণমান"],
    ["/disease", "রোগ"],
    ["/biosecurity", "বায়োসিকিউরিটি"],
    ["/economic", "আর্থিক"],
    ["/learning", "শিক্ষা"],
    ["/emergency", "জরুরি"],
    ["/helpline", "হেল্প"],
    ["/notepad", "নোটপ্যাড"],
    ["/settings", "সেটিংস"],
  ];
  for (const [route, expect] of screens) {
    await page.goto(B + route, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(1400);
    const t = await page.locator("body").innerText();
    assert.ok(!/can.t be reached|ERR_INTERNET|couldn.t load/i.test(t), `${route}: failed to open offline`);
    assert.ok(t.includes(expect), `${route}: expected "${expect}"`);
    assert.ok(!page.url().includes("/login"), `${route}: wrongly bounced to login`);
  }
  pass(`all ${screens.length} screens open offline after an app restart`);

  /* ---------- 3. the farmer's OWN data must be there ---------- */
  await page.goto(`${B}/my-farm`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const farmTxt = await page.locator("body").innerText();
  assert.ok(!/এখনো কোনো খামার/.test(farmTxt), "my-farm wrongly shows the empty state offline");
  assert.ok(/পুকুর/.test(farmTxt), "pond list missing offline");
  pass("farm and pond data visible offline (not an empty screen)");

  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const dash = await page.locator("body").innerText();
  assert.ok(/ইন্টারনেট নেই/.test(dash), "no offline notice on the dashboard");
  assert.ok(/স্কোর|খামারের অবস্থা/.test(dash), "dashboard summary missing offline");
  pass("dashboard shows the saved summary plus a clear offline notice");

  /* ---------- 4. record water quality OFFLINE ---------- */
  await page.goto(`${B}/water-quality`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);

  const pondOpts = await page.locator("select option").count();
  assert.ok(pondOpts > 0, "no pond available to record against offline");

  await page.getByRole("button", { name: /নতুন রেকর্ড|রেকর্ড যোগ|যোগ করুন/ }).first().click();
  await page.waitForTimeout(900);

  // A farmer without meters uses the qualitative dropdowns.
  const selects = page.locator("form select, .card select");
  const n = await selects.count();
  let filled = 0;
  for (let i = 0; i < n && filled < 3; i++) {
    if ((await selects.nth(i).locator("option").count()) > 1) {
      await selects.nth(i).selectOption({ index: 1 }).catch(() => {});
      filled++;
    }
  }
  await page.getByRole("button", { name: /সংরক্ষণ/ }).first().click();
  await page.waitForTimeout(2500);

  let t = await page.locator("body").innerText();
  assert.ok(/ফোনে জমা|জমা হলো|পাঠানো বাকি|অফলাইনে চলছে/.test(t),
    "no confirmation that the offline record was saved");
  pass("water-quality record saved while completely offline");

  /* ---------- 5. record biosecurity OFFLINE ---------- */
  await page.goto(`${B}/biosecurity`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const done = page.getByRole("button", { name: /হয়েছে/ });
  if (await done.count()) await done.first().click();
  await page.getByRole("button", { name: /চেকলিস্ট সংরক্ষণ/ }).first().click();
  await page.waitForTimeout(2500);
  t = await page.locator("body").innerText();
  assert.ok(/ফোনে জমা|জমা হলো|সংরক্ষণ হয়েছে|পাঠানো বাকি/.test(t), "biosecurity offline save failed");
  pass("biosecurity checklist saved while offline");

  /* ---------- 6. survives another restart while still offline ---------- */
  const before = await outboxCount();
  assert.ok(before >= 2, `expected queued records, found ${before}`);

  await ctx.close();
  await open(true);
  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForTimeout(1500);
  const after = await outboxCount();
  assert.equal(after, before, "queued records lost after restarting the app offline");
  pass(`${after} unsent records survived closing and reopening the app offline`);

  /* ---------- 7. reconnect → automatic upload ---------- */
  await ctx.close();
  await open(false);
  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));

  await page.waitForFunction(() => new Promise((res) => {
    const r = indexedDB.open("carpcare-offline");
    r.onsuccess = () => {
      const t = r.result.transaction("outbox", "readonly").objectStore("outbox").getAll();
      t.onsuccess = () => res(t.result.length === 0);
      t.onerror = () => res(false);
    };
    r.onerror = () => res(false);
  }), null, { timeout: 45000 });
  pass("queued records uploaded automatically once back online");

  const synced = await page.evaluate(async () => {
    const r = await fetch("/api/overview", { credentials: "same-origin" });
    const d = await r.json();
    return d?.counts?.waterRecords30d ?? 0;
  });
  assert.ok(synced > 0, "server shows no water records after sync");
  pass(`server confirms the data arrived (${synced} water records)`);

  const real = errs.filter((e) => !/Failed to fetch|NetworkError|Load failed/i.test(e));
  assert.deepEqual(real, [], "uncaught JS errors: " + real.join(" | "));
  pass("no uncaught JavaScript errors throughout");

  await ctx.close();
  console.log("\nOffline behaviour verified end to end.");
} catch (e) {
  console.error("\nFAILED:", e.message);
  try { await page?.screenshot({ path: "/tmp/offline-fail.png" }); } catch {}
  process.exitCode = 1;
  try { await ctx?.close(); } catch {}
}

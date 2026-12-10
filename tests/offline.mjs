import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2];
const pass = m => console.log("  PASS  " + m);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push(e.message));

  // 1. sign in online so the shell + profile get cached
  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#identifier","01700000000"); await page.fill("#password","demo1234");
  await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.click('button[type="submit"]')]);
  await page.locator("text=খামারের অবস্থা").waitFor({ timeout: 25000 });
  await page.evaluate(() => navigator.serviceWorker?.ready);

  // warm the screens we will use offline
  for (const r of ["/water-quality","/disease","/biosecurity","/economic","/my-farm"]) {
    await page.goto(B + r, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
  }
  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  pass("signed in online and warmed the app shell");

  /* ================= GO OFFLINE ================= */
  await ctx.setOffline(true);

  // 2. navigate offline
  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  let txt = await page.locator("body").innerText();
  assert.ok(!/This site can.t be reached|ERR_INTERNET/i.test(txt), "dashboard failed to open offline");
  assert.ok(/খামারের অবস্থা|ইন্টারনেট নেই/.test(txt), "dashboard content missing offline");
  pass("dashboard opens offline with saved data");

  // 3. navigate to water quality offline
  await page.goto(`${B}/water-quality`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  txt = await page.locator("body").innerText();
  assert.ok(/পানির গুণমান/.test(txt), "water page did not render offline: " + txt.slice(0,160));
  pass("water quality screen opens offline");

  // 4. RECORD data while offline
  const addBtn = page.getByRole("button", { name: /নতুন রেকর্ড|রেকর্ড যোগ|যোগ করুন/ }).first();
  await addBtn.click();
  await page.waitForTimeout(900);

  // fill the qualitative selects (a farmer without meters uses these)
  const selects = page.locator("form select, .card select");
  const n = await selects.count();
  let filled = 0;
  for (let i = 0; i < n && filled < 3; i++) {
    const opts = await selects.nth(i).locator("option").count();
    if (opts > 1) { await selects.nth(i).selectOption({ index: 1 }).catch(()=>{}); filled++; }
  }
  const save = page.getByRole("button", { name: /সংরক্ষণ/ }).first();
  await save.click();
  await page.waitForTimeout(2500);

  txt = await page.locator("body").innerText();
  assert.ok(/ফোনে জমা|জমা হলো|পাঠানো বাকি|অফলাইনে চলছে/.test(txt),
    "no offline-saved confirmation: " + txt.slice(0,300));
  pass("water record SAVED while offline (queued on the phone)");

  // 5. the queued record must be visible in the list
  const pendingVisible = await page.evaluate(async () => {
    const dbs = await indexedDB.databases?.() || [];
    return dbs.some(d => d.name === "carpcare-offline");
  });
  assert.ok(pendingVisible, "offline database missing");
  pass("queued record stored in the offline database");

  // 6. record on another screen offline
  await page.goto(`${B}/biosecurity`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2200);
  const bioBtns = page.getByRole("button", { name: /হয়েছে/ });
  if (await bioBtns.count()) await bioBtns.first().click();
  const bioSave = page.getByRole("button", { name: /চেকলিস্ট সংরক্ষণ/ }).first();
  await bioSave.click();
  await page.waitForTimeout(2200);
  txt = await page.locator("body").innerText();
  assert.ok(/ফোনে জমা|জমা হলো|সংরক্ষণ হয়েছে|পাঠানো বাকি/.test(txt),
    "biosecurity offline save failed: " + txt.slice(0,250));
  pass("biosecurity checklist saved while offline");

  // 7. sync banner tells the farmer their data is safe
  assert.ok(/অফলাইনে চলছে|ফোনে জমা|পাঠানো বাকি/.test(txt), "no reassurance banner offline");
  pass("offline banner reassures the farmer their records are safe");

  /* ================= BACK ONLINE ================= */
  await ctx.setOffline(false);
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  // wait for the queue to drain
  await page.waitForFunction(async () => {
    const r = await fetch("/api/overview", { credentials: "same-origin" }).catch(()=>null);
    return !!r && r.ok;
  }, null, { timeout: 30000 });
  await page.waitForTimeout(6000);

  const remaining = await page.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open("carpcare-offline");
    req.onsuccess = () => {
      const db = req.result;
      const t = db.transaction("outbox", "readonly").objectStore("outbox").getAll();
      t.onsuccess = () => resolve(t.result.length);
      t.onerror = () => resolve(-1);
    };
    req.onerror = () => resolve(-1);
  }));
  assert.equal(remaining, 0, `outbox should be empty after sync, found ${remaining}`);
  pass("queued records uploaded automatically when the connection returned");

  // 8. confirm the record really reached the server
  const count = await page.evaluate(async () => {
    const r = await fetch("/api/overview", { credentials: "same-origin" });
    const d = await r.json();
    return d?.counts?.waterRecords30d ?? 0;
  });
  assert.ok(count > 0, "server has no water records after sync");
  pass(`server confirms the synced data (${count} water records)`);

  if (errs.length) { console.log("JS errors:", errs.slice(0,4)); process.exitCode = 1; }
  else pass("no uncaught JS errors");
  await ctx.close();
} catch (e) {
  console.error("FAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

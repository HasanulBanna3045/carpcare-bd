import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2];
const pass = m => console.log("  PASS  " + m);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  // Persistent profile = the same phone across app restarts
  const ctx = await browser.newContext({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true,
  });
  let page = await ctx.newPage();

  await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
  await page.fill("#identifier","01700000000"); await page.fill("#password","demo1234");
  await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.click('button[type="submit"]')]);
  await page.locator("text=খামারের অবস্থা").waitFor({ timeout:25000 });
  await page.evaluate(() => navigator.serviceWorker?.ready);
  // allow WARM_SHELLS to run
  await page.waitForTimeout(7000);
  pass("signed in; app shells warmed in the background");

  // "Close the app"
  await page.close();

  // Reopen with NO network at all
  await ctx.setOffline(true);
  page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push(e.message));

  const routes = [
    ["/dashboard","খামারের অবস্থা"],
    ["/water-quality","পানির গুণমান"],
    ["/disease","রোগ"],
    ["/biosecurity","বায়োসিকিউরিটি"],
    ["/economic","আর্থিক"],
    ["/learning","শিক্ষা"],
    ["/emergency","জরুরি"],
    ["/helpline","হেল্প"],
    ["/notepad","নোটপ্যাড"],
  ];
  for (const [route, expect] of routes) {
    await page.goto(B + route, { waitUntil:"domcontentloaded" });
    await page.waitForTimeout(1500);
    const txt = await page.locator("body").innerText();
    assert.ok(!/can.t be reached|ERR_INTERNET|ERR_FAILED/i.test(txt),
      `${route}: browser error page offline`);
    assert.ok(txt.includes(expect),
      `${route}: expected "${expect}", got: ${txt.slice(0,120)}`);
  }
  pass(`all ${routes.length} screens open after a cold start with no internet`);

  // Farmer must not be bounced to login while offline
  await page.goto(`${B}/dashboard`, { waitUntil:"domcontentloaded" });
  await page.waitForTimeout(2000);
  assert.ok(!page.url().includes("/login"), "offline user was wrongly sent to login");
  pass("offline farmer stays signed in (not kicked to the login screen)");

  const txt = await page.locator("body").innerText();
  assert.ok(/ইন্টারনেট নেই/.test(txt), "no offline notice shown");
  pass("clear Bangla offline notice is shown");

  if (errs.length) { console.log("JS errors:", errs.slice(0,3)); process.exitCode = 1; }
  else pass("no uncaught JS errors offline");
  await ctx.close();
} catch(e) {
  console.error("FAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

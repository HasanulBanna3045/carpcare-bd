import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2];
const pass = m => console.log("  PASS  " + m);
const browser = await chromium.launch({ args:["--no-sandbox"] });
try {
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  const page = await ctx.newPage();
  // Start from a clean slate: the language choice is remembered per device.
  await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
  await page.evaluate(() => localStorage.removeItem("ccbd_lang"));
  const errs = []; page.on("pageerror", e => errs.push(e.message));

  await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
  await page.fill("#identifier","01700000000"); await page.fill("#password","demo1234");
  await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.click('button[type="submit"]')]);
  await page.waitForFunction(
    () => /খামারের অবস্থা|Farm Status/.test(document.body.innerText),
    null, { timeout: 25000 }
  );
  // Force a known starting language so the assertions below are deterministic.
  await page.goto(`${B}/settings`, { waitUntil:"domcontentloaded" });
  await page.waitForTimeout(1800);
  await page.getByRole("button", { name:"বাংলা", exact:true }).click();
  await page.waitForTimeout(1200);
  await page.goto(`${B}/dashboard`, { waitUntil:"domcontentloaded" });
  await page.locator("text=খামারের অবস্থা").waitFor({ timeout:25000 });
  pass("logged in; dashboard shows Bangla");

  /* ---------- bottom navigation ---------- */
  const nav = page.locator("nav.bottom-nav");
  await nav.waitFor({ timeout:8000 });
  const items = await nav.locator("a, button").count();
  assert.equal(items, 5, `expected 5 bottom-nav items, found ${items}`);
  pass("bottom navigation shows 5 items on a phone");

  // must not cover page content
  const navBox = await nav.boundingBox();
  const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(docOverflow <= 1, `horizontal overflow ${docOverflow}px`);
  assert.ok(navBox.y + navBox.height <= 845, "bottom nav sits off-screen");
  pass("bottom nav fits the screen with no horizontal overflow");

  // labels readable, not clipped
  const clipped = await nav.evaluate(el => {
    const bad = [];
    el.querySelectorAll(".bottom-nav-label").forEach(n => {
      if (n.scrollWidth > n.clientWidth + 1) bad.push(n.textContent.trim());
    });
    return bad;
  });
  assert.deepEqual(clipped, [], "clipped bottom-nav labels: " + clipped.join(", "));
  pass("all bottom-nav labels display fully");

  // tapping navigates
  await nav.locator("a").nth(2).click();
  await page.waitForTimeout(1800);
  assert.ok(page.url().includes("/water-quality"), "bottom nav did not navigate: " + page.url());
  pass("tapping a bottom-nav item navigates correctly");

  // active state reflects the page
  const activeCount = await page.locator("nav.bottom-nav .active").count();
  assert.equal(activeCount, 1, `expected 1 active item, got ${activeCount}`);
  pass("current screen is highlighted in the bottom nav");

  // the 5th item opens the full menu
  await page.locator("nav.bottom-nav button").click();
  await page.getByRole("dialog").first().waitFor({ timeout:8000 });
  pass('"More" opens the full menu drawer');
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);

  /* ---------- language switching ---------- */
  await page.goto(`${B}/settings`, { waitUntil:"domcontentloaded" });
  await page.waitForTimeout(2200);
  let body = await page.locator("main").innerText();
  assert.ok(body.includes("সেটিংস"), "settings not in Bangla initially");

  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.waitForTimeout(1500);

  body = await page.locator("main").innerText();
  assert.ok(/Settings/i.test(body), "settings page did not switch to English: " + body.slice(0,120));
  assert.ok(!body.includes("অ্যাপ সেটিংস"), "Bangla text still present after switching");
  pass("switching to English changes the interface immediately");

  // sidebar/menu labels follow too
  const navText = await page.locator("nav.bottom-nav").innerText();
  assert.ok(/Dashboard|My Farm|Water/i.test(navText), "bottom nav still Bangla: " + navText);
  pass("navigation labels switch to English as well");

  // persists across navigation and reload
  await page.goto(`${B}/dashboard`, { waitUntil:"domcontentloaded" });
  await page.waitForTimeout(2200);
  body = await page.locator("main").innerText();
  assert.ok(/Farm Status|Today's Tasks|Services/i.test(body), "dashboard not English: " + body.slice(0,150));
  pass("dashboard renders in English after the switch");

  await page.reload({ waitUntil:"domcontentloaded" });
  await page.waitForTimeout(2500);
  body = await page.locator("main").innerText();
  assert.ok(/Farm Status|Services|Today's Tasks/i.test(body), "language lost after reload");
  pass("language choice survives a page reload");

  // and switch back
  await page.goto(`${B}/settings`, { waitUntil:"domcontentloaded" });
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: "বাংলা", exact: true }).click();
  await page.waitForTimeout(1500);
  body = await page.locator("main").innerText();
  assert.ok(body.includes("সেটিংস"), "did not switch back to Bangla");
  pass("switching back to Bangla works");

  const real = errs.filter(e => !/Failed to fetch|NetworkError/i.test(e));
  assert.deepEqual(real, [], "JS errors: " + real.join(" | "));
  pass("no uncaught JS errors");

  await page.screenshot({ path:"/tmp/bottomnav.png" });
  await ctx.close();
  console.log("\nLanguage + bottom navigation verified.");
} catch(e) {
  console.error("\nFAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

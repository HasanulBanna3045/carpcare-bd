import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2];
const pass = m => console.log("  PASS  " + m);
const browser = await chromium.launch({ args:["--no-sandbox"] });
const errs = [];

async function clean() {
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", e => errs.push(e.message));
  return { ctx, page };
}
async function waitForm(page) {
  // The login form must actually appear before typing (guards the blank-flash race).
  await page.locator("#identifier").waitFor({ state:"visible", timeout:15000 });
  await page.locator('button[type="submit"]').waitFor({ state:"visible", timeout:15000 });
}
try {
  // 1. form always appears (no blank page)
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    pass("login form renders (no blank page)");
    await ctx.close();
  }
  // 2. empty fields -> inline Bangla error, not a crash
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => /লিখুন|দিন/.test(document.body.innerText), null, { timeout:8000 });
    assert.ok(page.url().includes("/login"));
    pass("empty submit shows a Bangla message and stays on login");
    await ctx.close();
  }
  // 3. wrong password -> clear error, stays on login
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    await page.fill("#identifier","01700000000");
    await page.fill("#password","wrongpass");
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => /ভুল|পাসওয়ার্ড/.test(document.body.innerText), null, { timeout:15000 });
    assert.ok(page.url().includes("/login"), "wrong password should stay on login");
    pass("wrong password shows an error and stays on login");
    await ctx.close();
  }
  // 4. successful login reaches the dashboard
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    await page.fill("#identifier","01700000000");
    await page.fill("#password","demo1234");
    await page.click('button[type="submit"]');
    await page.waitForURL(u=>!u.pathname.startsWith("/login"), { timeout:30000 });
    await page.waitForFunction(() => /খামারের অবস্থা|Farm Status/.test(document.body.innerText), null, { timeout:20000 });
    const c = (await ctx.cookies()).find(x=>x.name==="carpcare_session");
    assert.ok(c?.httpOnly, "session cookie must be HttpOnly");
    pass("successful login reaches the dashboard with a session cookie");
    await ctx.close();
  }
  // 5. double-tap the button does not break anything
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    await page.fill("#identifier","01700000000");
    await page.fill("#password","demo1234");
    const btn = page.locator('button[type="submit"]');
    await Promise.all([
      page.waitForURL(u=>!u.pathname.startsWith("/login"), { timeout:30000 }),
      (async()=>{ await btn.click(); await btn.click().catch(()=>{}); })(),
    ]);
    await page.waitForFunction(() => /খামারের অবস্থা|Farm Status/.test(document.body.innerText), null, { timeout:20000 });
    pass("double-tapping login does not break the flow");
    await ctx.close();
  }
  // 6. mobile keyboard: hitting Enter on the password field submits
  {
    const { ctx, page } = await clean();
    await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
    await waitForm(page);
    await page.fill("#identifier","01700000000");
    await page.fill("#password","demo1234");
    await page.locator("#password").press("Enter");
    await page.waitForURL(u=>!u.pathname.startsWith("/login"), { timeout:30000 });
    pass("pressing Enter on the password field submits the form");
    await ctx.close();
  }

  const real = errs.filter(e=>!/Failed to fetch|NetworkError|Load failed/i.test(e));
  assert.deepEqual(real, [], "JS errors: "+real.join(" | "));
  pass("no uncaught JavaScript errors");
  console.log("\nAll login checks passed.");
} catch(e) {
  console.error("\nFAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

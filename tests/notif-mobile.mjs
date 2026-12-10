import assert from "node:assert/strict";
import { chromium } from "playwright";
const B = process.argv[2];
const pass = m => console.log("  PASS  " + m);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  for (const vp of [{w:360,h:740,n:"small phone"},{w:390,h:844,n:"phone"},{w:1366,h:900,n:"desktop"}]) {
    const ctx = await browser.newContext({ viewport:{width:vp.w,height:vp.h}, isMobile: vp.w<700, hasTouch: vp.w<700 });
    const page = await ctx.newPage();
    await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
    await page.fill("#identifier","01700000000"); await page.fill("#password","demo1234");
    await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.click('button[type="submit"]')]);
    await page.locator("text=খামারের অবস্থা").waitFor({ timeout: 25000 });

    await page.locator('button[aria-label^="নোটিফিকেশন"]').click();
    const panel = page.getByRole("dialog", { name: "আজকের করণীয়" });
    await panel.waitFor({ timeout: 8000 });
    await page.waitForTimeout(500);

    // panel must sit fully inside the viewport
    const box = await panel.boundingBox();
    assert.ok(box, "panel has no box");
    assert.ok(box.x >= -1, `${vp.n}: panel overflows left (x=${box.x})`);
    assert.ok(box.x + box.width <= vp.w + 1,
      `${vp.n}: panel overflows right (right=${Math.round(box.x+box.width)} > ${vp.w})`);

    // no text may be clipped horizontally
    const clipped = await panel.evaluate((el) => {
      const bad = [];
      el.querySelectorAll("span,div,a").forEach(n => {
        if (n.scrollWidth > n.clientWidth + 2 && n.clientWidth > 0) {
          bad.push((n.textContent||"").trim().slice(0,40));
        }
      });
      return bad;
    });
    assert.deepEqual(clipped, [], `${vp.n}: clipped text -> ${clipped.join(" | ")}`);

    // no horizontal page scroll introduced
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `${vp.n}: page scrolls horizontally by ${overflow}px`);

    pass(`${vp.n} (${vp.w}px): notification panel fits, no text cut off`);
    await page.screenshot({ path: `/tmp/notif-${vp.w}.png` });
    await ctx.close();
  }
} catch (e) {
  console.error("FAILED:", e.message);
  process.exitCode = 1;
} finally { await browser.close(); }

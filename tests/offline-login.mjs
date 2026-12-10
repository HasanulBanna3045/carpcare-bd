import { chromium } from "playwright";
import fs from "node:fs";
const B = process.argv[2];
const DIR = "/tmp/pw-offsec";
fs.rmSync(DIR, { recursive:true, force:true });
const opts = { headless:true, args:["--no-sandbox"], viewport:{width:390,height:844}, isMobile:true, hasTouch:true };

// 1) Sign in ONLINE to create the verifier
let ctx = await chromium.launchPersistentContext(DIR, opts);
let page = ctx.pages()[0] || await ctx.newPage();
await page.goto(`${B}/login`, { waitUntil:"domcontentloaded" });
await page.fill("#identifier","01700000000");
await page.fill("#password","demo1234");
await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.locator('button[type="submit"]').click()]);
await page.waitForTimeout(3000);
await ctx.close();

// 2) OFFLINE, wrong password must be rejected
ctx = await chromium.launchPersistentContext(DIR, { ...opts, offline:true });
page = ctx.pages()[0] || await ctx.newPage();
await page.goto(`${B}/login`, { waitUntil:"domcontentloaded", timeout:20000 });
await page.locator("#identifier").waitFor({state:"visible", timeout:15000});
await page.locator("#identifier").fill("01700000000");
await page.locator("#password").fill("WRONGPASS");
await page.locator('button[type="submit"]').click();
await page.waitForTimeout(4000);
const afterWrong = (await page.locator("body").innerText()).replace(/\n+/g," ");
const wrongError = (await page.locator('.alert-danger,[role="alert"]').allInnerTexts()).filter(Boolean);
console.log("wrong password:", wrongError.length ? "REJECTED -> "+wrongError[0].slice(0,80) : "ACCEPTED! BUG! url="+page.url());
if (page.url().includes("dashboard")) console.log("  BUG: let into dashboard with wrong password");
await ctx.close();

// 3) OFFLINE, correct password must let them in
ctx = await chromium.launchPersistentContext(DIR, { ...opts, offline:true });
page = ctx.pages()[0] || await ctx.newPage();
await page.goto(`${B}/login`, { waitUntil:"domcontentloaded", timeout:20000 });
await page.locator("#identifier").waitFor({state:"visible", timeout:15000});
await page.locator("#identifier").fill("01700000000");
await page.locator("#password").fill("demo1234");
await page.locator('button[type="submit"]').click();
await page.waitForTimeout(4000);
const inDash = page.url().includes("dashboard");
console.log("correct password:", inDash ? "LET IN (dashboard)" : "REJECTED -> "+page.url());
await ctx.close();

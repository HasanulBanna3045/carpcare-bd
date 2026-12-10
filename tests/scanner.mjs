import { chromium } from "playwright";
const B = process.argv[2] || "https://3000-ib6epi0sanlgjwl9z9whe.e2b.app";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await (await browser.newContext({viewport:{width:1280,height:900}})).newPage();
page.on("pageerror", e => console.log("JS ERROR:", e.message));
try {
  await page.goto(`${B}/login`,{waitUntil:"domcontentloaded"});
  await page.fill("#identifier","01700000000"); await page.fill("#password","demo1234");
  await Promise.all([page.waitForURL(u=>!u.pathname.startsWith("/login")), page.click('button[type="submit"]')]);

  await page.goto(`${B}/scanner`,{waitUntil:"domcontentloaded"});
  await page.setInputFiles('input[type="file"]', "/tmp/fish.jpg");
  await page.waitForTimeout(800);

  const btn = page.getByRole("button", { name: /বিশ্লেষণ|স্ক্যান/ }).first();
  await btn.click();
  // wait for a result heading or an error
  // Wait until the "analysing" spinner is gone AND a verdict/error is rendered.
  await page.waitForFunction(() => {
    const t = document.body.innerText;
    if (/বিশ্লেষণ করছে/.test(t)) return false;
    return /নিশ্চয়তা|সম্ভাব্য কারণ|করণীয়|স্পষ্ট ছবি দিন/.test(t);
  }, null, { timeout: 90000 });

  const body = await page.locator("main").innerText();
  console.log("  PASS  scanner returned a result in the UI");

  // Per user instruction, fish species prediction card is excluded to focus strictly on disease
  if (/সম্ভাব্য মাছ/.test(body)) throw new Error("fish species card should be excluded per user instruction");
  if (!/রোগ পর্যবেক্ষণ/.test(body)) throw new Error("disease observation card missing");
  console.log("  PASS  disease observation verified, fish species card correctly excluded");
  if (/সাধারণ পানির গুণমানজনিত সমস্যা বা ব্যাকটেরিয়াল সংক্রমণ/.test(body))
    throw new Error("fell back to generic offline advice instead of real analysis");
  console.log("  PASS  real AI analysis used (not the offline fallback)");
  console.log("  ---- shown to farmer ----");
  console.log(body.split("\n").filter(Boolean).slice(0,14).map(l=>"   "+l).join("\n"));

  // provider name must never be visible
  if (/gemini|openai|claude|google ai|anthropic/i.test(body))
    throw new Error("AI provider name leaked into the UI");
  console.log("  PASS  no AI provider name shown anywhere");
  await page.screenshot({ path: "/tmp/scanner.png" });
} catch (e) {
  console.error("FAILED:", e.message);
  await page.screenshot({ path: "/tmp/scanner-fail.png" }).catch(()=>{});
  process.exitCode = 1;
} finally { await browser.close(); }

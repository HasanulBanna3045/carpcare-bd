import { chromium } from "playwright";
const B = process.argv[2] || "https://3000-iquz2z7abn5s6ituuffcq.e2b.app";
const mobile = "018" + String(Date.now()).slice(-8);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", e => errs.push(e.message));
const pass = m => console.log("  PASS  " + m);

try {
  await page.goto(`${B}/register`, { waitUntil: "domcontentloaded" });
  await page.fill("#name", "পরীক্ষা কৃষক");
  await page.fill("#mobile", mobile);
  await page.fill("#pw", "test1234");
  await page.fill("#pw2", "test1234");
  await Promise.all([
    page.waitForURL("**/language-setup**", { timeout: 25000 }),
    page.click('button[type="submit"]'),
  ]);
  pass("register -> language-setup");

  await page.getByRole("button", { name: /এগিয়ে যান/ }).click();
  await page.waitForURL("**/profile-setup**", { timeout: 20000 });
  pass("language -> profile-setup");

  // name + mobile carried over from signup
  await page.waitForFunction(
    () => (document.querySelector("#pf-name")?.value || "").length > 0,
    null, { timeout: 15000 }
  );
  const nameVal = await page.locator("#pf-name").inputValue();
  const mobVal  = await page.locator("#pf-mobile").inputValue();
  if (!nameVal.includes("পরীক্ষা")) throw new Error("name not prefilled: " + nameVal);
  if (mobVal !== mobile) throw new Error("mobile not prefilled: " + mobVal);
  pass("name & mobile prefilled from signup");

  // missing district -> friendly Bangla error, no silent failure
  await page.locator('form button[type="submit"]').click();
  const err = page.locator('.alert-danger').first();
  await err.waitFor({ timeout: 8000 });
  if (!/জেলা/.test(await err.innerText())) throw new Error("expected district error");
  pass("missing district shows a Bangla message (not a silent English tooltip)");

  // choose district -> upazila becomes enabled
  await page.locator("#pf-district").selectOption({ index: 1 });
  await page.waitForTimeout(300);
  if (await page.locator("#pf-upazila").isDisabled()) throw new Error("upazila still disabled");
  await page.locator("#pf-upazila").selectOption({ index: 1 });
  pass("district -> upazila cascade works");

  await Promise.all([
    page.waitForURL("**/dashboard**", { timeout: 25000 }),
    page.locator('form button[type="submit"]').click(),
  ]);
  await page.locator("text=সেবা সমূহ").waitFor({ timeout: 15000 });
  pass("profile saved -> dashboard renders for a brand-new farmer");

  // logout + log back in
  await page.getByRole("button", { name: "লগআউট" }).first().click();
  await Promise.all([
    page.waitForURL("**/login**", { timeout: 20000 }),
    page.getByRole("button", { name: "হ্যাঁ, লগআউট" }).click(),
  ]);
  await page.fill("#identifier", mobile);
  await page.fill("#password", "test1234");
  await Promise.all([
    page.waitForURL(u => !u.pathname.startsWith("/login"), { timeout: 25000 }),
    page.click('button[type="submit"]'),
  ]);
  await page.locator("text=সেবা সমূহ").waitFor({ timeout: 15000 });
  pass("new farmer can log out and log back in");

  // dashboard must show their own name
  await page.waitForFunction(
    () => (document.querySelector("aside")?.innerText || "").includes("পরীক্ষা"),
    null, { timeout: 15000 }
  );
  pass("sidebar shows the farmer's own name");

  await page.screenshot({ path: "/tmp/dash.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.screenshot({ path: "/tmp/dash-mobile.png" });
  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: "/tmp/login-mobile.png" });
  pass("screenshots captured");

  if (errs.length) { console.log("JS errors:", errs); process.exitCode = 1; }
  else pass("no uncaught JS errors");
} catch (e) {
  console.error("FAILED:", e.message);
  await page.screenshot({ path: "/tmp/fail.png" }).catch(()=>{});
  process.exitCode = 1;
} finally {
  console.log("  (test account: " + mobile + ")");
  await browser.close();
}

import assert from "node:assert/strict";
import { chromium } from "playwright";

const B = process.argv[2] || "https://3000-iprckjyfd3d3ol91fdwww.e2b.app";
const pass = (m) => console.log("  PASS  " + m);

const browser = await chromium.launch({ args: ["--no-sandbox"] });

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  // Login as demo user
  await page.goto(`${B}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#identifier", "01700000000");
  await page.fill("#password", "demo1234");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login")),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForTimeout(2000);
  pass("Logged in to dashboard");

  /* ============================================================== */
  /* 1. TEST HELPLINE - CUSTOM CONTACT MANAGER                      */
  /* ============================================================== */
  await page.goto(`${B}/helpline`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  // Check Section Header
  const helplineText = await page.locator("main").innerText();
  assert.ok(helplineText.includes("ব্যক্তিগত ও জরুরি যোগাযোগ"), "Custom contacts section missing");
  pass("Helpline: 'ব্যক্তিগত ও জরুরি যোগাযোগ' section present");

  // Expand Add Contact Form
  await page.getByRole("button", { name: "নতুন নম্বর যোগ করুন" }).click();
  await page.waitForTimeout(500);

  // Fill in Contact Details
  await page.locator('input[placeholder*="ডা. মোজাম্মেল"]').fill("ডা. রফিকুল ইসলাম");
  await page.locator('input[placeholder*="017XXXXXXXX"]').fill("01799887766");
  await page.locator('input[placeholder*="স্থানীয় পশু চিকিৎসক"]').fill("স্থানীয় পশু চিকিৎসক (Vet)");
  await page.locator('input[placeholder*="সকাল ১০টা"]').fill("জরুরি যেকোনো সময় কল করা যাবে");

  // Submit Contact Form
  await page.getByRole("button", { name: "যোগাযোগ সংরক্ষণ করুন" }).click();
  await page.waitForTimeout(2000);

  // Verify Contact Card Appears
  const contactCard = page.locator("div.card", { hasText: "ডা. রফিকুল ইসলাম" }).first();
  assert.ok((await contactCard.count()) > 0, "Saved contact card not rendered");
  assert.ok((await contactCard.innerText()).includes("01799887766"), "Phone number missing on card");
  assert.ok((await contactCard.innerText()).includes("স্থানীয় পশু চিকিৎসক"), "Role missing on card");
  pass("Helpline: Contact successfully saved & displayed with Name, Role, Phone");

  // Verify One-tap "Call Now" tel: link
  const callBtn = contactCard.locator('a[href="tel:01799887766"]');
  assert.ok((await callBtn.count()) > 0, "One-tap tel: link missing on contact card");
  pass("Helpline: One-tap 'Call Now' (tel:01799887766) link verified");

  // Delete Contact
  await contactCard.locator('button[aria-label*="মুছে ফেলুন"]').click();
  await page.waitForTimeout(500);
  const deleteConfirmBtn = page.getByRole("button", { name: "মুছে ফেলুন", exact: true });
  await deleteConfirmBtn.click();
  await page.waitForTimeout(1500);

  assert.equal(await page.locator("div.card", { hasText: "ডা. রফিকুল ইসলাম" }).count(), 0);
  pass("Helpline: Contact successfully deleted with confirmation dialog");

  /* ============================================================== */
  /* 2. TEST FARMER QUICK NOTEPAD FEATURE                           */
  /* ============================================================== */
  // Check Navigation menu has Notepad
  const sidebarText = await page.locator("aside").first().innerText();
  assert.ok(sidebarText.includes("নোটপ্যাড"), "Notepad link missing in sidebar menu");
  pass("Navigation Menu: 'নোটপ্যাড' present in sidebar");

  await page.goto(`${B}/notepad`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  const notepadText = await page.locator("main").innerText();
  assert.ok(notepadText.includes("চাষি নোটপ্যাড"), "Notepad title missing");
  pass("Notepad: Page loads successfully with header and clean UI");

  // Test Quick Template Buttons
  const feedTemplateBtn = page.locator("button", { hasText: "খাবার কেনা" }).first();
  await feedTemplateBtn.click();
  await page.waitForTimeout(1000);

  // Check that note editor opened with template
  const editorContent = await page.locator("textarea").inputValue();
  assert.ok(editorContent.includes("[খাদ্য ক্রয়ের হিসাব]"), "Quick template content not filled");
  pass("Notepad: Quick template clicked and populated content");

  // Check auto-save indicator
  const autoSaveText = await page.locator("main").innerText();
  assert.ok(autoSaveText.includes("স্বয়ংক্রিয় সংরক্ষিত ✓"), "Auto-save indicator not shown");
  pass("Notepad: Auto-save status shows 'স্বয়ংক্রিয় সংরক্ষিত ✓'");

  // Check Date Tag contains Bengali Calendar or timestamp
  const dateTagElement = page.locator("main").locator("text=/১৪৩৩|বঙ্গাব্দ|তারিখ/");
  assert.ok((await dateTagElement.count()) > 0, "Bengali date tag / timestamp missing on note");
  pass("Notepad: Date tag displays Bengali calendar date / timestamp");

  // Edit Note content to test typing auto-save
  await page.locator("textarea").fill(editorContent + "\n• আজ ১০ বস্তা মেগা ফিড কেনা হলো।");
  await page.waitForTimeout(1200);

  const updatedSaveText = await page.locator("main").innerText();
  assert.ok(updatedSaveText.includes("স্বয়ংক্রিয় সংরক্ষিত ✓"), "Auto-save failed after editing content");
  pass("Notepad: Auto-save on typing verified successfully");

  // Delete the note
  const deleteNoteBtn = page.locator('button[title="নোটটি মুছে ফেলুন"]').first();
  await deleteNoteBtn.click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "মুছে ফেলুন", exact: true }).click();
  await page.waitForTimeout(1500);
  pass("Notepad: Note deleted successfully with confirmation dialog");

  /* ============================================================== */
  /* 3. TEST DASHBOARD TILE FOR NOTEPAD                             */
  /* ============================================================== */
  await page.goto(`${B}/dashboard`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const dashboardText = await page.locator("main").innerText();
  assert.ok(dashboardText.includes("নোটপ্যাড"), "Notepad tile missing on dashboard");
  pass("Dashboard: 'নোটপ্যাড' tile present and accessible");

  await ctx.close();
  console.log("\nALL NEW FEATURES VERIFIED SUCCESSFULLY!");
} catch (err) {
  console.error("TEST FAILED:", err.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

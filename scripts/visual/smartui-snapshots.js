/**
 * Local visual snapshot capture for SmartUI (TestMu AI / LambdaTest).
 *
 * Captures key routes (incl. auth-gated admin/trainer pages) at the SmartUI
 * viewports into `scripts/visual/shots/<name>@<w>x<h>.png`, then you can run:
 *
 *   npx smartui upload scripts/visual/shots
 *
 * (set LT_USERNAME / LT_ACCESS_KEY — or a SmartUI project token — first).
 * Requires the built app to be running at BASE_URL (default http://localhost:3100).
 */
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT_DIR = path.join(__dirname, "shots");

const ROUTES = [
  ["public-home", "/", null],
  ["public-services", "/services", null],
  ["public-care-team", "/care-team", null],
  ["public-events", "/events", null],
  ["public-store", "/store", null],
  ["public-about", "/about", null],
  ["public-book", "/book", null],
  ["public-mybookings", "/my-bookings", null],
  ["public-login", "/login", null],
  ["public-join", "/join", null],
  ["admin-overview", "/admin", "owner"],
  ["admin-bookings", "/admin/bookings", "owner"],
  ["admin-customers", "/admin/customers", "owner"],
  ["admin-offers", "/admin/offers", "owner"],
  ["admin-news", "/admin/news", "owner"],
  ["trainer-today", "/trainer", "trainer"],
  ["trainer-jobs", "/trainer/jobs", "trainer"],
  ["trainer-profile", "/trainer/profile", "trainer"],
];

const VIEWPORTS = [
  [390, 844],
  [768, 1024],
  [1440, 900],
];

async function login(page, role) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  if (role === "owner") {
    await page.fill("#login-email", "owner@jksportswellness.in");
    await page.fill("#login-password", "owner1234");
  } else {
    await page.fill("#login-email", "trainer1@demo");
    await page.fill("#login-password", "anything");
  }
  await page.click('button:has-text("Sign in")');
  await page.waitForTimeout(2500);
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let captured = 0;

  for (const [vpW, vpH] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vpW, height: vpH } });
    const page = await ctx.newPage();

    for (const [name, route, role] of ROUTES) {
      try {
        if (role) await login(page, role);
        await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(2500);
        // settle any spinners / timers before capture
        await page.waitForTimeout(800);
        const file = path.join(OUT_DIR, `${name}@${vpW}x${vpH}.png`);
        await page.screenshot({ path: file, fullPage: true });
        captured++;
        console.log("SHOT", name, `${vpW}x${vpH}`);
      } catch (e) {
        console.log("FAIL", name, `${vpW}x${vpH}`, String(e).slice(0, 120));
      }
    }
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${captured} screenshots → ${OUT_DIR}`);
  console.log("Upload with: npx smartui upload scripts/visual/shots");
})();

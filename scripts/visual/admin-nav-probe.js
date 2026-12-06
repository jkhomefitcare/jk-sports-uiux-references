const { chromium } = require("playwright-core");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = "http://localhost:3100";

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.fill("#login-email", "owner@jksportswellness.in");
  await page.fill("#login-password", "owner1234");
  await page.click('button:has-text("Sign in")');
  await page.waitForTimeout(2500);
  await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3000);

  const m = await page.evaluate(() => {
    const navs = Array.from(document.querySelectorAll("nav")).map((n) => {
      const r = n.getBoundingClientRect();
      return {
        cls: String(n.className).slice(0, 90),
        clientWidth: n.clientWidth,
        scrollWidth: n.scrollWidth,
        left: Math.round(r.left),
        right: Math.round(r.right),
      };
    });
    return { navs };
  });
  console.log(JSON.stringify(m, null, 2));
  await browser.close();
})();

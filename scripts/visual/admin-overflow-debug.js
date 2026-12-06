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
    const vw = document.documentElement.clientWidth;
    const out = { vw, scrollWidth: document.documentElement.scrollWidth, candidates: [] };
    document.querySelectorAll("div, nav, a, button, aside, main").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.right > vw + 2 && r.width < 600) {
        out.candidates.push({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className).slice(0, 70),
          right: Math.round(r.right),
          width: Math.round(r.width),
        });
      }
    });
    out.candidates = out.candidates.slice(0, 15);
    return out;
  });
  console.log(JSON.stringify(m, null, 2));
  await browser.close();
})();

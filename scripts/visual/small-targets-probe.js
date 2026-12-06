const { chromium } = require("playwright-core");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = "http://localhost:3100";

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
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const targets = [
    ["public-home", "/", null],
    ["admin-news", "/admin/news", "owner"],
  ];
  for (const [name, route, role] of targets) {
    if (role) await login(page, role);
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const small = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll("button, a, input, select, [role=button]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && (r.width < 40 || r.height < 40)) {
          out.push({
            tag: el.tagName.toLowerCase(),
            cls: String(el.className).slice(0, 72),
            w: Math.round(r.width),
            h: Math.round(r.height),
            text: (el.innerText || el.value || "").trim().slice(0, 28),
          });
        }
      });
      return out;
    });
    console.log(`\n=== ${name}@390 === ${small.length} small targets`);
    // group by height to see icon-only vs real
    const byH = {};
    for (const s of small) (byH[s.h] ??= []).push(s);
    for (const [h, list] of Object.entries(byH).sort((a, b) => a[0] - b[0])) {
      console.log(`-- h=${h}px (${list.length})`);
      for (const s of list.slice(0, 6)) console.log(`   <${s.tag}> ${s.cls} | "${s.text}"`);
      if (list.length > 6) console.log(`   … +${list.length - 6} more`);
    }
  }
  await browser.close();
})();

/**
 * Mobile layout audit — measures real problems in a real browser:
 *  - horizontal overflow (scrollWidth > clientWidth)
 *  - small interactive targets (< 40px)
 *  - elements poking outside the viewport
 * Runs on the running app at PORT (default 3100).
 */
const { chromium } = require("playwright-core");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = process.env.BASE_URL || "http://localhost:3100";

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
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const results = {};

  for (const [vpW, vpH] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vpW, height: vpH } });
    const page = await ctx.newPage();

    for (const [name, route, role] of ROUTES) {
      try {
        if (role) await login(page, role);
        await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(2200);

        const m = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const overflow = document.documentElement.scrollWidth - vw;
          const offenders = [];
          if (overflow > 0) {
            document.querySelectorAll("*").forEach((el) => {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
                offenders.push({
                  tag: el.tagName.toLowerCase(),
                  cls: (el.className && String(el.className).slice(0, 60)) || "",
                  left: Math.round(r.left),
                  right: Math.round(r.right),
                });
              }
            });
          }
          // small interactive targets
          let small = 0;
          document.querySelectorAll("button, a, input, select, [role=button]").forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && (r.width < 40 || r.height < 40)) small++;
          });
          return {
            vw,
            overflow,
            offenderCount: offenders.length,
            offenders: offenders.slice(0, 8),
            smallTargets: small,
          };
        });
        results[`${name}@${vpW}`] = m;
      } catch (e) {
        results[`${name}@${vpW}`] = { error: String(e).slice(0, 120) };
      }
    }
    await ctx.close();
  }

  // report
  for (const [k, v] of Object.entries(results)) {
    if (v.error) {
      console.log(`ERR ${k}: ${v.error}`);
    } else if (v.overflow > 0) {
      console.log(`OVERFLOW ${k}: +${v.overflow}px (${v.offenderCount} off-screen) small=${v.smallTargets}`);
      for (const o of v.offenders.slice(0, 4)) {
        console.log(`    <${o.tag}> ${o.cls} [${o.left}, ${o.right}]`);
      }
    } else if (v.smallTargets > 8) {
      console.log(`SMALL ${k}: ${v.smallTargets} targets < 40px`);
    } else {
      console.log(`OK    ${k}: vw=${v.vw} small=${v.smallTargets}`);
    }
  }

  await browser.close();
})();

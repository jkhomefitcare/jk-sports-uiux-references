#!/usr/bin/env node
// Post-deploy smoke check for sitemap.xml + robots.txt.
// Usage: node scripts/seo-smoke.mjs [baseUrl]
//        npm run smoke:seo -- https://www.jkhomefitcare.in
// Exits 1 if anything a crawler needs is wrong, 0 otherwise.

const base = (
  process.argv[2] ??
  process.env.SMOKE_BASE_URL ??
  "https://www.jkhomefitcare.in"
).replace(/\/+$/, "");

const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

async function fetchText(path) {
  const res = await fetch(`${base}${path}`, {
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  return { res, text: await res.text() };
}

// --- sitemap.xml ---
const { res: smRes, text: smText } = await fetchText("/sitemap.xml");
check(smRes.status === 200, `sitemap.xml: HTTP ${smRes.status}, expected 200`);
check(
  (smRes.headers.get("content-type") ?? "").includes("xml"),
  `sitemap.xml: content-type "${smRes.headers.get("content-type")}", expected XML`,
);
check(smText.trimStart().startsWith("<?xml"), "sitemap.xml: does not start with <?xml");
check(smText.includes("<urlset"), "sitemap.xml: missing <urlset>");

const locs = [...smText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(locs.length > 0, "sitemap.xml: no <loc> entries found");
for (const loc of locs) {
  check(loc.startsWith(`${base}/`), `sitemap.xml: <loc> off-host or malformed: ${loc}`);
  if (!loc.startsWith(`${base}/`)) continue;
  check(
    !new URL(loc).pathname.includes("//"),
    `sitemap.xml: double slash in path: ${loc}`,
  );
}
check(
  new Set(locs).size === locs.length,
  "sitemap.xml: duplicate <loc> entries found",
);

// --- robots.txt ---
const { res: rbRes, text: rbText } = await fetchText("/robots.txt");
check(rbRes.status === 200, `robots.txt: HTTP ${rbRes.status}, expected 200`);
check(
  rbText.includes(`Sitemap: ${base}/sitemap.xml`),
  `robots.txt: missing "Sitemap: ${base}/sitemap.xml" line`,
);

// --- whatsapp tracked redirect ---
const waRes = await fetch(`${base}/api/wa/floating`, {
  redirect: "manual",
  signal: AbortSignal.timeout(15000),
});
check(
  [301, 302, 307, 308].includes(waRes.status),
  `/api/wa/floating: HTTP ${waRes.status}, expected a redirect to wa.me`,
);
check(
  (waRes.headers.get("location") ?? "").startsWith("https://wa.me/"),
  `/api/wa/floating: redirect target "${waRes.headers.get("location")}", expected https://wa.me/…`,
);

if (failures.length > 0) {
  console.error(`SEO smoke check FAILED for ${base}:`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `SEO smoke check passed for ${base}: sitemap.xml OK (${locs.length} URLs), robots.txt OK, WhatsApp redirect OK`,
);

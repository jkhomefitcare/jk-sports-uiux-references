// TEMP one-off: emits SQL to import the static catalogue (BASE + CHART)
// into the services table. Chart rows land inactive (admin flips them on);
// existing rows only get their category refreshed — prices/images edited
// in admin are never overwritten. Delete after use.
import { SERVICES } from "../src/lib/data";
import { writeFileSync } from "node:fs";

const BASE_SLUGS = new Set([
  "home-massage",
  "sports-massage",
  "physiotherapy",
  "rehab-program",
  "sports-training",
  "strength-conditioning",
  "steam-sauna",
  "hospital-care",
]);

const esc = (v: string) => `'${v.replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
const arr = (xs: string[]) => `ARRAY[${xs.map(esc).join(",")}]`;
const modesArr = (xs: string[]) => `ARRAY[${xs.map(esc).join(",")}]::service_mode[]`;

const lines = SERVICES.map((s) => {
  const active = BASE_SLUGS.has(s.id) ? "true" : "false";
  return `INSERT INTO services (slug, name, tagline, emoji, price_paise, duration_min, modes, image_url, description, includes, benefits, checklist, badge, category, is_offer, active, updated_at)
VALUES (${esc(s.id)}, ${esc(s.name)}, ${esc(s.tagline)}, ${esc(s.emoji)}, ${Math.round(s.price * 100)}, ${s.duration}, ${modesArr(s.modes)}, ${esc(s.image)}, ${esc(s.description)}, ${arr(s.includes)}, ${arr(s.benefits)}, ${arr(s.checklist)}, ${s.badge ? esc(s.badge) : "NULL"}, ${esc(s.category)}, false, ${active}, now())
ON CONFLICT (slug) DO UPDATE SET category = EXCLUDED.category, updated_at = now();`;
});

writeFileSync(process.argv[2], lines.join("\n") + "\n");
console.log(`generated ${lines.length} rows`);

# 14 — SEO / GEO / AEO Requirements

## 1. Goal

Rank for local intent: "sports massage Rourkela", "physiotherapist at home Rourkela", "massage at home Rourkela", "sports trainer Rourkela", "wellness centre Rourkela", and earn AI-answer citations (GEO/AEO).

## 2. Technical SEO

- Next.js App Router metadata API per route (`generateMetadata`).
- `sitemap.xml` — all static routes + service detail pages + event pages.
- `robots.txt` — allow all; disallow admin/trainer/demo.
- Canonical URLs on every page (site URL PLACEHOLDER).
- OG + Twitter cards (title, description, image) for shareability.
- Semantic HTML hierarchy (one h1/page), descriptive alt text, internal linking (services ↔ booking ↔ events).
- Schema: JSON-LD — `LocalBusiness`/`HealthAndBeautyBusiness` + `Service` items + `Offer` (price `INR`) + `AggregateRating` (4.9, 1200+) + `FAQPage` (from FAQ content) + `Event` .
- Images: next/image optimization, descriptive filenames, alt text from service names.

## 3. On-page SEO

Per page: unique title (50–60 chars), meta description (140–160), H1 with primary keyword, keyword-rich body from copy file (16) — never duplicate copy across services without variation.
Local signals: city/area keywords (Rourkela, sectors), phone number in contact + footer + schema.

## 4. GEO / AEO (AI answers: ChatGPT, Perplexity, AI Overviews, Gemini)

- Serve **clear, quotable answers**: FAQ blocks with direct Q&A (schema'd), "How it works" step content, price transparency (₹ amounts) in plain text.
- Create a dedicated `llms.txt` (site root) listing key pages — helps AI crawlers index the site structure.
- Keep service pages self-contained: price, duration, modes, what's included, booking CTA — answer "How much does home massage cost in Rourkela?"
- Include credible signals: ratings schema, review counts, years of experience, city coverage list.
- Update dates/events; avoid stale content (bots penalize outdated info).
- Ensure fast load + mobile parity (AI crawlers favor accessible, clean HTML).

## 5. Local SEO / GEO (Google Business Profile)

- Create/claim **Google Business Profile**: "JK Sports & Wellness, Sector 5, Rourkela" (PLACEHOLDER name if different).
- Categories: Sports massage therapist · Physiotherapist · Wellness center.
- Service list synced with site; booking link (site /book) as action URL; phone matches site.
- Reviews: prompt happy customers via feedback link (Google review shortlink) — do not incentivize in violation of policies.
- Consistent NAP (name/address/phone) across site, GBP, directories, schema.

## 6. Measurement

- Google Search Console + Bing Webmaster (free) — submit sitemap, monitor coverage.
- Vercel Analytics (free 50k events) + optional GA4 (free) for behavior.
- Track queries: branded, service+city, "near me".
- GEO monitor: quarterly check of AI-answer citations for top 6 intents (manual or via SERP tools).

## 7. Content calendar hooks (for later)

- Blog posts from `POSTS` data (recovery habits, steam/sauna announcement, back-pain routine) — each targets a local intent + internal links to services.
- Events  give fresh, citable content (fitness challenge, 5K run).

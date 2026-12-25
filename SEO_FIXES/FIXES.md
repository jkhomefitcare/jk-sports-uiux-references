# JK Home Fitcare — Complete Fix Checklist

Your site is live at https://www.jkhomefitcare.in/ on Next.js + Vercel. Here is every issue found and the exact fix.

---

## 1. Broken "Book" Links (`/services/undefined`) — CRITICAL

**Problem:** Every service card's "Book" button links to `/services/undefined` (404). Googlebot hits dead ends, wasting crawl budget and hurting rankings.

**Fix:** Replace `href="#book"` or `href="/services/undefined"` with the real service URL per card:

| Service | Correct Link |
|---------|-------------|
| Sports Massage | `/services/sports-massage` |
| Physiotherapy | `/services/physiotherapy` |
| Personal Training | `/services/personal-training` |
| Strength Coaching | `/services/strength-coaching` |
| Injury-Prevention Workshop | `/services/injury-prevention-workshop` |
| Post-Session Recovery | `/services/post-session-recovery` |

**Code pattern (Next.js Link):**
```tsx
import Link from 'next/link';

<Link href="/services/sports-massage" className="...">Book</Link>
```

Do this for all service cards on the homepage and services listing page.

---

## 2. Placeholder / Zero Data — CRITICAL

**Problem:** Homepage shows `0+` sessions, `0+` professionals, `0★` rating, and "No verified reviews yet." This looks like stub/demo data and signals low-quality to Google and users.

**Fix:**
- Replace `0+` with real numbers once you have them
- OR remove the stat counters entirely until you have real data
- Replace "No verified reviews yet" with real client reviews (name, rating, comment) — reviews are a strong local SEO and trust signal

---

## 3. Title Tags & Meta Descriptions

**Problem:** Title is generic ("JK Home Fitcare — Rourkela"). No meta description visible. Each page needs unique, keyword-rich titles and descriptions.

**Fix:** Use the metadata in `app/layout.metadata.ts` (included in this package). Per-page examples:

**Homepage:**
```ts
title: 'Home Physiotherapy & Sports Massage in Rourkela | JK Home Fitcare',
description: 'Verified physiotherapy, sports massage, and personal training at home in Rourkela, Odisha. ID-verified professionals, transparent pricing.',
```

**Sports Massage page:**
```ts
title: 'Sports Massage in Rourkela — ₹1,200 | JK Home Fitcare',
description: 'Deep tissue sports massage in Rourkela. 60 min, ₹1,200. Available at Home and JK Centre. ID-verified therapist. Book today.',
```

**Physiotherapy page:**
```ts
title: 'Physiotherapy at Home in Rourkela — ₹900 | JK Home Fitcare',
description: 'Home physiotherapy in Rourkela. Evidence-based pain relief, post-op rehab. 45 min, ₹900. ID-verified physiotherapist.',
```

---

## 4. Image Alt Text

**Problem:** Images use `data-alt` but many lack actual `alt` attributes. Screen readers and Google Images can't read them.

**Fix:** Add `alt` to every `` tag, matching the `data-alt` content:

```tsx
// Before
<img src={...} data-alt="..." />

// After
<img src={...} alt="A certified physiotherapist guiding a client through shoulder mobility exercise in a Rourkela home" />
```

Examples from your homepage:
- Hero: "A calm editorial photograph of a certified Indian physiotherapist guiding a client through gentle shoulder mobility exercise in a sunlit Rourkela living room"
- Sports Massage image: "A sports massage therapist performing targeted myofascial release on an athlete's shoulder"
- Physiotherapy image: "A certified physiotherapist assisting a senior client with gentle knee rehabilitation exercises"
- Care team photos: "Portrait of Dr. Anirudh Mohanty, MPT Sports Physiotherapist, ID-verified"

---

## 5. Schema Markup (JSON-LD)

**Problem:** No structured data on the page. Google and AI systems can't parse your business info, services, or FAQs.

**Fix:** Add the `SchemaMarkup.tsx` component (included in this package) to your pages:

**Homepage (`app/page.tsx`):**
```tsx
import { SchemaMarkup } from '@/components/SEO/SchemaMarkup';

export default function HomePage() {
  return (
    <>
      <SchemaMarkup type="homepage" />
      {/* your existing content */}
    </>
  );
}
```

**Services page:**
```tsx
<SchemaMarkup type="service" serviceName="Sports Massage" serviceDescription="Deep tissue release for faster muscle recovery and mobility." price={1200} duration="60" serviceArea={['Home','JK Centre']} />
```

**FAQ section:**
```tsx
<SchemaMarkup type="faq" />
```

**Care Team:**
```tsx
<SchemaMarkup type="careTeam" />
```

**About page:**
```tsx
<SchemaMarkup type="about" />
```

---

## 6. `/llms.txt` and `/pricing.md` (AEO/GEO)

**Problem:** AI systems (ChatGPT, Claude, Perplexity) can't easily extract your pricing and service info.

**Fix:** Place these two files in your `public/` folder:

- `public/llms.txt` — AI-readable overview of services, pricing, contact, hours
- `public/pricing.md` — Structured pricing table for AI agents

Then reference them in your homepage footer or about page so users and AI can find them.

---

## 7. Google Search Console & Bing Webmaster Tools

**Problem:** Your site may not be indexed yet.

**Fix:**
1. Go to https://search.google.com/search-console/ and verify `jkhomefitcare.in`
2. Go to https://www.bing.com/webmasters/ and verify the same property
3. Submit your sitemap: `https://www.jkhomefitcare.in/sitemap.xml`
4. Request indexing of the homepage and key service pages
5. Check the Coverage report for errors

---

## 8. Google Business Profile (Local SEO)

**Problem:** No Google Business Profile means you won't appear in the Map Pack for "physiotherapy Rourkela" searches.

**Fix:**
1. Go to https://www.google.com/business/ and claim your listing
2. Use exact NAP (Name, Address, Phone):
   - **Name:** JK Home Fitcare
   - **Address:** Plot 42, Sector 5, Rourkela, Odisha 769002
   - **Phone:** +91 98765 43200
   - **Website:** https://www.jkhomefitcare.in/
3. Add photos of your centre and team
4. Ask happy clients to leave reviews

---

## 9. Footer Locality Links

**Problem:** Footer "Localities" links (Sector 5, Civil Township, Chhend, Koelnagar, Udit Nagar) all point to `/services` — wasted local SEO opportunity.

**Fix:** Either:
- Create locality pages (`/services/sector-5`, `/services/civil-township`, etc.) with area-specific content
- OR change links to point to relevant service pages with area context

---

## 10. NAP Consistency

**Problem:** Your footer email is `hello@jksportswellness.in` but your domain is `jkhomefitcare.in`. Inconsistent NAP hurts local SEO.

**Fix:** Change the email to `hello@jkhomefitcare.in` to match your domain, OR buy and verify the `jksportswellness.in` domain and use it consistently everywhere.

---

## Implementation Order (Do This Week)

| Priority | Task | File(s) |
|----------|------|---------|
| 1 | Fix broken `/services/undefined` links | Homepage + services page components |
| 2 | Replace `0+` placeholder data with real numbers or remove | Homepage stat band |
| 3 | Add unique titles + meta descriptions | `app/layout.metadata.ts` + per-page metadata |
| 4 | Add `alt` text to all images | Homepage + services components |
| 5 | Add Schema Markup component | `SchemaMarkup.tsx` + import on each page |
| 6 | Create `/llms.txt` and `/pricing.md` | `public/llms.txt`, `public/pricing.md` |
| 7 | Verify Google Search Console + submit sitemap | External (search.google.com) |
| 8 | Claim Google Business Profile | External (google.com/business) |
| 9 | Fix NAP email consistency | Footer component |
| 10 | Fix footer locality links | Footer component |

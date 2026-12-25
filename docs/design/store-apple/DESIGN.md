# Store section design reference — Apple (getdesign.md), adapted to JK Sports

Source: https://getdesign.md/apple/design-md (independent analysis of Apple's
publicly observable patterns; not affiliated with or endorsed by Apple).
Selected for `/store` because the brief is *premium, trustworthy, high-quality
equipment retail*. Rejected: Nike (monochrome hype, black pills clash with the
mint clinical palette) and Oura (warm cream/gold palette breaks site color
consistency). See plan: `C:\Users\sanja\.opencode\plan\jk-store-premium-redesign-plan.md`.

## Core principles adopted

1. **Photography first, chrome recedes** — product imagery is the hero; UI is quiet hairlines and pills.
2. **Alternating light/dark tiles** — white hero → frosted sub-nav → dark bundle tile →
   light utility grid → parchment trust band. The color change is the divider.
3. **One accent color** — every interactive element uses JK primary; no second brand color.
4. **Tight-tracked display headlines** (600 weight, negative tracking), 17–18px reading body.
5. **Exactly one shadow grammar** — soft product shadow under imagery only; cards stay flat with hairline borders.
6. **Pill CTAs** with press feedback; 44px minimum touch targets.
7. **Generous whitespace** — 80px section rhythm desktop, 48px mobile; grids 4→2→1.

## Token mapping (Apple → JK, no new colors)

| Apple | JK token (`src/app/globals.css`) |
|---|---|
| Action Blue `#0066cc` | `primary-container #2f7563` (hover `primary #0d5c4b`) |
| Focus blue | `primary` focus ring (existing `:focus-visible`) |
| Canvas `#ffffff` | `surface-container-lowest #ffffff` |
| Parchment `#f5f5f7` | `surface #e5fff7` page / `surface-container-low #dbfaf1` bands |
| Dark tile `#272729` | `inverse-surface #19352f` |
| Ink `#1d1d1f` | `on-surface #03201b` |
| Muted text | `on-surface-variant #3f4945` / `outline #6f7975` |
| Hairline `#e0e0e0` | `outline-variant #bfc9c4` |
| SF Pro Display | Bricolage Grotesque (site display), tight tracking |
| SF Pro Text / Inter substitute | Inter (site body) |
| Radius lg 18px (store cards) | `rounded-[18px]` |
| Pill radius | `rounded-full` |
| Product shadow `rgba(0,0,0,.22) 3px 5px 30px` | imagery on hover/hero only |

## Store components (this page only)

- **Hero tile (light):** eyebrow + tight headline + one-line subcopy + trust micro-row + bundle photo.
- **Sub-nav (frosted, sticky):** category pills · search pill · bag pill. Sits under the sticky site header.
- **Bundle tile (dark):** `inverse-surface`, photo, checklist, price/MRP, light pill CTA.
- **Store utility cards:** 18px radius, hairline border, image-first, category eyebrow,
  name, blurb, stock state, price row (sale % in clay `secondary` text only), Add pill.
- **Trust band (parchment/mint):** circular icon badges — same-day delivery, free pickup, clinician-guided fit.
- **Fit-help strip:** WhatsApp CTA for sizing help (existing `OWNER_PHONE`).
- **Cart drawer:** same logic, restyled to the same grammar.

## Non-negotiables

- No new brand colors, no gradients-as-decoration, no fake ratings/claims/urgency.
- Only factual trust copy: physio-vetted, order-by-2PM same-day Rourkela delivery,
  free Civil Township studio pickup, clinician-guided sizing, phone confirmation.
- Checkout/bag logic, data fetching, and order payloads unchanged.

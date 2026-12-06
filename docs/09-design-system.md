# 09 — Design System

> **SUPERSEDED by `JK Sports & Wellness — DESIGN.md`** (the final UI spec). That file is the single source of truth for visuals and interaction. This document is retained as a summary; where anything conflicts, **DESIGN.md wins**.
>
> Implementation status: the codebase (`src/app/globals.css`, `src/components/ui.tsx`, page specs) has been migrated to the DESIGN.md tokens (warm cream canvas, forest ink, primary sage `#2F7563`, terracotta, mustard, sky; DM Sans + Fraunces; 12–18px radii; 44px buttons; 5-step booking stepper).

## 1. Brand

- Identity: **JK Sports & Wellness** — wellness, home, trust, energy.
- Vibe: calm (Soothe-like) + energetic (sports). Warm neutrals + deep green + clay accent.

## 2. Color tokens

| Token | Hex | Use |
|---|---|---|
| `cream` | #FAF7F2 | page background |
| `sand` | #F1EAE0 | alt section background |
| `sage-50…900` | from #F3F6F1 → #26332B | brand greens (primary scale) |
| `sage-500` | #6B8A6C | primary actions/highlights |
| `sage-800` | #3C5240 | deep sections/footer |
| `sage-900` | #2C3A30 | headings/text |
| `clay` | #C97B5A | accent (offers, badges, pricing) |
| `clay-soft` | #F6E4DA | accent backgrounds |
| `ink` | #111111 | demo bar text (prod: dark) |
| `rose-500/600` | live indicators, errors |
| `amber-50…900` | warnings, complaint cards |
| `white` | cards, inputs |

Semantics:
- Primary button: `bg-sage-700 text-white` hover `sage-800`.
- Secondary: `btn-ghost` = bordered translucent.
- Accent CTA: `bg-clay text-white`.
- Status badge colors: new=amber, confirmed=sage, assigned=sky/blue-ish, arrived/in_service=rose (live), completed=sage, departed=neutral, cancelled=stone.

## 3. Typography

- Display font: `font-display` (serif or chosen display face) — heading feature.
- Body: system sans stack (`-apple-system, Segoe UI, Roboto`).
- Sizes: hero h1 5xl/6xl; section h2 3xl; card h3 lg; body base; meta xs/sm.
- Numerals: `tabular-nums` for money & timers. `font-mono` for OTP/IDs.
- Line heights: display 1.05; body relaxed.

## 4. Spacing & radii

- Page max width `max-w-7xl`, padding `px-4 sm:px-6`.
- Cards: `rounded-2xl`/`rounded-3xl`, `shadow-sm` hover `shadow-xl`, border `sage-100`.
- Section padding `py-24`, alt `py-24 bg-sand/60`.
- Chips: `rounded-full px-3 py-1.5 text-xs/sm`.
- Inputs: `input` class — `rounded-xl border border-sage-200 bg-white px-4 py-2.5`.

## 5. Core components (from ui.tsx — reuse exactly)

| Component | Behavior |
|---|---|
| `Button` (btn) | variants: primary, ghost, clay; sizes sm/base; disabled states |
| `Card` | surface incl. hover lift |
| `Avatar` | initials, `color` bg |
| `Stars` | rating display (size prop) |
| `StatusBadge` | status → tone mapping |
| `VerifiedBadge` | "ID-verified" badge |
| `Modal` | overlay + esc/backdrop close |
| `Drawer` | side panel (CRM booking detail) |
| `Toast` | ephemeral feedback |
| `WhatsAppBubble` | chat-bubble preview (demo/notifications) |
| `SectionTitle` | eyebrow + title + sub |
| `Label` / `input` / `chip` | form primitives |
| `LiveTimer` | elapsed vs planned, overtime red |
| `Metric` | KPI card (CRM) |
| `StepProgress` | booking wizard stepper |
| `Logo` | brand mark (light/dark) |

## 6. Motion

- Fade-up entrance on hero/cards (`fade-up`).
- Hover: translate-y -1 + shadow.
- Timer ticks 1s.
- Modal/drawer transitions 200ms ease.
- Respect `prefers-reduced-motion` (disable animations).

## 7. Iconography

- Emojis are the icon system in the demo — keep (lightweight, warm).
- UI affordance icons: inline SVG (menu, phone, WhatsApp, star, etc.) — minimal set.

## 8. Accessibility requirements

- Contrast ≥ 4.5:1 for text (sage-700 on cream passes; check clay on white ≥ AA).
- Focus visible ring on all interactive elements (`focus-visible:ring-2`).
- Label every input; aria-live for toasts; role=status for timers.
- Form errors inline + red text + `aria-invalid`.
- Touch targets ≥ 44px.

## 9. Responsive behavior

- Website: 1-col mobile → 2-col sm → 3–4-col lg grids.
- CRM: cards grid 2-col → 4-col md; drawers full-width on mobile.
- Trainer app: bottom-sheet style cards, single column, big touch buttons.

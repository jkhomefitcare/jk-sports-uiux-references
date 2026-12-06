# JK Sports & Wellness — Platform Documentation Package

This folder contains the complete specification package for building the **production version** of the JK Sports & Wellness platform (public website + owner CRM + trainer app). It is the single source of truth for AI coding agents, developers, designers, and testers.

## How to use this package with AI coding agents

For best results, load these files in order (or instruct your agent to read them before writing code):

| Order | File | What it prevents agent hallucination on |
|---|---|---|
| 1 | `00-project-overview.md` | Business context, who the client is, what the product is |
| 2 | `01-prd.md` | Product scope, personas, KPIs, full launch scope |
| 3 | `02-frd.md` | What each screen/flow must do (functional requirements) |
| 4 | `03-trd.md` | Stack, architecture, non-functional constraints |
| 5 | `04-database-schema.md` | Exact tables, columns, types, constraints — no invented fields |
| 6 | `05-api-contracts.md` | Exact endpoints/actions, request/response shapes |
| 7 | `06-auth-and-roles.md` | Login flows, RBAC matrix, session security |
| 8 | `07-payments.md` | Razorpay integration incl. webhook verification |
| 9 | `08-notifications.md` | WhatsApp/SMS/Email triggers and templates |
| 10 | `09-design-system.md` | Tokens, colors, typography, components |
| 11 | `10-page-specs.md` | Every screen layout, elements, states |
| 12 | `11-business-logic.md` | Pricing, coupons, booking status machine, commission |
| 13 | `12-security.md` | Threat model, OWASP checklist, DPDP Act |
| 14 | `13-testing-strategy.md` | Test plan across unit → E2E → security |
| 15 | `14-seo-geo-aeo.md` | SEO/GEO/AEO requirements |
| 16 | `15-deployment-devops.md` | CI/CD, environments, backups, monitoring |
| 17 | `16-content-copywriting.md` | Exact copy for every page (do not invent text) |
| 18 | `17-acceptance-criteria.md` | Full launch checklists, sign-off gates |

## Agent instructions (paste into your AI coding agent)

> You are building the production version of the JK Sports & Wellness platform. Read every file in `docs/` in the order listed in `docs/README.md` before writing any code. Treat these documents as authoritative: do not invent features, pricing, fields, endpoints, or copy that are not in these documents. Where a value is marked PLACEHOLDER, keep it configurable and do not hardcode. Follow `04-database-schema.md` for all data models and `05-api-contracts.md` for all server APIs. Follow `09-design-system.md` and `10-page-specs.md` for all UI. Follow `12-security.md` and `13-testing-strategy.md` before considering a feature complete.

## Current project state (as of this package)

- The prototype lives in the parent directory (`src/`). It is a **client-side demo**: all data in browser localStorage, simulated payments, simulated WhatsApp, simulated OTPs.
- The production build moves everything to a real database + real services. The demo's data shapes in `src/lib/data.ts` and `src/lib/store.ts` are the **source of truth** for the schema in `04-database-schema.md`.

## Placeholder convention

Everywhere a real-world value must be supplied by the business (phone numbers, email, address, Razorpay keys, WhatsApp number, domain), the docs mark it with **PLACEHOLDER**. Search for "PLACEHOLDER" before launch and replace all of them.

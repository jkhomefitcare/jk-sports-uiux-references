# Visual QA & SmartUI

Automated layout/visual checks for the JK platform. All scripts run against a
**running build** (default `http://localhost:3100`, override with `BASE_URL`).

## Commands

| Command | What it does |
|---|---|
| `npm run visual:audit` | Measured mobile audit at 390px & 768px: horizontal overflow, off-screen elements, tap targets < 40px across public + admin + trainer routes (logs in automatically). |
| `npm run visual:capture` | Saves full-page PNGs of 18 key routes × 3 viewports (390/768/1440) into `scripts/visual/shots/`. |
| `npm run visual:upload` | Uploads `scripts/visual/shots/` to SmartUI (TestMu AI / LambdaTest) — requires `LT_USERNAME` / `LT_ACCESS_KEY`. |

## SmartUI (cloud visual regression)

1. `npm run visual:capture` — produces `scripts/visual/shots/*.png`.
2. `npm run visual:upload` — first run establishes the **baseline**; later runs
   diff against it in the SmartUI dashboard (approve/reject → new baseline).

SmartUI config: `smartui.config.json` (viewports + wait times). Auth-gated
routes are handled inside `scripts/visual/smartui-snapshots.js` (owner/trainer
login before capture).

## Notes

- `scripts/visual/mobile-audit.js` reports only *real* problems: document-level
  overflow (not inner scrollers) and small interactive targets. Some inline
  text links are intentionally small — judge per element, not per count.
- Requires `playwright-core` (devDependency) and Edge at the standard install
  path; change `EDGE` at the top of each script if needed.

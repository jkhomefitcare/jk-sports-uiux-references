// Material Symbols icon font stylesheet — server-rendered.
//
// Why this exists as a component: previously this was a "use client"
// component that injected the <link> in a useEffect AFTER hydration. That
// caused two bugs found in the audit:
//   1. The icon font only started downloading after the JS bundle ran, so
//      icons initially rendered as raw ligature text ("arrow_forward",
//      "star", …) — the "icons look all wrong" report.
//   2. Lighthouse saw no font preload and a separate, stale
//      version-pinned preload URL (v269) 404'd.
//
// Rendering the stylesheet link on the server puts it in the initial HTML
// so the font starts loading immediately with the page. `display=block`
// keeps ligature text invisible until the font is ready (Google's
// recommended setting for icon fonts).

const MATERIAL_SYMBOLS_CSS =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block";

export function MaterialSymbolsLink() {
  return <link rel="stylesheet" href={MATERIAL_SYMBOLS_CSS} />;
}

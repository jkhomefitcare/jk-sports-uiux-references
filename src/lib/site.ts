// Single source of truth for the site's canonical public URL.
// Trailing slashes are stripped so `${SITE_URL}/path` never produces
// a double slash, whatever shape the env value has.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in"
).replace(/\/+$/, "");

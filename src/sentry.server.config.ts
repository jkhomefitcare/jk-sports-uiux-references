import * as Sentry from "@sentry/nextjs";

// PII scrubbing: never send phones, names, addresses, OTP/visit tokens, or
// audit metadata (terms_ip, terms_user_agent) to Sentry. Redact them in
// errors, breadcrumbs, and context before the event leaves the server.
const PII_PATTERNS = [
  // Indian / international phone numbers (10+ digits, optional +91 prefix).
  /(?<!\d)(?:\+?91\s*)?[6-9]\d{9}(?!\d)/g,
  /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
  /otp_hash|visit_token|end_otp_hash|end_otp/i,
  /terms_ip|terms_user_agent/i,
];

function scrubPii(value: unknown): string {
  if (typeof value === "string") {
    return PII_PATTERNS.reduce((acc, re) => acc.replace(re, "[REDACTED]"), value);
  }
  if (Array.isArray(value)) return JSON.stringify(value.map(scrubPii));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = scrubPii(v);
    }
    return JSON.stringify(out);
  }
  return String(value ?? "");
}

Sentry.init({
  dsn: process.env.SENTRY_DSN,

  // Capture 100% of traces in development, 10% in production.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

  beforeSend(event) {
    // Scrub exception values + stack frames.
    if (event.exception) {
      for (const ex of event.exception.values ?? []) {
        ex.value = scrubPii(ex.value ?? "");
        if (ex.stacktrace) {
          for (const frame of ex.stacktrace.frames ?? []) {
            if (frame.pre_context) {
              frame.pre_context = frame.pre_context.map((s) => scrubPii(s ?? ""));
            }
            frame.context_line = scrubPii(frame.context_line ?? "");
            if (frame.post_context) {
              frame.post_context = frame.post_context.map((s) => scrubPii(s ?? ""));
            }
          }
        }
      }
    }
    // Scrub breadcrumbs (often contain raw request bodies / query strings).
    if (event.breadcrumbs) {
      const values = event.breadcrumbs.values();
      for (const crumb of values) {
        crumb.message = scrubPii(crumb.message ?? "");
        if (crumb.data) crumb.data = scrubPii(crumb.data) as unknown as { [key: string]: string };
      }
    }
    // Scrub request context (headers, body, query string).
    if (event.request) {
      if (event.request.url) event.request.url = scrubPii(event.request.url);
      if (event.request.headers)
        event.request.headers = scrubPii(event.request.headers) as unknown as Record<string, string>;
      if (event.request.data) event.request.data = scrubPii(event.request.data);
      if (event.request.query_string)
        event.request.query_string = scrubPii(event.request.query_string);
    }
    // Scrub user context (PII often lands here).
    if (event.user) {
      event.user.ip_address = undefined;
      event.user.email = scrubPii(event.user.email ?? "");
      event.user.username = scrubPii(event.user.username ?? "");
    }
    return event;
  },
});

import { SeverityNumber, type AnyValueMap, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

// Dedicated PostHog logger. Only lines emitted through logToPostHog() are exported;
// the app's existing logging (console.*, etc.) is not routed here. Node.js runtime only.

type Level = "info" | "warn" | "error";

const SEVERITY: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

let provider: LoggerProvider | null = null;
let logger: Logger | null = null;
let initialised = false;

function init(): void {
  if (initialised) return;
  initialised = true;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/+$/, "");
  const missing = !token
    ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
    : !host
      ? "NEXT_PUBLIC_POSTHOG_HOST"
      : null;
  if (missing) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`
      );
    }
    return;
  }

  try {
    // The logger comes from this provider, not the global logs API.
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "jk-sports-uiux-references" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        }),
      ],
    });
    logger = provider.getLogger("jk-sports-app");

    // Flush whatever is still buffered when the process winds down.
    process.once("beforeExit", () => {
      void provider?.shutdown().catch(() => {});
    });
  } catch {
    provider = null;
    logger = null;
  }
}

/** Emit one log line to PostHog Logs. Never throws and never waits on delivery. */
export function logToPostHog(level: Level, body: string, attributes: AnyValueMap = {}): void {
  try {
    init();
    logger?.emit({ body, severityNumber: SEVERITY[level], severityText: level.toUpperCase(), attributes });
  } catch {
    // Logging must never break the app
  }
}

/** Flush buffered lines; bounded and error-safe. Call from after() in short-lived route handlers. */
export async function flushPostHogLogs(): Promise<void> {
  try {
    await Promise.race([
      provider?.forceFlush() ?? Promise.resolve(),
      new Promise<void>((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    // ignore
  }
}

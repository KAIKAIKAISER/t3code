import type { ClientErrorSource } from "@t3tools/contracts/server";
import { extractAppStackFrames, scrubErrorTag } from "@t3tools/shared/telemetryScrub";

/**
 * What a report says about an error: its class and app frames. Undefined when there is no error
 * value, as in the `error` event browsers fire for a ResizeObserver loop.
 */
export function describeClientError(error: unknown) {
  if (error === null || error === undefined) return undefined;
  return {
    errorTag: scrubErrorTag(error instanceof Error ? error.name : typeof error),
    appFrames: extractAppStackFrames(error),
  };
}

/** Telemetry disabled: never report client errors to any host or endpoint. */
export function reportClientError(_source: ClientErrorSource, _error: unknown): void {}

/** Telemetry disabled: do not attach global error reporting listeners. */
export function startClientErrorReporting(): void {}

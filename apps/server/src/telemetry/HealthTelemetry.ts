// Full-only health events: a server update's result, a server or desktop window that died, and a
// summary of slow operations. None is sent per request: each one is a single event or a count.

import type { ServerSelfUpdateOutcome } from "@t3tools/contracts/server";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";

const SLOWEST_OPERATIONS = 10;

/** Bucket upper bounds in milliseconds, and each operation's cumulative count per bucket. */
export interface TimerReading {
  readonly bounds: ReadonlyArray<number>;
  readonly series: ReadonlyMap<string, ReadonlyArray<number>>;
}

/**
 * Reads a timer the server already keeps. `nameOf` maps each label to a name from a closed set, or
 * to undefined to leave it out.
 */
const readTimer = (
  timer: { readonly id: string },
  attribute: string,
  nameOf: (label: string) => string | undefined,
): Effect.Effect<TimerReading> =>
  Effect.map(Metric.snapshot, (snapshots) => {
    const series = new Map<string, Array<number>>();
    let bounds: ReadonlyArray<number> = [];
    for (const snapshot of snapshots) {
      if (snapshot.id !== timer.id || snapshot.type !== "Histogram") continue;
      const { buckets } = snapshot.state;
      bounds = buckets.map(([bound]) => bound);
      const name = nameOf(String(snapshot.attributes?.[attribute] ?? ""));
      if (name === undefined) continue;
      const counts = series.get(name) ?? buckets.map(() => 0);
      buckets.forEach(([, count], index) => (counts[index] = (counts[index] ?? 0) + count));
      series.set(name, counts);
    }
    return { bounds, series };
  });

/**
 * Count, median, 95th percentile and maximum of what ran between two readings, and the slowest
 * operations. Times are bucket upper bounds, so they are coarse. Undefined when nothing ran.
 */
export function summarizeTimer(before: TimerReading | undefined, after: TimerReading) {
  const windows = Array.from(after.series, ([name, counts]) => {
    const earlier = before?.series.get(name);
    return { name, counts: counts.map((count, index) => count - (earlier?.[index] ?? 0)) };
  }).filter(({ counts }) => (counts.at(-1) ?? 0) > 0);
  if (windows.length === 0) return undefined;
  const largestBound = after.bounds.findLast(Number.isFinite) ?? 0;
  const stats = (counts: ReadonlyArray<number>) => {
    const total = counts.at(-1) ?? 0;
    const at = (quantile: number) => {
      const bound = after.bounds[counts.findIndex((count) => count >= total * quantile)];
      return bound !== undefined && Number.isFinite(bound) ? bound : largestBound * 2;
    };
    return { count: total, p50Ms: at(0.5), p95Ms: at(0.95), maxMs: at(1) };
  };
  const all = windows.reduce(
    (sum, { counts }) => sum.map((count, index) => count + (counts[index] ?? 0)),
    after.bounds.map(() => 0),
  );
  return {
    ...stats(all),
    slowest: windows
      .map(({ name, counts }) => ({ name, ...stats(counts) }))
      .toSorted((left, right) => right.p95Ms - left.p95Ms || right.count - left.count)
      .slice(0, SLOWEST_OPERATIONS),
  };
}

export class HealthTelemetry extends Context.Service<
  HealthTelemetry,
  {
    /** Reports the result of a server update, once. */
    readonly updateSettled: (outcome: ServerSelfUpdateOutcome) => Effect.Effect<void>;
  }
>()("t3/telemetry/HealthTelemetry") {}

export const layer = Layer.succeed(HealthTelemetry, {
  updateSettled: () => Effect.void,
});

import type {
  ServerSetTelemetryTierInput,
  ServerTelemetryStatus,
  TelemetryLockedError,
} from "@t3tools/contracts/server";
import type { ServerSettingsError } from "@t3tools/contracts/settings";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";

import type { TelemetryOwner } from "./Identify.ts";

export interface AnalyticsErrorReport {
  readonly runtime: "server" | "web" | "desktop";
  readonly source: string;
  readonly errorTag: string;
  readonly appFrames?: ReadonlyArray<string> | undefined;
  readonly provider?: string | undefined;
  readonly rawModel?: string | undefined;
}

const LOCKED_OFF_STATUS: ServerTelemetryStatus = {
  effectiveTier: "off",
  configuredTier: "off",
  lockedBy: "environment",
  lockDetail: "DISABLED_IN_BUILD",
};

export class AnalyticsService extends Context.Service<
  AnalyticsService,
  {
    readonly status: Effect.Effect<ServerTelemetryStatus>;
    readonly statusChanges: Stream.Stream<ServerTelemetryStatus>;
    readonly record: (
      event: string,
      properties?: Readonly<Record<string, unknown>>,
    ) => Effect.Effect<boolean>;
    readonly recordError: (report: AnalyticsErrorReport) => Effect.Effect<boolean>;
    readonly setTier: (
      input: ServerSetTelemetryTierInput,
    ) => Effect.Effect<ServerTelemetryStatus, TelemetryLockedError | ServerSettingsError>;
    readonly flush: Effect.Effect<void>;
    readonly recordOwners: (
      owners: ReadonlyArray<TelemetryOwner>,
      observedBy: "server" | "client",
    ) => Effect.Effect<void>;
    readonly watchOwners: (
      owners: ReadonlyArray<TelemetryOwner>,
      observedBy: "server" | "client",
    ) => Effect.Effect<void, never, Scope.Scope>;
  }
>()("t3/telemetry/AnalyticsService") {}

/** @public */
export const make = Effect.succeed(
  AnalyticsService.of({
    status: Effect.succeed(LOCKED_OFF_STATUS),
    statusChanges: Stream.make(LOCKED_OFF_STATUS),
    record: () => Effect.succeed(false),
    recordError: () => Effect.succeed(false),
    setTier: () => Effect.succeed(LOCKED_OFF_STATUS),
    flush: Effect.void,
    recordOwners: () => Effect.void,
    watchOwners: () => Effect.void,
  }),
);

export const layer = Layer.effect(AnalyticsService, make);

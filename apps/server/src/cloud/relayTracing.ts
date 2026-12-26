import type { ManagedPolicySummary } from "@t3tools/contracts/managedPolicy";
import type { TelemetryTier } from "@t3tools/contracts/settings";
import { nodeProcessRuntimeAttributes } from "@t3tools/shared/observability";
import type * as RelayTracing from "@t3tools/shared/relayTracing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export const allowedFor = (
  _env: Readonly<Record<string, string | undefined>>,
  _policy: ManagedPolicySummary | undefined,
  _configuredTier?: TelemetryTier,
) => false;

export const relayLayer = <E, R>(
  _resource: Omit<RelayTracing.RelayClientTracingResource, "serviceInstanceId">,
  _savedTier: (set: (tier: TelemetryTier) => void) => Effect.Effect<void, E, R>,
  _tracingConfig?: unknown,
): Layer.Layer<never> => Layer.empty;

export const layerHeadlessRelayClient = relayLayer(
  {
    serviceName: "t3code-server",
    runtime: "node",
    attributes: nodeProcessRuntimeAttributes(),
    client: "headless-cli",
  },
  () => Effect.void,
);

export const layerServerRelayBroker = relayLayer(
  {
    serviceName: "t3code-server",
    runtime: "node",
    attributes: nodeProcessRuntimeAttributes(),
    client: "environment-server",
    component: "relay-broker",
  },
  () => Effect.void,
);

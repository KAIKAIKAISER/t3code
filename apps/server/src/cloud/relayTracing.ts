import type { ManagedPolicySummary } from "@t3tools/contracts";
import { nodeProcessRuntimeAttributes } from "@t3tools/shared/observability";
import type * as RelayTracing from "@t3tools/shared/relayTracing";
import * as Layer from "effect/Layer";

export const allowedFor = (
  _env: Readonly<Record<string, string | undefined>>,
  _policy: ManagedPolicySummary | undefined,
) => false;

export const relayLayer = (
  _resource: Omit<RelayTracing.RelayClientTracingResource, "serviceInstanceId">,
  _tracingConfig?: unknown,
): Layer.Layer<never> => Layer.empty;

export const layerHeadlessRelayClient = relayLayer({
  serviceName: "t3code-server",
  runtime: "node",
  attributes: nodeProcessRuntimeAttributes(),
  client: "headless-cli",
});

export const layerServerRelayBroker = relayLayer({
  serviceName: "t3code-server",
  runtime: "node",
  attributes: nodeProcessRuntimeAttributes(),
  client: "environment-server",
  component: "relay-broker",
});

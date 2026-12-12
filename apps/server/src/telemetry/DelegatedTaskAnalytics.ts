/**
 * Record one anonymous `mcp.delegated_task.finished` event per app-owned task reaching final status.
 *
 * @module DelegatedTaskAnalytics
 */
import * as Layer from "effect/Layer";

export const layer = Layer.empty;

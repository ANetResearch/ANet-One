import {
  anetOneWorkspaceUpdateProtectionsParamsSchema,
  getProtectionState,
  setProtectionState,
} from "@anet-one/shared";
import { parseParams } from "./server-types.js";

/**
 * Settings > Security and control (docs/anet/control.rst). The switches are app settings of the
 * desktop; the Host that started this agent sends their effective state when the agent is ready and
 * on every change. The state is process-wide: every session of this agent reads it through
 * `isProtectionEnabled` at the point of enforcement, so a change applies from the next check.
 * An agent that never receives the request (the standalone command line) keeps every protection on.
 */
export function updateProtections(rawParams: unknown) {
  const params = parseParams(anetOneWorkspaceUpdateProtectionsParamsSchema, rawParams);
  setProtectionState(params.protections);
  return {
    workspace: params.workspace,
    protections: { ...getProtectionState() },
  };
}
